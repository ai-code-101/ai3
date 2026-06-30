import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { WS_BASE_URL } from "../services/api";

const SocketContext = createContext(null);

/**
 * Manages a single native WebSocket connection to the Go backend's /ws
 * endpoint. NOTE: the backend uses Gorilla WebSocket (raw WS protocol), not
 * Socket.IO, so we connect with the browser's built-in WebSocket API rather
 * than the socket.io-client library (which expects a Socket.IO server).
 */
export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const wsRef = useRef(null);
  const listenersRef = useRef(new Set());
  const [connected, setConnected] = useState(false);
  const reconnectTimer = useRef(null);

  const subscribe = useCallback((handler) => {
    listenersRef.current.add(handler);
    return () => listenersRef.current.delete(handler);
  }, []);

  const send = useCallback((type, data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }));
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let cancelled = false;

    function connect() {
      const ws = new WebSocket(`${WS_BASE_URL}/ws?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          listenersRef.current.forEach((handler) => handler(parsed));
        } catch (err) {
          console.error("Failed to parse WS message", err);
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setConnected(false);
        // Auto-reconnect after a short delay (e.g. on network blips).
        reconnectTimer.current = setTimeout(connect, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider value={{ connected, subscribe, send }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within a SocketProvider");
  return ctx;
}
