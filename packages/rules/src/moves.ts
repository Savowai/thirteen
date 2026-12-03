import { PLAYERS, rankOf, type Card } from "./cards.ts";
import { classify, type Combo } from "./combos.ts";
import { validatePlay, type TurnContext } from "./validate.ts";

function choose<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return items.flatMap((item, i) => choose(items.slice(i + 1), k - 1).map((r) => [item, ...r]));
}

/** Every combination that can be formed from a hand. */
export function allCombos(hand: readonly Card[]): Combo[] {
  const byRank: Card[][] = Array.from({ length: 13 }, () => []);
  for (const c of hand) byRank[rankOf(c)]!.push(c);
  const out: Combo[] = [];
  const add = (cards: Card[]) => {
    const combo = classify(cards);
    if (combo) out.push(combo);
  };
  for (const group of byRank) {
    for (let k = 1; k <= PLAYERS; k++) choose(group, k).forEach(add);
  }
  // Sequences: `per` cards of each consecutive rank.
  for (const per of [1, 2, 3]) {
    const minLength = per === 3 ? 2 : 3;
    for (let start = 0; start < 12; start++) {
      let partial: Card[][] = [[]];
      for (let r = start; r < 12; r++) {
        const picks = choose(byRank[r]!, per);
        partial = partial.flatMap((p) => picks.map((x) => [...p, ...x]));
        if (partial.length === 0) break;
        if (r - start + 1 >= minLength) partial.forEach(add);
      }
    }
  }
  return out;
}

export const legalPlays = (ctx: TurnContext): Combo[] =>
  allCombos(ctx.hand).filter((c) => validatePlay(c.cards, ctx).ok);
