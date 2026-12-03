"use client";

import type { ChatEntry, ClientMessage, ServerMessage, TableView } from "@thirteen/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { getToken } from "./account.ts";
import { serverUrl } from "./identity.ts";

export type ClosedReason = Extract<ServerMessage, { t: "closed" }>["reason"];

export interface TableConnection {
  view: TableView | null;
  chats: ChatEntry[];
  connected: boolean;
  closed: ClosedReason | null;
  error: { id: number; message: string } | null;
  /** Add to Date.now() to get server time. */
  clockOffset: number;
  send: (msg: ClientMessage) => void;
  retry: () => void;
}

/** One live socket per table, reconnecting after drops and when the app returns to the front. */
export function useTable(code: string, userId: string): TableConnection {
  const [view, setView] = useState<TableView | null>(null);
  const [chats, setChats] = useState<ChatEntry[]>([]);
  const [connected, setConnected] = useState(false);
  const [closed, setClosed] = useState<ClosedReason | null>(null);
  const [error, setError] = useState<TableConnection["error"]>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let final = false;
    let delay = 500;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastHeard = Date.now();
    setClosed(null);

    const open = () => {
      clearTimeout(timer);
      if (stopped || final) return;
      const ws = new WebSocket(`${serverUrl().replace(/^http/, "ws")}/tables/${code}/ws`);
      socket.current = ws;
      lastHeard = Date.now();
      ws.onopen = () => {
        // A fresh token on every connection, since they expire.
        void getToken().then((token) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: "join", token }));
        });
      };
      ws.onmessage = (event) => {
        if (socket.current !== ws) return;
        lastHeard = Date.now();
        const msg = JSON.parse(String(event.data)) as ServerMessage;
        if (msg.t === "state") {
          delay = 500;
          setConnected(true);
          setClockOffset(msg.view.serverNow - Date.now());
          setView(msg.view);
        } else if (msg.t === "chat") setChats((c) => [...c, msg.entry].slice(-50));
        else if (msg.t === "history") setChats(msg.entries);
        else if (msg.t === "error") setError({ id: Date.now(), message: msg.message });
        else if (msg.t === "closed") {
          final = true;
          setClosed(msg.reason);
        }
      };
      ws.onclose = () => {
        if (socket.current !== ws) return;
        setConnected(false);
        if (stopped || final) return;
        timer = setTimeout(open, delay);
        delay = Math.min(delay * 2, 5_000);
      };
    };

    const stale = () => Date.now() - lastHeard > 35_000;
    const heartbeat = setInterval(() => {
      const ws = socket.current;
      if (ws?.readyState !== WebSocket.OPEN) return;
      if (stale()) ws.close();
      else ws.send(JSON.stringify({ t: "ping" }));
    }, 12_000);

    const wake = () => {
      if (document.visibilityState !== "visible") return;
      const ws = socket.current;
      if (!ws || ws.readyState >= WebSocket.CLOSING || stale()) {
        socket.current = null;
        ws?.close();
        open();
      }
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    open();

    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      const ws = socket.current;
      socket.current = null;
      ws?.close();
    };
  }, [code, userId, attempt]);

  const send = useCallback((msg: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(msg));
  }, []);
  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { view, chats, connected, closed, error, clockOffset, send, retry };
}
