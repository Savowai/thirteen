/**
 * A card is an integer 0..51 equal to rank * 4 + suit, so numeric order is game order.
 * 0 is the 3 of spades (lowest), 51 is the 2 of hearts (highest).
 */
export type Card = number;

export const RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"] as const;
export const SUITS = ["spades", "clubs", "diamonds", "hearts"] as const;
export const SUIT_SYMBOLS = ["♠", "♣", "♦", "♥"] as const;

export const RANK_ACE = 11;
export const RANK_TWO = 12;
export const THREE_OF_SPADES: Card = 0;
export const DECK_SIZE = 52;
export const HAND_SIZE = 13;
export const PLAYERS = 4;

export const rankOf = (c: Card): number => Math.floor(c / 4);
export const suitOf = (c: Card): number => c % 4;
export const makeCard = (rank: number, suit: number): Card => rank * 4 + suit;
export const isCard = (c: unknown): c is Card =>
  Number.isInteger(c) && (c as number) >= 0 && (c as number) < DECK_SIZE;
export const cardLabel = (c: Card): string => `${RANKS[rankOf(c)]}${SUIT_SYMBOLS[suitOf(c)]}`;

const RANK_INPUT: readonly string[] = RANKS;
const SUIT_INPUT = "SCDH";

/** Parses codes like "3S", "10H", "AD". Used by tests and tooling. */
export function parseCard(code: string): Card {
  const rank = RANK_INPUT.indexOf(code.slice(0, -1));
  const suit = SUIT_INPUT.indexOf(code.slice(-1));
  if (rank < 0 || suit < 0) throw new Error(`Bad card code: ${code}`);
  return makeCard(rank, suit);
}

export const parseCards = (codes: string): Card[] => codes.trim().split(/\s+/).map(parseCard);

export const sortByRank = (cards: readonly Card[]): Card[] => [...cards].sort((a, b) => a - b);

export const sortBySuit = (cards: readonly Card[]): Card[] =>
  [...cards].sort((a, b) => suitOf(a) - suitOf(b) || a - b);
