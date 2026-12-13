import { useEffect, useRef } from "react";
import type { RealtimeEvent } from "../types";

export type Transport = "ws" | "sse" | "auto" | "none";

export type ClientMessage =
  | { type: "todo:create"; title: string; parentId?: string }
  | {
      type: "todo:update";
      id: string;
      patch: Partial<{ title: string; completed: boolean }>;
    }
  | { type: "todo:delete"; id: string }
  | { type: "todo:reorder"; items: { id: string; sortOrder: number }[] };

export type RealtimeHandle = {
  sendMessage: (msg: ClientMessage) => void;
};

type Options = {
  teamId: string;
  setId: string;
  onEvent: (event: RealtimeEvent) => void;
  enabled?: boolean;
  transport?: Transport;
  onReady?: (handle: RealtimeHandle) => void;
};

const HEARTBEAT_INTERVAL = 30000;
const HEARTBEAT_TIMEOUT = 90000;

export function useRealtimeSync({
  teamId,
  setId,
  onEvent,
  enabled = true,
  transport = "auto",
  onReady,
}: Options) {
  // The caller's handlers change identity on every render (a fresh arrow, or a
  // refetch); keeping the latest one in a ref keeps the socket open.
  const eventRef = useRef(onEvent);
  const readyRef = useRef(onReady);
  useEffect(() => {
    eventRef.current = onEvent;
    readyRef.current = onReady;
  }, [onEvent, onReady]);
  useEffect(() => {
    if (!enabled || transport === "none" || !teamId || !setId) return;

    let unmounted = false;
    let cleanup: (() => void) | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = 500;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let heartbeatTimeout: ReturnType<typeof setTimeout> | null = null;
    let socket: WebSocket | null = null;

    const resetHeartbeat = () => {
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
      heartbeatTimeout = setTimeout(() => socket?.close(), HEARTBEAT_TIMEOUT);
    };

    const startHeartbeat = () => {
      resetHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "ping" }));
        }
      }, HEARTBEAT_INTERVAL);
    };

    const stopHeartbeat = () => {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
    };

    const scheduleRetry = (fn: () => void) => {
      const delay = retryDelay;
      retryDelay = Math.min(delay * 2, 30000);
      retry = setTimeout(fn, delay);
    };

    const connectSse = () => {
      if (unmounted) return;
      const source = new EventSource(
        `/api/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/sse`,
      );

      source.onmessage = (event) => {
        if (typeof event.data !== "string" || event.data === "ping") return;
        try {
          eventRef.current(JSON.parse(event.data) as RealtimeEvent);
        } catch {
          // ignore malformed frames
        }
      };

      source.onopen = () => {
        retryDelay = 500;
      };

      source.onerror = () => {
        source.close();
        if (unmounted) return;
        scheduleRetry(connectSse);
      };

      cleanup = () => source.close();
    };

    const connectWs = async (fallbackToSse: boolean) => {
      if (unmounted) return;

      try {
        const probe = await fetch(
          `/api/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/ws`,
          { method: "HEAD" },
        );
        if (probe.status === 503) {
          if (fallbackToSse) connectSse();
          return;
        }
      } catch {
        // ignore, try the socket anyway
      }

      if (unmounted) return;
      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(
        `${proto}//${location.host}/api/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/ws`,
      );

      socket.onopen = () => {
        retryDelay = 500;
        startHeartbeat();
        readyRef.current?.({
          sendMessage: (msg) => {
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify(msg));
            }
          },
        });
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as
            | RealtimeEvent
            | { type: "pong" };
          if (data.type === "pong") {
            resetHeartbeat();
            return;
          }
          if (data.type === "realtime:ready") return;
          eventRef.current(data as RealtimeEvent);
        } catch {
          // ignore malformed frames
        }
      };

      socket.onclose = () => {
        stopHeartbeat();
        if (unmounted) return;
        if (fallbackToSse) {
          connectSse();
          return;
        }
        scheduleRetry(() => void connectWs(false));
      };

      socket.onerror = () => socket?.close();
      cleanup = () => {
        stopHeartbeat();
        socket?.close();
      };
    };

    if (transport === "sse") connectSse();
    else if (transport === "ws") void connectWs(false);
    else void connectWs(true);

    return () => {
      unmounted = true;
      if (retry) clearTimeout(retry);
      stopHeartbeat();
      cleanup?.();
    };
  }, [teamId, setId, enabled, transport]);
}
