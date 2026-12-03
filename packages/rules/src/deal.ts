import { DECK_SIZE, HAND_SIZE, PLAYERS, sortByRank, type Card } from "./cards.ts";

/** Returns a uniform integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

/** Cryptographically secure, unbiased (rejection sampling). Uses Web Crypto. */
export const secureRandomInt: RandomInt = (max) => {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    globalThis.crypto.getRandomValues(buf);
  } while (buf[0]! >= limit);
  return buf[0]! % max;
};

export const createDeck = (): Card[] => Array.from({ length: DECK_SIZE }, (_, i) => i);

/** Fisher Yates. Does not mutate the input. */
export function shuffle<T>(items: readonly T[], randomInt: RandomInt = secureRandomInt): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function deal(randomInt: RandomInt = secureRandomInt): Card[][] {
  const deck = shuffle(createDeck(), randomInt);
  return Array.from({ length: PLAYERS }, (_, p) =>
    sortByRank(deck.slice(p * HAND_SIZE, (p + 1) * HAND_SIZE)),
  );
}
