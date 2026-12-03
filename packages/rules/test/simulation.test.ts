import { describe, expect, it } from "vitest";
import {
  PLAYERS,
  applyAction,
  createGame,
  deal,
  legalPlays,
  timeoutAction,
  turnContext,
  type Action,
  type Card,
} from "../src/index.ts";
import { seeded } from "./helpers.ts";

describe("random simulation", () => {
  it("keeps every invariant over 10,000 games", () => {
    let bombs = 0;
    for (let game = 0; game < 10_000; game++) {
      const rng = seeded(game);
      let state = createGame(deal(rng));
      const played: Card[] = [];
      let steps = 0;
      const check = (ok: boolean, what: string) => {
        if (!ok) throw new Error(`game ${game} step ${steps}: ${what}`);
      };
      while (!state.winner) {
        check(++steps <= 400, "game did not end");
        const seat = state.turn;
        check(!state.passed[seat], "a passed player has the turn");
        check(state.pile?.seat !== seat, "playing on own pile");
        const other = (seat + 1) % PLAYERS;
        check(!applyAction(state, other, { type: "pass" }).ok, "out of turn accepted");

        const options = legalPlays(turnContext(state, seat));
        check(state.pile !== null || options.length > 0, "leader has no play");
        let action: Action;
        if (rng(50) === 0) action = timeoutAction(state);
        else if (options.length === 0 || (state.pile && rng(4) === 0)) action = { type: "pass" };
        else action = { type: "play", cards: options[rng(options.length)]!.cards };

        const opening = state.isOpening;
        const result = applyAction(state, seat, action);
        if (!result.ok) throw new Error(`game ${game}: rejected ${result.error}`);
        state = result.state;
        if (action.type === "play") {
          if (opening) check(action.cards.includes(0), "opening without 3 of spades");
          if (state.pile && /Run|quad/.test(state.pile.combo.type)) bombs++;
          played.push(...action.cards);
        }
        const all = [...state.hands.flat(), ...played];
        check(all.length === 52 && new Set(all).size === 52, "cards lost or duplicated");
        check(
          state.hands.filter((h) => h.length === 0).length ===
            (state.winner?.reason === "emptiedHand" ? 1 : 0),
          "game continued past an empty hand",
        );
      }
    }
    expect(bombs).toBeGreaterThan(0);
  }, 300_000);
});
