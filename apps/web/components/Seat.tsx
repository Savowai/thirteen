"use client";

import { EMOTES, type ChatEntry, type SeatView } from "@thirteen/shared";
import { AnimatePresence, motion } from "framer-motion";
import { Avatar } from "./Avatar.tsx";
import { CardBack } from "./Card.tsx";

export interface SeatProps {
  seat: SeatView | null;
  active: boolean;
  /** Fraction of the turn time left, for the ring. */
  remaining: number;
  inGame: boolean;
  waiting: boolean;
  host: boolean;
  me?: boolean;
  emote?: ChatEntry | null;
  onRemove?: () => void;
  /** Opens the block and report options. */
  onSelect?: () => void;
}

export function Seat({ seat, active, remaining, inGame, waiting, host, me, emote, onRemove, onSelect }: SeatProps) {
  if (!seat) {
    return (
      <div className="flex w-24 flex-col items-center gap-1 opacity-70">
        <div className="size-14 rounded-full border-2 border-dashed border-gold/60 bg-black/20" />
        <span className="text-xs">Empty seat</span>
      </div>
    );
  }
  const circumference = 2 * Math.PI * 30;
  return (
    <div className={`relative flex w-24 flex-col items-center gap-1 ${me ? "w-20" : ""}`} data-testid={`seat-${seat.username}`} data-active={active}>
      <div className={`relative size-16 rounded-full transition-shadow ${active ? "shadow-[0_0_0_3px_#f0d58a,0_0_24px_8px_rgb(240_213_138/0.65)]" : "shadow-[0_0_0_2px_rgb(207_168_74/0.55)]"}`}>
        <button type="button" className="block rounded-full" disabled={!onSelect} onClick={onSelect} aria-label={`Options for ${seat.username}`}>
          <Avatar avatar={seat.avatar} className={`size-16 ${seat.connected ? "" : "opacity-40 grayscale"}`} />
        </button>
        {active && (
          <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 -rotate-90">
            <circle cx="32" cy="32" r="30" fill="none" stroke={remaining < 0.25 ? "#ff6b4a" : "#fff3c4"} strokeWidth="4" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - remaining)} />
          </svg>
        )}
        {inGame && !me && (
          <div className="absolute -right-4 -bottom-1 flex items-center">
            <CardBack className="h-8 w-6 drop-shadow" />
            <span className="-ml-2 rounded-full border border-gold bg-maroon px-1.5 text-xs font-bold" aria-label={`${seat.cardCount} cards`}>
              {seat.cardCount}
            </span>
          </div>
        )}
      </div>
      <div className="panel w-full truncate rounded-lg! px-1.5 py-0.5 text-center text-xs shadow-none!">
        {seat.username}
        <span className="ml-1 text-gold-light">{seat.score}</span>
      </div>
      <div className="flex h-4 gap-1 text-[11px] font-semibold whitespace-nowrap">
        {!seat.connected && <span className="rounded bg-red-900/80 px-1">Away</span>}
        {seat.passed && <span className="rounded bg-black/60 px-1">Passed</span>}
        {waiting && <span className={`rounded px-1 ${seat.ready ? "bg-gold text-[#2a1606]" : "bg-black/50"}`}>{seat.ready ? "Ready" : "Not ready"}</span>}
        {waiting && host && <span className="rounded bg-black/50 px-1">Host</span>}
      </div>
      {onRemove && (
        <button className="text-xs underline underline-offset-2" onClick={onRemove}>
          Remove
        </button>
      )}
      <AnimatePresence>
        {emote && (
          <motion.span key={emote.id} initial={{ scale: 0, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-3 right-0 rounded-full bg-cream px-2 py-1 text-xl shadow-lg">
            {EMOTES.find((e) => e === emote.text)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
