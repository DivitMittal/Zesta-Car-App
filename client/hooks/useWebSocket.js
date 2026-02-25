import { useState, useEffect, useRef, useCallback } from "react";
import { WS_URL, WS_MAX_RETRIES, WS_RETRY_DELAY } from "../config/env";

export function useWebSocket(url = WS_URL) {
  const [status, setStatus] = useState("disconnected");
  const [lastMsg, setLastMsg] = useState(null);
  const ws = useRef(null);
  const retries = useRef(0);
  const timer = useRef(null);
  const closed = useRef(false);

  const connect = useCallback(() => {
    if (closed.current) return;
    if (ws.current?.readyState === WebSocket.OPEN || ws.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    setStatus("connecting");
    const sock = new WebSocket(url);

    sock.onopen = () => {
      if (closed.current) {
        sock.close();
        return;
      }
      setStatus("connected");
      retries.current = 0;
    };

    sock.onmessage = (e) => {
      try {
        setLastMsg(JSON.parse(e.data));
      } catch {
        setLastMsg({ success: false, error: "Server sent a response that was not JSON." });
      }
    };

    sock.onerror = (e) => console.error("ws error:", e.message);

    sock.onclose = () => {
      if (ws.current === sock) ws.current = null;
      if (closed.current) return;
      if (retries.current < WS_MAX_RETRIES) {
        setStatus("reconnecting");
        retries.current++;
        timer.current = setTimeout(connect, WS_RETRY_DELAY);
      } else {
        setStatus("failed");
      }
    };

    ws.current = sock;
  }, [url]);

  const disconnect = useCallback(() => {
    closed.current = true;
    clearTimeout(timer.current);
    ws.current?.close();
    ws.current = null;
    setStatus("disconnected");
  }, []);

  const send = useCallback((data) => {
    if (ws.current?.readyState !== WebSocket.OPEN) return false;
    ws.current.send(data);
    return true;
  }, []);

  useEffect(() => {
    connect();
    return disconnect;
  }, [connect, disconnect]);

  return { status, lastMsg, send, isConnected: status === "connected" };
}
