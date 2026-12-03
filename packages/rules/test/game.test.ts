import { describe, expect, it } from "vitest";
import {
  THREE_OF_SPADES,
  addWin,
  applyAction,
  createDeck,
  createGame,
  deal,
  emptyScores,
  findInstantWin,
  instantWinKind,
  parseCards,
  shuffle,
  timeoutAction,
  validatePlay,
  turnContext,
  type Action,
  type GameState,
  type Seat,
} from "../src/index.ts";
import { combo, seeded, state } from "./helpers.ts";

const play = (codes: string): Action => ({ type: "play", cards: parseCards(codes) });
const pass: Action = { type: "pass" };

function run(s: GameState, seat: Seat, action: Action): GameState {
  const r = applyAction(s, seat, action);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

const errorOf = (s: GameState, seat: Seat, action: Action) => {
  const r = applyAction(s, seat, action);
  return r.ok ? null : r.error;
};

describe("deal", () => {
  it("gives 13 distinct cards to each of 4 players", () => {
    const hands = deal();
    expect(hands.map((h) => h.length)).toEqual([13, 13, 13, 13]);
    expect(new Set(hands.flat()).size).toBe(52);
  });

  it("shuffles without mutating the input", () => {
    const deck = createDeck();
    const out = shuffle(deck, seeded(1));
    expect(deck).toEqual(createDeck());
    expect([...out].sort((a, b) => a - b)).toEqual(deck);
    expect(out).not.toEqual(deck);
  });
});

describe("opening", () => {
  it("is led by the holder of the 3 of spades", () => {
    for (let seed = 0; seed < 20; seed++) {
      const s = createGame(deal(seeded(seed)));
      expect(s.hands[s.turn]).toContain(THREE_OF_SPADES);
      expect(s.isOpening).toBe(true);
    }
  });

  it.each([
    "3S",
    "3S 3C",
    "3S 3C 3D",
    "3S 4S 5S",
    "3S 3C 3D 3H",
    "3S 3C 4S 4C 5S 5C",
    "3S 3C 3D 4S 4C 4D",
  ])("accepts %s as the first play", (codes) => {
    const s = state([`${codes} 9H`, "9S", "9C", "9D"], { isOpening: true });
    expect(run(s, 0, play(codes)).isOpening).toBe(false);
  });

  it("rejects a first play without the 3 of spades, and passing", () => {
    const s = state(["3S 9H", "9S", "9C", "9D"], { isOpening: true });
    expect(errorOf(s, 0, play("9H"))).toBe("mustIncludeThreeOfSpades");
    expect(errorOf(s, 0, pass)).toBe("cannotPassWhenLeading");
  });
});

describe("turns and passing", () => {
  const table = () =>
    state(["4S 9S 10S", "5S 5C 5D 5H 6S", "7S 9C 10C", "8S 9D 10D"]);

  it("goes clockwise and rejects out of turn actions, bombs included", () => {
    const s = run(table(), 0, play("4S"));
    expect(s.turn).toBe(1);
    expect(errorOf(s, 2, play("7S"))).toBe("notYourTurn");
    expect(errorOf(run(s, 1, pass), 1, play("5S 5C 5D 5H"))).toBe("youPassed");
    expect(errorOf(table(), 1, play("5S 5C 5D 5H"))).toBe("notYourTurn");
  });

  it("locks a passed player out until the round resets", () => {
    let s = run(table(), 0, play("4S"));
    s = run(s, 1, pass);
    s = run(s, 2, play("7S"));
    s = run(s, 3, play("8S"));
    s = run(s, 0, play("9S"));
    expect(s.turn).toBe(2);
    s = run(s, 2, pass);
    s = run(s, 3, pass);
    expect(s).toMatchObject({ turn: 0, pile: null, passed: [false, false, false, false] });
    expect(errorOf(s, 0, pass)).toBe("cannotPassWhenLeading");
    s = run(s, 0, play("10S"));
    expect(s.winner).toEqual({ seat: 0, reason: "emptiedHand" });
  });

  it("lets a bomb be played on a 2, then needs a stronger bomb", () => {
    const s = run(state(["2H 3H", "5S 5C 5D 5H 6S", "2S 7S", "8S 9D"]), 0, play("2H"));
    const bombed = run(s, 1, play("5S 5C 5D 5H"));
    expect(errorOf(bombed, 2, play("2S"))).toBe("needStrongerBomb");
  });

  it("rejects cards not held", () => {
    expect(errorOf(table(), 0, play("2H"))).toBe("notInHand");
  });

  it("ends the game on the first empty hand, even on a 2", () => {
    const s = run(state(["2S", "3H", "4H", "5H"]), 0, play("2S"));
    expect(s.winner?.seat).toBe(0);
    expect(errorOf(s, 1, pass)).toBe("gameOver");
  });

  it("auto passes on timeout, and plays the lowest card when leading", () => {
    const opening = state(["3S 9H", "9S", "9C", "9D"], { isOpening: true });
    expect(timeoutAction(opening)).toEqual(play("3S"));
    expect(timeoutAction(run(opening, 0, play("3S")))).toEqual(pass);
  });

  it("explains illegal selections from a client view", () => {
    const s = run(table(), 0, play("4S"));
    expect(validatePlay(parseCards("6S"), turnContext(s, 1))).toMatchObject({ ok: true });
    expect(validatePlay(parseCards("5S 5C"), turnContext(s, 1))).toEqual({
      ok: false,
      error: "wrongType",
    });
    expect(combo("4S").type).toBe("single");
  });
});

describe("instant wins", () => {
  it("covers four 2s and a 3 through A run only", () => {
    expect(instantWinKind(parseCards("2S 2C 2D 2H 3S"))).toBe("fourTwos");
    expect(instantWinKind(parseCards("3S 4C 5D 6H 7S 8C 9D 10H JS QC KD AH 5S"))).toBe("fullRun");
    expect(instantWinKind(parseCards("4C 5D 6H 7S 8C 9D 10H JS QC KD AH 2S 2C"))).toBeNull();
    expect(instantWinKind(parseCards("3S 3C 3D 3H 4S 4C 4D 4H 5S 5C 5D 5H 2S"))).toBeNull();
  });

  it("ends the game at the deal", () => {
    const rest = createDeck().filter((c) => c < 48);
    const hands = [
      [...parseCards("2S 2C 2D 2H"), ...rest.slice(0, 9)],
      rest.slice(9, 22),
      rest.slice(22, 35),
      rest.slice(35),
    ];
    expect(createGame(hands).winner).toEqual({ seat: 0, reason: "fourTwos" });
  });

  it("picks one winner when two hands qualify", () => {
    const low = parseCards("3S 4S 5S 6S 7S 8S 9S 10S JS QS KS AS");
    const high = parseCards("3H 4H 5H 6H 7H 8H 9H 10H JH QH KH AH");
    expect(findInstantWin([low, high])).toEqual({ seat: 1, kind: "fullRun" });
    expect(findInstantWin([parseCards("2S 2C 2D 2H"), low])).toEqual({ seat: 1, kind: "fullRun" });
    expect(findInstantWin([low, parseCards("2S 2C 2D 2H")])).toEqual({ seat: 0, kind: "fullRun" });
  });
});

describe("scores", () => {
  it("give the winner one point", () => {
    expect(addWin(addWin(emptyScores(), 2), 2)).toEqual([0, 0, 2, 0]);
  });
});
