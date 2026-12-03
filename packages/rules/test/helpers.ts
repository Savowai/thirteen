import { classify, parseCards, type Combo, type GameState } from "../src/index.ts";

export function combo(codes: string): Combo {
  const c = classify(parseCards(codes));
  if (!c) throw new Error(`Not a combo: ${codes}`);
  return c;
}

/** A mid game state with small hands, for turn flow tests. */
export function state(hands: string[], over: Partial<GameState> = {}): GameState {
  return {
    hands: hands.map(parseCards),
    turn: 0,
    pile: null,
    passed: [false, false, false, false],
    isOpening: false,
    winner: null,
    ...over,
  };
}

/** Deterministic RNG (mulberry32) so simulation failures can be replayed. */
export function seeded(seed: number) {
  return (max: number): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000) * max);
  };
}
