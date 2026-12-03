import { RANK_TWO, isCard, rankOf, sortByRank, type Card } from "./cards.ts";

export type NormalType = "single" | "pair" | "triple" | "run";
export type BombType = "tripleRun" | "pairRun" | "quad";
export type ComboType = NormalType | BombType;

export interface Combo {
  type: ComboType;
  /** Cards in ascending order. */
  cards: Card[];
  /** Ranks covered: run length, number of pairs or triples. 1 for same rank combos. */
  length: number;
  /** Highest card, by rank then suit. */
  top: Card;
}

const BOMB_GROUP: Record<BombType, number> = { tripleRun: 1, pairRun: 2, quad: 3 };

export const isBomb = (c: Combo): c is Combo & { type: BombType } => c.type in BOMB_GROUP;

/** Returns the combo formed by exactly these cards, or null if they form none. */
export function classify(input: readonly Card[]): Combo | null {
  if (input.length === 0 || !input.every(isCard) || new Set(input).size !== input.length) {
    return null;
  }
  const cards = sortByRank(input);
  const top = cards[cards.length - 1]!;
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(rankOf(c), (counts.get(rankOf(c)) ?? 0) + 1);
  const ranks = [...counts.keys()];
  const per = counts.get(ranks[0]!)!;
  if (![...counts.values()].every((n) => n === per)) return null;

  const make = (type: ComboType, length: number): Combo => ({ type, cards, length, top });

  if (ranks.length === 1) {
    return make((["single", "pair", "triple", "quad"] as const)[per - 1]!, 1);
  }
  const consecutive = ranks.every((r, i) => i === 0 || r === ranks[i - 1]! + 1);
  if (!consecutive || ranks.includes(RANK_TWO)) return null;
  if (per === 1 && ranks.length >= 3) return make("run", ranks.length);
  if (per === 2 && ranks.length >= 3) return make("pairRun", ranks.length);
  if (per === 3) return make("tripleRun", ranks.length);
  return null;
}

/** Positive if bomb a is stronger than bomb b. */
function compareBombs(a: Combo, b: Combo): number {
  return (
    BOMB_GROUP[a.type as BombType] - BOMB_GROUP[b.type as BombType] ||
    a.length - b.length ||
    a.top - b.top
  );
}

export type BeatFailure = "needStrongerBomb" | "wrongType" | "wrongLength" | "tooLow";

/** Why `next` cannot be played on `current`, or null if it can. */
export function beatFailure(next: Combo, current: Combo): BeatFailure | null {
  if (isBomb(current)) {
    return isBomb(next) && compareBombs(next, current) > 0 ? null : "needStrongerBomb";
  }
  if (isBomb(next)) return null;
  if (next.type !== current.type) return "wrongType";
  if (next.length !== current.length) return "wrongLength";
  return next.top > current.top ? null : "tooLow";
}

export const beats = (next: Combo, current: Combo): boolean => beatFailure(next, current) === null;
