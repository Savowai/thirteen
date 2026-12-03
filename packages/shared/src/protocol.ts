import type { Card, ComboType, WinReason } from "@thirteen/rules";
import { z } from "zod";
import { CHAT_MAX_LENGTH, EMOTES, TABLE_CODE_ALPHABET, TABLE_CODE_LENGTH } from "./constants.ts";

export const tableCodeSchema = z
  .string()
  .regex(new RegExp(`^[${TABLE_CODE_ALPHABET}]{${TABLE_CODE_LENGTH}}$`));

const card = z.number().int().min(0).max(51);
const turnId = z.number().int().min(0);

export const clientMessageSchema = z.discriminatedUnion("t", [
  /** Must be the first message on a socket. */
  z.object({ t: z.literal("join"), token: z.string().min(1).max(4096) }),
  /** Ready in the waiting room and in the sort phase. */
  z.object({ t: z.literal("ready"), ready: z.boolean() }),
  /** The player's own arrangement of their hand, kept for reconnects. */
  z.object({ t: z.literal("arrange"), cards: z.array(card).max(13) }),
  z.object({ t: z.literal("play"), turnId, cards: z.array(card).min(1).max(13) }),
  z.object({ t: z.literal("pass"), turnId }),
  z.object({ t: z.literal("rematch") }),
  z.object({ t: z.literal("resetScores") }),
  z.object({ t: z.literal("remove"), seat: z.number().int().min(0).max(3) }),
  z.object({ t: z.literal("leave") }),
  z.object({ t: z.literal("chat"), text: z.string().min(1).max(CHAT_MAX_LENGTH) }),
  z.object({ t: z.literal("emote"), emote: z.number().int().min(0).max(EMOTES.length - 1) }),
  z.object({ t: z.literal("ping") }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export type TableStatus = "waiting" | "sorting" | "playing" | "finished";

export interface SeatView {
  userId: string;
  username: string;
  avatar: number;
  connected: boolean;
  ready: boolean;
  score: number;
  cardCount: number;
  passed: boolean;
}

export interface PileView {
  seat: number;
  type: ComboType;
  cards: Card[];
}

export interface ResultView {
  seat: number;
  username: string;
  reason: WinReason;
  /** The winning hand, shown for instant wins only. */
  revealed: Card[] | null;
}

/** Everything one player is allowed to know. Other hands never appear here. */
export interface TableView {
  code: string;
  status: TableStatus;
  you: number;
  host: number | null;
  seats: (SeatView | null)[];
  /** Your cards, in your own arrangement. */
  hand: Card[];
  turn: number | null;
  turnId: number;
  pile: PileView | null;
  isOpening: boolean;
  sortEndsAt: number | null;
  turnEndsAt: number | null;
  serverNow: number;
  result: ResultView | null;
  /** Why the last game was voided, until the next deal. */
  notice: string | null;
}

export interface ChatEntry {
  id: number;
  userId: string;
  username: string;
  kind: "chat" | "emote";
  text: string;
  at: number;
}

export type ServerMessage =
  | { t: "state"; view: TableView }
  | { t: "chat"; entry: ChatEntry }
  | { t: "history"; entries: ChatEntry[] }
  | { t: "error"; code: string; message: string }
  /** Final message before the server closes the socket. */
  | { t: "closed"; reason: "left" | "removed" | "replaced" | "tableFull" | "tableNotFound" | "unauthorized" }
  | { t: "pong" };
