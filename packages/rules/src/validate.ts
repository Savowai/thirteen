import { THREE_OF_SPADES, type Card } from "./cards.ts";
import { beatFailure, classify, type BeatFailure, type Combo } from "./combos.ts";

export type PlayError =
  | BeatFailure
  | "gameOver"
  | "notYourTurn"
  | "youPassed"
  | "notInHand"
  | "invalidCombo"
  | "mustIncludeThreeOfSpades"
  | "cannotPassWhenLeading";

export const PLAY_ERROR_MESSAGES: Record<PlayError, string> = {
  gameOver: "The game is over.",
  notYourTurn: "It is not your turn.",
  youPassed: "You passed. Wait for the next round.",
  notInHand: "Those cards are not in your hand.",
  invalidCombo: "Those cards do not make a legal combination.",
  mustIncludeThreeOfSpades: "The first play must include the 3 of spades.",
  wrongType: "Match the type of the current play, or use a bomb.",
  wrongLength: "Match the length of the current play, or use a bomb.",
  tooLow: "That is not high enough to beat the current play.",
  needStrongerBomb: "Only a stronger bomb can beat this bomb.",
  cannotPassWhenLeading: "You are leading, so you must play.",
};

/** Everything a client knows that matters for legality. */
export interface TurnContext {
  hand: readonly Card[];
  pile: Combo | null;
  isOpening: boolean;
  isTurn: boolean;
  hasPassed: boolean;
}

export type Validation = { ok: true; combo: Combo } | { ok: false; error: PlayError };

export function validatePlay(cards: readonly Card[], ctx: TurnContext): Validation {
  const fail = (error: PlayError): Validation => ({ ok: false, error });
  if (ctx.hasPassed) return fail("youPassed");
  if (!ctx.isTurn) return fail("notYourTurn");
  if (!cards.every((c) => ctx.hand.includes(c))) return fail("notInHand");
  const combo = classify(cards);
  if (!combo) return fail("invalidCombo");
  if (ctx.isOpening && !combo.cards.includes(THREE_OF_SPADES)) {
    return fail("mustIncludeThreeOfSpades");
  }
  if (ctx.pile) {
    const why = beatFailure(combo, ctx.pile);
    if (why) return fail(why);
  }
  return { ok: true, combo };
}
