import { RANK_ACE, RANK_TWO, rankOf, type Card } from "./cards.ts";

export type InstantWinKind = "fourTwos" | "fullRun";

export interface InstantWin {
  seat: number;
  kind: InstantWinKind;
}

export function instantWinKind(hand: readonly Card[]): InstantWinKind | null {
  if (hand.filter((c) => rankOf(c) === RANK_TWO).length === 4) return "fourTwos";
  const ranks = new Set(hand.map(rankOf));
  for (let r = 0; r <= RANK_ACE; r++) if (!ranks.has(r)) return null;
  return "fullRun";
}

/**
 * The single instant winner of a deal, if any. If two hands qualify (owner ruling): a 3 through A
 * run beats four 2s, and between full runs the higher ace wins.
 */
export function findInstantWin(hands: readonly (readonly Card[])[]): InstantWin | null {
  const strength = (w: InstantWin) => {
    if (w.kind === "fourTwos") return 0;
    return 1000 + Math.max(...hands[w.seat]!.filter((c) => rankOf(c) === RANK_ACE));
  };
  const winners: InstantWin[] = [];
  hands.forEach((hand, seat) => {
    const kind = instantWinKind(hand);
    if (kind) winners.push({ seat, kind });
  });
  return winners.sort((a, b) => strength(b) - strength(a))[0] ?? null;
}
