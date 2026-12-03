/**
 * Table state machine. No I/O and no clock of its own: every call takes `now`, so the
 * Durable Object stays a thin shell and every timer is testable.
 */
import {
  PLAY_ERROR_MESSAGES,
  applyAction,
  createGame,
  deal,
  sortByRank,
  timeoutAction,
  type Action,
  type Card,
  type GameState,
  type RandomInt,
} from "@thirteen/rules";
import {
  AWAY_TURN_MS,
  CHAT_HISTORY,
  DISCONNECT_GRACE_MS,
  EMOTES,
  EMPTY_TABLE_TTL_MS,
  SEATS,
  SORT_PHASE_MS,
  TURN_MS,
  type ChatEntry,
  type ClientMessage,
  type ResultView,
  type TableStatus,
  type TableView,
} from "@thirteen/shared";
import { cleanText } from "./chat.ts";

export interface Timers {
  sortMs: number;
  turnMs: number;
  awayMs: number;
  graceMs: number;
  emptyMs: number;
}

export const DEFAULT_TIMERS: Timers = {
  sortMs: SORT_PHASE_MS,
  turnMs: TURN_MS,
  awayMs: AWAY_TURN_MS,
  graceMs: DISCONNECT_GRACE_MS,
  emptyMs: EMPTY_TABLE_TTL_MS,
};

export interface User {
  userId: string;
  username: string;
  avatar: number;
}

export interface Seat extends User {
  ready: boolean;
  score: number;
  disconnectedAt: number | null;
  joinedAt: number;
  /** Arrangement of the cards still held. */
  arrangement: Card[];
  chatTimes: number[];
}

export interface FinishedGame {
  winner: string;
  players: string[];
}

export interface Table {
  /** A completed game still to be written to lifetime stats. */
  unrecorded: FinishedGame | null;
  code: string;
  hostId: string;
  status: TableStatus;
  seats: (Seat | null)[];
  game: GameState | null;
  turnId: number;
  turnStartedAt: number | null;
  sortEndsAt: number | null;
  emptySince: number | null;
  result: ResultView | null;
  notice: string | null;
  chat: ChatEntry[];
  chatSeq: number;
}

export interface Env {
  timers: Timers;
  random?: RandomInt;
}

export type Outcome =
  | { ok: true; chat?: ChatEntry; removed?: { userId: string; reason: "left" | "removed" } }
  | { ok: false; code: string; message: string };

const ok: Outcome = { ok: true };
const err = (code: string, message: string): Outcome => ({ ok: false, code, message });

const CHAT_LIMIT = 5;
const CHAT_WINDOW_MS = 5_000;

export const createTable = (code: string, hostId: string, now: number): Table => ({
  code,
  hostId,
  status: "waiting",
  seats: Array.from({ length: SEATS }, () => null),
  game: null,
  turnId: 0,
  turnStartedAt: null,
  sortEndsAt: null,
  emptySince: now,
  result: null,
  notice: null,
  chat: [],
  chatSeq: 0,
  unrecorded: null,
});

export const seatOf = (t: Table, userId: string): number =>
  t.seats.findIndex((s) => s?.userId === userId);

const occupied = (t: Table): Seat[] => t.seats.filter((s): s is Seat => s !== null);

/** The creator hosts while seated, otherwise whoever has been seated longest. */
export function hostSeat(t: Table): number | null {
  const creator = seatOf(t, t.hostId);
  if (creator >= 0) return creator;
  const oldest = occupied(t).sort((a, b) => a.joinedAt - b.joinedAt)[0];
  return oldest ? seatOf(t, oldest.userId) : null;
}

export function join(t: Table, user: User, now: number): Outcome {
  const existing = t.seats[seatOf(t, user.userId)];
  if (existing) {
    existing.disconnectedAt = null;
    existing.username = user.username;
    existing.avatar = user.avatar;
    t.emptySince = null;
    return ok;
  }
  const free = t.seats.indexOf(null);
  if (free < 0) return err("tableFull", "This table is full.");
  t.seats[free] = {
    ...user,
    ready: false,
    score: 0,
    disconnectedAt: null,
    joinedAt: now,
    arrangement: [],
    chatTimes: [],
  };
  t.emptySince = null;
  return ok;
}

export function disconnect(t: Table, userId: string, now: number): void {
  const seat = t.seats[seatOf(t, userId)];
  if (!seat) return;
  seat.disconnectedAt = now;
  // Never deal to someone who is away.
  if (t.status === "waiting" || t.status === "finished") seat.ready = false;
}

/** Frees a seat. Any game in progress or just finished ends and the table waits for a 4th. */
function vacate(t: Table, index: number, now: number): void {
  const seat = t.seats[index];
  if (!seat) return;
  const inGame = t.status === "sorting" || t.status === "playing";
  t.seats[index] = null;
  t.notice = inGame ? `${seat.username} left. The game ended with no winner and no points.` : null;
  toWaiting(t);
  if (occupied(t).length === 0) t.emptySince = now;
}

function toWaiting(t: Table): void {
  t.status = "waiting";
  t.game = null;
  t.result = null;
  t.sortEndsAt = null;
  t.turnStartedAt = null;
  for (const s of occupied(t)) {
    s.ready = false;
    s.arrangement = [];
  }
}

function startGame(t: Table, now: number, env: Env): void {
  const game = createGame(deal(env.random));
  t.game = game;
  t.result = null;
  t.notice = null;
  t.turnId++;
  t.seats.forEach((s, i) => {
    s!.ready = false;
    s!.arrangement = [...game.hands[i]!];
  });
  if (game.winner) {
    finish(t);
    return;
  }
  t.status = "sorting";
  t.sortEndsAt = now + env.timers.sortMs;
  t.turnStartedAt = null;
}

function startPlay(t: Table, now: number): void {
  t.status = "playing";
  t.sortEndsAt = null;
  t.turnStartedAt = now;
  t.turnId++;
  for (const s of occupied(t)) s.ready = false;
}

function finish(t: Table): void {
  const { seat, reason } = t.game!.winner!;
  const winner = t.seats[seat]!;
  winner.score++;
  t.unrecorded = { winner: winner.userId, players: occupied(t).map((s) => s.userId) };
  t.status = "finished";
  t.sortEndsAt = null;
  t.turnStartedAt = null;
  t.result = {
    seat,
    username: winner.username,
    reason,
    revealed: reason === "emptiedHand" ? null : [...t.game!.hands[seat]!],
  };
  for (const s of occupied(t)) s.ready = false;
}

function act(t: Table, index: number, action: Action, now: number): Outcome {
  const result = applyAction(t.game!, index, action);
  if (!result.ok) return err(result.error, PLAY_ERROR_MESSAGES[result.error]);
  t.game = result.state;
  const seat = t.seats[index]!;
  const held = new Set(result.state.hands[index]);
  seat.arrangement = seat.arrangement.filter((c) => held.has(c));
  t.turnId++;
  t.turnStartedAt = now;
  if (result.state.winner) finish(t);
  return ok;
}

const allSeatedReady = (t: Table) => t.seats.every((s) => s?.ready);

function addChat(t: Table, seat: Seat, kind: "chat" | "emote", text: string, now: number): Outcome {
  seat.chatTimes = seat.chatTimes.filter((at) => now - at < CHAT_WINDOW_MS);
  if (seat.chatTimes.length >= CHAT_LIMIT) return err("slowDown", "You are sending too fast.");
  seat.chatTimes.push(now);
  const entry: ChatEntry = {
    id: ++t.chatSeq,
    userId: seat.userId,
    username: seat.username,
    kind,
    text,
    at: now,
  };
  t.chat = [...t.chat, entry].slice(-CHAT_HISTORY);
  return { ok: true, chat: entry };
}

/** Applies a message from a seated player. Mutates the table only when it returns ok. */
export function handle(
  t: Table,
  userId: string,
  msg: Exclude<ClientMessage, { t: "join" | "ping" }>,
  now: number,
  env: Env,
): Outcome {
  const index = seatOf(t, userId);
  const seat = t.seats[index];
  if (!seat) return err("notSeated", "You are not at this table.");
  const isHost = hostSeat(t) === index;

  switch (msg.t) {
    case "ready": {
      if (t.status !== "waiting" && t.status !== "sorting") {
        return err("badState", "Ready is not needed right now.");
      }
      seat.ready = msg.ready;
      if (allSeatedReady(t)) {
        if (t.status === "waiting") startGame(t, now, env);
        else startPlay(t, now);
      }
      return ok;
    }
    case "rematch": {
      if (t.status !== "finished") return err("badState", "The game is not over.");
      seat.ready = true;
      if (allSeatedReady(t)) startGame(t, now, env);
      return ok;
    }
    case "arrange": {
      const held = t.game?.hands[index];
      const valid =
        held &&
        msg.cards.length === held.length &&
        new Set(msg.cards).size === held.length &&
        msg.cards.every((c) => held.includes(c));
      if (!valid) return err("badArrangement", "That arrangement does not match your hand.");
      seat.arrangement = [...msg.cards];
      return ok;
    }
    case "play":
    case "pass": {
      if (t.status !== "playing") return err("badState", "Play has not started.");
      if (msg.turnId !== t.turnId) return err("staleTurn", "That turn has already ended.");
      return act(t, index, msg.t === "pass" ? { type: "pass" } : { type: "play", cards: msg.cards }, now);
    }
    case "resetScores": {
      if (!isHost) return err("notHost", "Only the host can reset scores.");
      for (const s of occupied(t)) s.score = 0;
      return ok;
    }
    case "remove": {
      if (!isHost) return err("notHost", "Only the host can remove players.");
      if (t.status === "sorting" || t.status === "playing") {
        return err("badState", "Players cannot be removed during a game.");
      }
      const target = t.seats[msg.seat];
      if (!target || msg.seat === index) return err("badSeat", "There is nobody to remove there.");
      vacate(t, msg.seat, now);
      return { ok: true, removed: { userId: target.userId, reason: "removed" } };
    }
    case "leave": {
      vacate(t, index, now);
      return { ok: true, removed: { userId, reason: "left" } };
    }
    case "chat": {
      const text = cleanText(msg.text);
      return text ? addChat(t, seat, "chat", text, now) : err("emptyMessage", "Message is empty.");
    }
    case "emote":
      return addChat(t, seat, "emote", EMOTES[msg.emote]!, now);
  }
}

/** When the current turn will be forced. Shorter if the player in turn is disconnected. */
function turnDeadline(t: Table, timers: Timers): number | null {
  if (t.status !== "playing") return null;
  const normal = t.turnStartedAt! + timers.turnMs;
  const away = t.seats[t.game!.turn]!.disconnectedAt;
  return away === null ? normal : Math.min(normal, Math.max(away, t.turnStartedAt!) + timers.awayMs);
}

type Due = { at: number; run: (now: number) => void };

function pending(t: Table, env: Env): Due[] {
  const due: Due[] = [];
  t.seats.forEach((s, i) => {
    if (s?.disconnectedAt != null) {
      due.push({ at: s.disconnectedAt + env.timers.graceMs, run: (now) => vacate(t, i, now) });
    }
  });
  if (t.status === "sorting") due.push({ at: t.sortEndsAt!, run: (now) => startPlay(t, now) });
  const turn = turnDeadline(t, env.timers);
  if (turn !== null) {
    due.push({ at: turn, run: (now) => void act(t, t.game!.turn, timeoutAction(t.game!), now) });
  }
  return due.sort((a, b) => a.at - b.at);
}

/** Runs every timer that has expired. Returns true if anything changed. */
export function tick(t: Table, now: number, env: Env): boolean {
  let changed = false;
  for (let next = pending(t, env)[0]; next && next.at <= now; next = pending(t, env)[0]) {
    next.run(now);
    changed = true;
  }
  return changed;
}

export const isExpired = (t: Table, now: number, timers: Timers): boolean =>
  t.emptySince !== null && now >= t.emptySince + timers.emptyMs;

/** The next moment the table needs waking, or null. */
export function nextDeadline(t: Table, env: Env): number | null {
  const times = pending(t, env).map((d) => d.at);
  if (t.emptySince !== null) times.push(t.emptySince + env.timers.emptyMs);
  return times.length ? Math.min(...times) : null;
}

export function viewFor(t: Table, userId: string, now: number, env: Env): TableView {
  const you = seatOf(t, userId);
  const game = t.game;
  return {
    code: t.code,
    status: t.status,
    you,
    host: hostSeat(t),
    seats: t.seats.map(
      (s, i) =>
        s && {
          userId: s.userId,
          username: s.username,
          avatar: s.avatar,
          connected: s.disconnectedAt === null,
          ready: s.ready,
          score: s.score,
          cardCount: game ? game.hands[i]!.length : 0,
          passed: game ? game.passed[i]! : false,
        },
    ),
    hand: game ? (t.seats[you]?.arrangement ?? sortByRank(game.hands[you] ?? [])) : [],
    turn: t.status === "playing" ? game!.turn : null,
    turnId: t.turnId,
    pile: game?.pile
      ? { seat: game.pile.seat, type: game.pile.combo.type, cards: game.pile.combo.cards }
      : null,
    isOpening: game?.isOpening ?? false,
    sortEndsAt: t.sortEndsAt,
    turnEndsAt: turnDeadline(t, env.timers),
    serverNow: now,
    result: t.result,
    notice: t.notice,
  };
}
