"use client";

import { PLAY_ERROR_MESSAGES, classify, isBomb, sortByRank, sortBySuit, validatePlay, type Card } from "@thirteen/rules";
import { SORT_PHASE_MS, TURN_MS, type ChatEntry, type TableView } from "@thirteen/shared";
import { MotionConfig, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNow, useStored, useWakeLock } from "@/lib/hooks.ts";
import { useBlocks } from "@/lib/blocks.ts";
import { effect } from "@/lib/sound.ts";
import { useTable, type ClosedReason, type TableConnection } from "@/lib/useTable.ts";
import { Chat } from "./Chat.tsx";
import { CardFace } from "./Card.tsx";
import { Hand } from "./Hand.tsx";
import { Modal } from "./Modal.tsx";
import { Pile } from "./Pile.tsx";
import { PlayerDialog } from "./PlayerDialog.tsx";
import { RulesHelp } from "./RulesHelp.tsx";
import { Seat } from "./Seat.tsx";

const CLOSED_TEXT: Record<ClosedReason, string> = {
  left: "You left the table.",
  removed: "The host removed you from the table.",
  replaced: "This table was opened somewhere else on your account.",
  tableFull: "That table already has four players.",
  tableNotFound: "That table does not exist or has closed.",
  unauthorized: "Your sign in was not accepted.",
};

export function TableScreen({ code, userId }: { code: string; userId: string }) {
  const router = useRouter();
  const table = useTable(code, userId);

  useEffect(() => {
    if (table.closed === "left") router.replace("/");
  }, [table.closed, router]);

  if (table.closed) {
    return (
      <main className="felt flex h-dvh items-center justify-center">
        <Modal title="Table closed">
          <p>{CLOSED_TEXT[table.closed]}</p>
          {table.closed === "replaced" && (
            <button className="btn-gold" onClick={table.retry}>
              Play here instead
            </button>
          )}
          <button className="btn-ghost" onClick={() => router.replace("/")}>
            Home
          </button>
        </Modal>
      </main>
    );
  }
  if (!table.view) {
    return (
      <main className="felt flex h-dvh flex-col items-center justify-center gap-4">
        <p role="status">Joining table {code}...</p>
        <button className="btn-ghost" onClick={() => router.replace("/")}>
          Cancel
        </button>
      </main>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <Board table={table} view={table.view} />
    </MotionConfig>
  );
}

type Dialog = "menu" | "rules" | "scores" | "leave" | null;

function Board({ table, view }: { table: TableConnection; view: TableView }) {
  const { send, chats, clockOffset } = table;
  const [selected, setSelected] = useState<Set<Card>>(new Set());
  const [dialog, setDialog] = useState<Dialog>(null);
  const [soundOn, setSoundOn] = useStored("thirteen.sound", true);
  const [bannerOn, setBannerOn] = useStored("thirteen.banner", true);
  const [hint, setHint] = useState("");
  const [player, setPlayer] = useState<number | null>(null);
  const { blocked, setBlock } = useBlocks();
  const heard = useMemo(() => chats.filter((c) => !blocked.includes(c.userId)), [chats, blocked]);
  const now = useNow() + clockOffset;

  const { status, you, hand } = view;
  const me = view.seats[you]!;
  const inGame = status === "sorting" || status === "playing";
  const myTurn = status === "playing" && view.turn === you;
  const isHost = view.host === you;
  useWakeLock(inGame);

  // Drop selections of cards that are gone.
  useEffect(() => {
    setSelected((s) => new Set([...s].filter((c) => hand.includes(c))));
  }, [hand]);
  useEffect(() => setHint(""), [selected, view.turnId]);
  useEffect(() => {
    if (!table.error) return;
    setHint(table.error.message);
  }, [table.error]);

  // Sounds follow changes in the table.
  const previous = useRef(view);
  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    if (before === view) return;
    const pile = view.pile?.cards.join();
    if (status === "finished" && before.status !== "finished") effect("win", soundOn);
    else if (before.status === "waiting" && status === "sorting") effect("deal", soundOn);
    else if (pile && pile !== before.pile?.cards.join()) {
      const combo = classify(view.pile!.cards);
      effect(combo && isBomb(combo) ? "bomb" : "play", soundOn);
    }
    if (myTurn && before.turnId !== view.turnId) setTimeout(() => effect("turn", soundOn), 250);
  }, [view, status, myTurn, soundOn]);

  const check = useMemo(
    () =>
      validatePlay([...selected], {
        hand,
        pile: view.pile ? classify(view.pile.cards) : null,
        isOpening: view.isOpening,
        isTurn: myTurn,
        hasPassed: me.passed,
      }),
    [selected, hand, view.pile, view.isOpening, myTurn, me.passed],
  );

  const reason = hint || (selected.size > 0 && status === "playing" && !check.ok ? PLAY_ERROR_MESSAGES[check.error] : "");

  const play = () => {
    if (!check.ok) return setHint(selected.size ? PLAY_ERROR_MESSAGES[check.error] : "Tap cards to select them.");
    send({ t: "play", turnId: view.turnId, cards: check.combo.cards });
    setSelected(new Set());
  };

  const arrange = (cards: Card[]) => send({ t: "arrange", cards });

  const remaining = view.turnEndsAt ? Math.max(0, Math.min(1, (view.turnEndsAt - now) / TURN_MS)) : 0;
  const sortLeft = view.sortEndsAt ? Math.max(0, Math.ceil((view.sortEndsAt - now) / 1000)) : 0;

  const emoteFor = (userId: string): ChatEntry | null => {
    const last = heard.findLast((c) => c.userId === userId && c.kind === "emote");
    return last && now - last.at < 2_500 ? last : null;
  };

  /** 0 is you at the bottom, then clockwise: left, top, right. */
  const seatAt = (position: number) => (you + position) % 4;
  const renderSeat = (position: number) => {
    const index = seatAt(position);
    const seat = view.seats[index] ?? null;
    return (
      <Seat
        seat={seat}
        me={position === 0}
        active={view.turn === index}
        remaining={remaining}
        inGame={inGame}
        waiting={status === "waiting" || status === "sorting" || status === "finished"}
        host={status === "waiting" && view.host === index}
        emote={seat && emoteFor(seat.userId)}
        onSelect={seat && position !== 0 ? () => setPlayer(index) : undefined}
        onRemove={isHost && position !== 0 && !inGame && seat ? () => send({ t: "remove", seat: index }) : undefined}
      />
    );
  };

  const banner = status === "playing" ? (myTurn ? "Your turn" : `${view.seats[view.turn!]!.username}'s turn`) : null;

  return (
    <main className="rail flex h-dvh flex-col gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <nav className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
        <button className="btn-ghost px-4" onClick={() => setDialog("menu")}>
          Menu
        </button>
        <span className="font-title text-2xl font-bold text-gold-light">Thirteen</span>
        <div className="flex gap-1.5">
          <button className="btn-ghost w-11 px-0" aria-label={soundOn ? "Sound on" : "Sound off"} aria-pressed={soundOn} onClick={() => setSoundOn(!soundOn)}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path d={soundOn ? "M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" : "M16 9l5 6M21 9l-5 6"} />
            </svg>
          </button>
          <button className="btn-ghost w-11 px-0" aria-label="Rules" onClick={() => setDialog("rules")}>
            ?
          </button>
          <button className="btn-ghost px-3" onClick={() => setDialog("scores")}>
            Scores
          </button>
        </div>
      </nav>

      <div className="felt relative mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden rounded-[2rem]">
        {!table.connected && (
          <p role="status" className="absolute inset-x-0 top-0 z-30 bg-red-950/90 py-1 text-center text-sm">
            Reconnecting...
          </p>
        )}
        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-x-0 top-4 flex justify-center">{renderSeat(2)}</div>
          <div className="absolute top-[38%] left-1">{renderSeat(1)}</div>
          <div className="absolute top-[38%] right-1">{renderSeat(3)}</div>

          <section className="pointer-events-none absolute inset-x-16 top-[30%] bottom-4 flex flex-col items-center justify-center gap-3 text-center *:pointer-events-auto">
            {bannerOn && banner && (
              <p role="status" className={`rounded-full border border-gold px-4 py-1 font-title text-lg font-bold ${myTurn ? "bg-gold text-[#2a1606]" : "bg-black/45"}`}>
                {banner}
              </p>
            )}
            {status === "playing" && (
              <>
                <Pile pile={view.pile} by={view.pile ? view.seats[view.pile.seat]!.username : ""} position={view.pile ? (view.pile.seat - you + 4) % 4 : 0} />
                {!view.pile && <p className="max-w-40 text-xs text-balance opacity-80">{view.isOpening ? "Opening play must include the 3 of spades" : "New round"}</p>}
              </>
            )}
            {status === "sorting" && (
              <div className="panel flex flex-col items-center gap-2 px-5 py-3">
                <p className="font-title text-xl text-gold-light">Arrange your hand</p>
                <p className="text-3xl font-bold tabular-nums" aria-label={`${sortLeft} seconds left`}>
                  {Math.min(sortLeft, SORT_PHASE_MS / 1000)}
                </p>
                <p className="text-xs opacity-75">Drag cards, then tap Ready</p>
              </div>
            )}
            {status === "waiting" && <Waiting view={view} />}
            {status === "finished" && view.result && <Result view={view} send={send} onLeave={() => setDialog("leave")} />}
          </section>
        </div>

        <div className="shrink-0 px-1 pb-1">
          <div className="flex items-end justify-between gap-2 px-1">
            <div className="flex w-24 justify-start">
              <Chat chats={heard} me={me.userId} send={send} />
            </div>
            {renderSeat(0)}
            <div className="flex w-24 justify-end">
              {status === "playing" && (
                <button className="btn-ghost" disabled={!myTurn || !view.pile} onClick={() => send({ t: "pass", turnId: view.turnId })}>
                  Pass
                </button>
              )}
            </div>
          </div>

          <p role="alert" className="min-h-5 text-center text-xs text-gold-light">
            {reason}
          </p>

          {inGame && <Hand cards={hand} selected={selected} onArrange={arrange} onToggle={(c) => setSelected((s) => { const n = new Set(s); if (!n.delete(c)) n.add(c); return n; })} />}

          <div className="flex justify-center gap-2 pb-1">
            {status === "waiting" && (
              <button className="btn-gold min-w-40" onClick={() => send({ t: "ready", ready: !me.ready })}>
                {me.ready ? "Not ready" : "Ready"}
              </button>
            )}
            {inGame && (
              <>
                <button className="btn-ghost px-3" onClick={() => arrange(sortByRank(hand))}>
                  Sort by Rank
                </button>
                <button className="btn-ghost px-3" onClick={() => arrange(sortBySuit(hand))}>
                  Sort by Suit
                </button>
              </>
            )}
            {status === "sorting" && (
              <button className="btn-gold" onClick={() => send({ t: "ready", ready: !me.ready })}>
                {me.ready ? "Waiting" : "Ready"}
              </button>
            )}
            {status === "playing" && (
              <button className={`btn-gold min-w-24 ${myTurn && check.ok ? "" : "opacity-55"}`} aria-disabled={!(myTurn && check.ok)} onClick={play}>
                Play
              </button>
            )}
          </div>
        </div>
      </div>

      {player !== null && view.seats[player] && (
        <PlayerDialog
          seat={view.seats[player]!}
          code={view.code}
          blocked={blocked.includes(view.seats[player]!.userId)}
          onBlock={(on) => setBlock(view.seats[player]!.userId, on)}
          onClose={() => setPlayer(null)}
        />
      )}
      {dialog === "rules" && <RulesHelp onClose={() => setDialog(null)} />}
      {dialog === "scores" && (
        <Modal title="Scoreboard" onClose={() => setDialog(null)}>
          <ul className="space-y-1">
            {view.seats.map((s, i) => s && (
              <li key={i} className="flex justify-between border-b border-gold/30 py-1">
                <span>{s.username}</span>
                <span className="font-bold text-gold-light">{s.score}</span>
              </li>
            ))}
          </ul>
          {isHost && (
            <button className="btn-ghost" onClick={() => send({ t: "resetScores" })}>
              Reset Scores
            </button>
          )}
        </Modal>
      )}
      {dialog === "menu" && (
        <Modal title="Menu" onClose={() => setDialog(null)}>
          <p className="text-sm">Table code <span className="font-bold tracking-widest text-gold-light">{view.code}</span></p>
          <label className="flex min-h-11 items-center justify-between">
            Turn banner
            <input type="checkbox" className="size-6 accent-[#cfa84a]" checked={bannerOn} onChange={(e) => setBannerOn(e.target.checked)} />
          </label>
          <label className="flex min-h-11 items-center justify-between">
            Sound
            <input type="checkbox" className="size-6 accent-[#cfa84a]" checked={soundOn} onChange={(e) => setSoundOn(e.target.checked)} />
          </label>
          <ShareButton code={view.code} />
          <button className="btn-ghost" onClick={() => setDialog("leave")}>
            Leave Table
          </button>
        </Modal>
      )}
      {dialog === "leave" && (
        <Modal title="Leave the table?" onClose={() => setDialog(null)}>
          <p className="text-sm">{inGame ? "The current game will end with no winner and no points." : "Your seat will open up for someone else."}</p>
          <button className="btn-gold" onClick={() => send({ t: "leave" })}>
            Leave Table
          </button>
        </Modal>
      )}
    </main>
  );
}

function ShareButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}/t/${code}`;
    try {
      if (navigator.share) return await navigator.share({ title: "Thirteen", text: `Join my table: ${code}`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The player closed the share sheet.
    }
  };
  return (
    <button className="btn-ghost" onClick={share}>
      {copied ? "Link copied" : "Share table link"}
    </button>
  );
}

function Waiting({ view }: { view: TableView }) {
  const open = view.seats.filter((s) => !s).length;
  return (
    <div className="panel flex w-full max-w-64 flex-col items-center gap-2 p-4">
      {view.notice && <p className="text-xs text-gold-light">{view.notice}</p>}
      <p className="text-xs opacity-75">Table code</p>
      <p className="font-title text-3xl font-bold tracking-[0.2em] text-gold-light" data-testid="code">{view.code}</p>
      <ShareButton code={view.code} />
      <p className="text-xs">{open ? `Waiting for ${open} more` : "The deal starts when everyone is ready"}</p>
    </div>
  );
}

function Result({ view, send, onLeave }: { view: TableView; send: TableConnection["send"]; onLeave: () => void }) {
  const result = view.result!;
  const won = result.seat === view.you;
  const why = { emptiedHand: "played every card", fourTwos: "was dealt all four 2s", fullRun: "was dealt a 3 through A run" }[result.reason];
  return (
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="panel relative flex w-full max-w-72 flex-col items-center gap-2 p-4">
      {won &&
        Array.from({ length: 14 }, (_, i) => (
          <motion.span key={i} aria-hidden className="absolute top-1/2 left-1/2 size-2 rounded-sm bg-gold-light" initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i * 0.45) * 150, y: Math.sin(i * 0.45) * 130, opacity: 0, rotate: 220 }} transition={{ duration: 1.1, ease: "easeOut" }} />
        ))}
      <p className="font-title text-2xl font-bold text-gold-light">{won ? "You win!" : `${result.username} wins`}</p>
      <p className="text-xs">{result.username} {why}.</p>
      {result.revealed && (
        <div className="flex flex-wrap justify-center pl-5">
          {result.revealed.map((c) => <CardFace key={c} card={c} className="-ml-5 w-8" />)}
        </div>
      )}
      <button className="btn-gold w-full" disabled={view.seats[view.you]!.ready} onClick={() => send({ t: "rematch" })}>
        {view.seats[view.you]!.ready ? "Waiting for others" : "Rematch"}
      </button>
      <div className="flex w-full gap-2">
        {view.host === view.you && (
          <button className="btn-ghost flex-1 px-2" onClick={() => send({ t: "resetScores" })}>
            Reset Scores
          </button>
        )}
        <button className="btn-ghost flex-1 px-2" onClick={onLeave}>
          Leave Table
        </button>
      </div>
    </motion.div>
  );
}
