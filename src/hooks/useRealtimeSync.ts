import { useEffect } from "react";
import type { WsEvent } from "./useWebSocket";

export type { WsEvent };

type Transport = "ws" | "sse" | "auto" | "none";

export type ClientMessage =
  | { type: "todo:create"; title: string; parentId?: string }
  | { type: "todo:update"; id: string; patch: Partial<{ title: string; completed: boolean }> }
  | { type: "todo:delete"; id: string }
  | { type: "todo:reorder"; items: { id: string; sortOrder: number }[] };

export type RealtimeHandle = {
  sendMessage: (msg: ClientMessage) => void;
};

type Options = {
  teamId: string;
  setId: string;
  onEvent: (event: WsEvent) => void;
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
  useEffect(() => {
    if (!enabled || transport === "none") return;

    let unmounted = false;
    let cleanup: (() => void) | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = 500;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let heartbeatTimeout: ReturnType<typeof setTimeout> | null = null;
    let socket: WebSocket | null = null;

    const resetHeartbeat = () => {
      if (heartbeatTimeout) clearTimeout(heartbeatTimeout);
      heartbeatTimeout = setTimeout(() => {
        socket?.close();
      }, HEARTBEAT_TIMEOUT);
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

      const url = `/api/teams/${teamId}/sets/${setId}/sse`;
      const es = new EventSource(url);

      es.onmessage = (ev) => {
        try {
          const data = ev.data as string;
          if (data === "ping") return;
          const event = JSON.parse(data) as WsEvent;
          onEvent(event);
        } catch (error) {
          void error;
        }
      };

      es.onopen = () => {
        retryDelay = 500;
      };

      es.onerror = () => {
        es.close();
        if (unmounted) return;
        scheduleRetry(connectSse);
      };

      cleanup = () => es.close();
    };

    const connectWs = async (fallbackToSse: boolean) => {
      if (unmounted) return;

      try {
        const probe = await fetch(`/api/teams/${teamId}/sets/${setId}/ws`, {
          method: "HEAD",
        });
        if (probe.status === 503) return;
      } catch (error) {
        void error;
      }

      const proto = location.protocol === "https:" ? "wss:" : "ws:";
      const url = `${proto}//${location.host}/api/teams/${teamId}/sets/${setId}/ws`;
      socket = new WebSocket(url);

      socket.onopen = () => {
        retryDelay = 500;
        startHeartbeat();
        onReady?.({
          sendMessage: (msg: ClientMessage) => {
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify(msg));
            }
          },
        });
      };

      socket.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data as string) as WsEvent | { type: "pong" };
          if (data.type === "pong") {
            resetHeartbeat();
            return;
          }
          if (data.type === "realtime:ready") return;
          onEvent(data as WsEvent);
        } catch (error) {
          void error;
        }
      };

      socket.onclose = () => {
        stopHeartbeat();
        if (unmounted) return;
        if (fallbackToSse) {
          connectSse();
          return;
        }
        scheduleRetry(() => {
          void connectWs(false);
        });
      };

      socket.onerror = () => socket?.close();
      cleanup = () => {
        stopHeartbeat();
        socket?.close();
      };
    };

    if (transport === "sse") {
      connectSse();
    } else if (transport === "ws") {
      void connectWs(false);
    } else {
      void connectWs(true);
    }

    return () => {
      unmounted = true;
      if (retry) clearTimeout(retry);
      stopHeartbeat();
      cleanup?.();
    };
  }, [teamId, setId, onEvent, enabled, transport, onReady]);
}
