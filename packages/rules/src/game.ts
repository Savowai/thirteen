import { PLAYERS, THREE_OF_SPADES, sortByRank, type Card } from "./cards.ts";
import type { Combo } from "./combos.ts";
import { deal, type RandomInt } from "./deal.ts";
import { findInstantWin, type InstantWinKind } from "./instant.ts";
import { validatePlay, type PlayError, type TurnContext } from "./validate.ts";

/** Seats are 0..3 in clockwise order. */
export type Seat = number;

export type WinReason = "emptiedHand" | InstantWinKind;

export interface GameState {
  hands: Card[][];
  turn: Seat;
  /** The play to beat. Null when the player in turn is leading. */
  pile: { combo: Combo; seat: Seat } | null;
  passed: boolean[];
  /** True until the first play of the game, which must contain the 3 of spades. */
  isOpening: boolean;
  winner: { seat: Seat; reason: WinReason } | null;
}

export type Action = { type: "play"; cards: Card[] } | { type: "pass" };

export type ActionResult = { ok: true; state: GameState } | { ok: false; error: PlayError };

export function createGame(hands: readonly (readonly Card[])[]): GameState {
  const sorted = hands.map(sortByRank);
  const opener = sorted.findIndex((h) => h.includes(THREE_OF_SPADES));
  if (sorted.length !== PLAYERS || opener < 0) throw new Error("Invalid deal");
  const instant = findInstantWin(sorted);
  return {
    hands: sorted,
    turn: opener,
    pile: null,
    passed: sorted.map(() => false),
    isOpening: true,
    winner: instant ? { seat: instant.seat, reason: instant.kind } : null,
  };
}

export const newGame = (randomInt?: RandomInt): GameState => createGame(deal(randomInt));

export function turnContext(state: GameState, seat: Seat): TurnContext {
  return {
    hand: state.hands[seat]!,
    pile: state.pile?.combo ?? null,
    isOpening: state.isOpening,
    isTurn: state.turn === seat,
    hasPassed: state.passed[seat]!,
  };
}

/** Moves to the next player still in the round. Clears the pile if it comes back to its owner. */
function advance(state: GameState): GameState {
  let seat = state.turn;
  do {
    seat = (seat + 1) % PLAYERS;
  } while (state.passed[seat] && seat !== state.pile?.seat);

  // The owner may be the only one left in: either way the round is over.
  const owner = state.pile!.seat;
  const othersAllPassed = state.passed.every((p, i) => i === owner || p);
  if (othersAllPassed) {
    return { ...state, turn: owner, pile: null, passed: state.passed.map(() => false) };
  }
  return { ...state, turn: seat };
}

export function applyAction(state: GameState, seat: Seat, action: Action): ActionResult {
  if (state.winner) return { ok: false, error: "gameOver" };

  if (action.type === "pass") {
    if (state.turn !== seat) return { ok: false, error: "notYourTurn" };
    if (!state.pile) return { ok: false, error: "cannotPassWhenLeading" };
    const passed = state.passed.map((p, i) => p || i === seat);
    return { ok: true, state: advance({ ...state, passed }) };
  }

  const check = validatePlay(action.cards, turnContext(state, seat));
  if (!check.ok) return check;
  const hands = state.hands.map((h, i) =>
    i === seat ? h.filter((c) => !check.combo.cards.includes(c)) : h,
  );
  const next: GameState = {
    ...state,
    hands,
    pile: { combo: check.combo, seat },
    isOpening: false,
  };
  if (hands[seat]!.length === 0) {
    return { ok: true, state: { ...next, winner: { seat, reason: "emptiedHand" } } };
  }
  return { ok: true, state: advance(next) };
}

/**
 * What happens when the turn timer expires: pass. A leader cannot pass, so their lowest
 * card is played as a single (on the opening that is the 3 of spades).
 */
export function timeoutAction(state: GameState): Action {
  return state.pile ? { type: "pass" } : { type: "play", cards: [state.hands[state.turn]![0]!] };
}
