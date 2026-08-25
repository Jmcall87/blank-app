import { useCallback, useEffect, useRef, useState } from "react";

export interface MapDot {
  id: string;
  lat: number;
  lng: number;
  type: string;
  synthetic?: boolean;
}

export interface CircleMemberLoc {
  userId: string;
  name: string | null;
  hiddenGhost: boolean;
  loc: { lat: number; lng: number; live?: boolean; type?: string } | null;
}

interface PresenceState {
  connected: boolean;
  count: number;
  dots: MapDot[];
  circles: Record<string, CircleMemberLoc[]>;
  paired: { partnerId: string; startAt: number } | null;
}

export function usePresence(active: boolean) {
  const [state, setState] = useState<PresenceState>({ connected: false, count: 0, dots: [], circles: {}, paired: null });
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!active) return;
    let closed = false;
    let retry: number;

    const connect = () => {
      if (closed) return;
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${location.host}/ws`);
      wsRef.current = ws;
      ws.onopen = () => setState((s) => ({ ...s, connected: true }));
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "snapshot") {
            void fetch("/api/map/summary")
              .then((r) => r.json())
              .then((summary) =>
                setState((s) => ({ ...s, count: summary.liveCount ?? msg.count, dots: summary.dots ?? [] }))
              )
              .catch(() => setState((s) => ({ ...s, count: msg.count })));
          } else if (msg.type === "circles") {
            setState((s) => ({ ...s, circles: msg.circles }));
          } else if (msg.type === "paired") {
            setState((s) => ({ ...s, paired: { partnerId: msg.partnerId, startAt: msg.startAt } }));
          } else if (msg.type === "partner_left") {
            setState((s) => ({ ...s, paired: null }));
          }
        } catch {}
      };
      ws.onclose = () => {
        setState((s) => ({ ...s, connected: false }));
        if (!closed) retry = window.setTimeout(connect, 2500 + Math.random() * 2000);
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      wsRef.current?.close();
    };
  }, [active]);

  const send = useCallback((payload: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(payload));
  }, []);

  return { ...state, send };
}
