"use client";

import { CHAT_MAX_LENGTH, EMOTES, type ChatEntry, type ClientMessage } from "@thirteen/shared";
import { useEffect, useRef, useState } from "react";
import { useStored } from "@/lib/hooks.ts";

export function Chat({ chats, me, send }: { chats: ChatEntry[]; me: string; send: (m: ClientMessage) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [seen, setSeen] = useState(0);
  const [muted, setMuted] = useStored<string[]>("thirteen.muted", []);
  const list = useRef<HTMLDivElement>(null);
  const visible = chats.filter((c) => !muted.includes(c.userId));
  const latest = chats.at(-1)?.id ?? 0;
  const unread = open ? 0 : visible.filter((c) => c.id > seen && c.userId !== me && c.kind === "chat").length;

  useEffect(() => {
    if (!open) return;
    setSeen(latest);
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [open, latest]);

  if (!open) {
    return (
      <button className="btn-ghost relative min-h-11 px-4" onClick={() => setOpen(true)}>
        Chat
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-xs" aria-label={`${unread} unread`}>
            {unread}
          </span>
        )}
      </button>
    );
  }
  return (
    <div className="panel fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-40 flex h-[55dvh] w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-2 p-3">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-xl text-gold-light">Table chat</h2>
        <button className="text-sm underline" onClick={() => setOpen(false)}>
          Hide
        </button>
      </div>
      <div ref={list} className="min-h-0 flex-1 space-y-1 overflow-y-auto text-sm">
        {visible.length === 0 && <p className="opacity-60">No messages yet.</p>}
        {visible.map((c) => (
          <p key={c.id} className="break-words">
            <span className="font-semibold text-gold-light">{c.username}</span> {c.text}
            {c.userId !== me && (
              <button className="ml-2 text-xs underline opacity-50" onClick={() => setMuted([...muted, c.userId])}>
                mute
              </button>
            )}
          </p>
        ))}
      </div>
      {muted.length > 0 && (
        <button className="self-start text-xs underline opacity-70" onClick={() => setMuted([])}>
          Unmute everyone
        </button>
      )}
      <div className="flex justify-between">
        {EMOTES.map((e, i) => (
          <button key={e} className="size-10 rounded-full bg-black/30 text-xl active:scale-90" onClick={() => send({ t: "emote", emote: i })}>
            {e}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) send({ t: "chat", text: text.trim() });
          setText("");
        }}
      >
        <input className="field min-h-11" value={text} maxLength={CHAT_MAX_LENGTH} placeholder="Message" aria-label="Message" onChange={(e) => setText(e.target.value)} />
        <button className="btn-gold">Send</button>
      </form>
    </div>
  );
}
