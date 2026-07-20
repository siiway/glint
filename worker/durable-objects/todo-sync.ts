const HEARTBEAT_MS = 30_000;

type SseWriter = WritableStreamDefaultWriter<Uint8Array>;

interface WsMutationCreate {
  type: "todo:create";
  title: string;
  parentId?: string;
}

interface WsMutationUpdate {
  type: "todo:update";
  id: string;
  patch: Partial<{ title: string; completed: boolean }>;
}

interface WsMutationDelete {
  type: "todo:delete";
  id: string;
}

interface WsMutationReorder {
  type: "todo:reorder";
  items: { id: string; sortOrder: number }[];
}

type WsMutation =
  | WsMutationCreate
  | WsMutationUpdate
  | WsMutationDelete
  | WsMutationReorder;

function isMutation(msg: unknown): msg is WsMutation {
  if (typeof msg !== "object" || msg === null) return false;
  const t = (msg as Record<string, unknown>).type;
  return (
    t === "todo:create" ||
    t === "todo:update" ||
    t === "todo:delete" ||
    t === "todo:reorder"
  );
}

export class TodoSync {
  private state: DurableObjectState;
  private enc = new TextEncoder();
  private sseClients = new Map<string, Set<SseWriter>>();
  private wsUsers = new Map<WebSocket, string>();
  private wsSetId = new Map<WebSocket, string>();

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const setId = url.searchParams.get("setId") ?? "all";
    const userId = url.searchParams.get("userId") ?? "";

    if (url.pathname === "/ws") {
      const upgrade = request.headers.get("Upgrade");
      if (upgrade !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426 });
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.wsUsers.set(server, userId);
      this.wsSetId.set(server, setId);
      this.state.acceptWebSocket(server, [setId]);
      try {
        server.send(JSON.stringify({ type: "realtime:ready", setId }));
      } catch (error) {
        void error;
      }
      // Ensure alarm is set for heartbeat
      await this.state.storage.setAlarm(Date.now() + HEARTBEAT_MS);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/sse") {
      const { readable, writable } = new TransformStream<
        Uint8Array,
        Uint8Array
      >();
      const writer = writable.getWriter();

      if (!this.sseClients.has(setId)) this.sseClients.set(setId, new Set());
      this.sseClients.get(setId)!.add(writer);

      writer.write(this.enc.encode(": ping\n\n")).catch(() => {});

      const cleanup = () => {
        this.sseClients.get(setId)?.delete(writer);
        writer.close().catch(() => {});
      };
      request.signal?.addEventListener("abort", cleanup);

      // Ensure alarm is set for heartbeat
      await this.state.storage.setAlarm(Date.now() + HEARTBEAT_MS);

      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    }

    if (url.pathname === "/broadcast" && request.method === "POST") {
      const event = (await request.json()) as { setId?: string };
      const msg = JSON.stringify(event);

      const wsSockets = event.setId
        ? this.state.getWebSockets(event.setId)
        : this.state.getWebSockets();
      for (const ws of wsSockets) {
        try {
          ws.send(msg);
        } catch (error) {
          void error;
        }
      }

      await this.broadcastSse(event.setId, this.enc.encode(`data: ${msg}\n\n`));

      return new Response("ok");
    }

    return new Response("Not found", { status: 404 });
  }

  async alarm(): Promise<void> {
    // Send heartbeat ping to all WebSocket clients
    const pingMsg = JSON.stringify({ type: "ping" });
    const wsSockets = this.state.getWebSockets();
    for (const ws of wsSockets) {
      try {
        ws.send(pingMsg);
      } catch {
        // dead socket, will be cleaned up automatically
      }
    }

    // Send heartbeat to all SSE clients
    const pingChunk = this.enc.encode(": ping\n\n");
    const allTargets: [string, SseWriter][] = [];
    for (const [id, writers] of this.sseClients) {
      for (const w of writers) allTargets.push([id, w]);
    }
    await Promise.all(
      allTargets.map(async ([id, w]) => {
        try {
          await w.write(pingChunk);
        } catch {
          this.sseClients.get(id)?.delete(w);
        }
      }),
    );

    // Re-schedule if there are still active connections
    const hasActive =
      wsSockets.length > 0 ||
      [...this.sseClients.values()].some((s) => s.size > 0);
    if (hasActive) {
      await this.state.storage.setAlarm(Date.now() + HEARTBEAT_MS);
    }
  }

  async webSocketMessage(ws: WebSocket, message: string): Promise<void> {
    let msg: unknown;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }

    // Handle client ping → respond with pong
    if (
      typeof msg === "object" &&
      msg !== null &&
      (msg as Record<string, unknown>).type === "ping"
    ) {
      try {
        ws.send(JSON.stringify({ type: "pong" }));
      } catch {
        // ignore
      }
      return;
    }

    if (!isMutation(msg)) return;

    const setId = this.wsSetId.get(ws) ?? "";
    if (!setId) return;

    // Immediately broadcast optimistic update to all other clients.
    // The actual persistence is handled by the client's HTTP request
    // which triggers the authoritative broadcast from the Worker.
    const self = ws;

    if (msg.type === "todo:create") {
      const optimistic = JSON.stringify({
        type: "todo:created",
        setId,
        todo: {
          id: `optimistic-${crypto.randomUUID()}`,
          userId: this.wsUsers.get(ws) ?? "",
          parentId: msg.parentId ?? null,
          title: msg.title,
          completed: false,
          sortOrder: -1,
          assignees: [],
          commentCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      });
      this.broadcastWsExcluding(setId, optimistic, self);
    } else if (msg.type === "todo:update") {
      const optimistic = JSON.stringify({
        type: "todo:updated",
        setId,
        todo: { id: msg.id, ...msg.patch },
      });
      this.broadcastWsExcluding(setId, optimistic, self);
    } else if (msg.type === "todo:delete") {
      const optimistic = JSON.stringify({
        type: "todo:deleted",
        setId,
        id: msg.id,
      });
      this.broadcastWsExcluding(setId, optimistic, self);
    } else if (msg.type === "todo:reorder") {
      const optimistic = JSON.stringify({
        type: "todo:reordered",
        setId,
        items: msg.items,
      });
      this.broadcastWsExcluding(setId, optimistic, self);
    }
  }

  webSocketClose(ws: WebSocket): void {
    this.wsUsers.delete(ws);
    this.wsSetId.delete(ws);
    try {
      ws.close();
    } catch (error) {
      void error;
    }
  }

  webSocketError(ws: WebSocket): void {
    this.wsUsers.delete(ws);
    this.wsSetId.delete(ws);
    try {
      ws.close();
    } catch (error) {
      void error;
    }
  }

  private broadcastWsExcluding(
    setId: string,
    message: string,
    exclude: WebSocket,
  ): void {
    const wsSockets = this.state.getWebSockets(setId);
    for (const ws of wsSockets) {
      if (ws === exclude) continue;
      try {
        ws.send(message);
      } catch (error) {
        void error;
      }
    }
  }

  private async broadcastSse(
    setId: string | undefined,
    chunk: Uint8Array,
  ): Promise<void> {
    const targets: [string, SseWriter][] = [];

    if (setId) {
      for (const w of this.sseClients.get(setId) ?? [])
        targets.push([setId, w]);
    } else {
      for (const [id, writers] of this.sseClients) {
        for (const w of writers) targets.push([id, w]);
      }
    }

    const dead: [string, SseWriter][] = [];
    await Promise.all(
      targets.map(async ([id, w]) => {
        try {
          await w.write(chunk);
        } catch {
          dead.push([id, w]);
        }
      }),
    );
    for (const [id, w] of dead) this.sseClients.get(id)?.delete(w);
  }
}
