import { describe, expect, it } from "vitest";
import { beatFailure, beats, classify, parseCard, parseCards } from "../src/index.ts";
import { combo } from "./helpers.ts";

describe("card order", () => {
  it("runs from the 3 of spades to the 2 of hearts", () => {
    expect(parseCard("3S")).toBe(0);
    expect(parseCard("2H")).toBe(51);
    expect(parseCard("3H")).toBeLessThan(parseCard("4S"));
    expect(parseCard("AH")).toBeLessThan(parseCard("2S"));
  });
});

describe("classify", () => {
  it.each([
    ["3S", "single", 1],
    ["2H", "single", 1],
    ["5S 5H", "pair", 1],
    ["9S 9C 9D", "triple", 1],
    ["3S 4H 5D", "run", 3],
    ["3S 4S 5S 6S 7S 8S 9S 10S JS QS KS AS", "run", 12],
    ["3S 3C 3D 4S 4C 4D", "tripleRun", 2],
    ["3S 3C 3D 4S 4C 4D 5S 5C 5D", "tripleRun", 3],
    ["3S 3C 4S 4C 5S 5C", "pairRun", 3],
    ["3S 3C 4S 4C 5S 5C 6S 6C", "pairRun", 4],
    ["8S 8C 9S 9C 10S 10C JS JC QS QC", "pairRun", 5],
    ["7S 7C 7D 7H", "quad", 1],
  ])("%s is a %s", (codes, type, length) => {
    expect(classify(parseCards(codes))).toMatchObject({ type, length });
  });

  it.each([
    "3S 4S",
    "3S 3C 4S",
    "3S 4S 6S",
    "KS AS 2S",
    "AS 2S 3S",
    "QS QC KS KC AS AC 2S 2C",
    "KS KC AS AC 2S 2C",
    "AS AC AD 2S 2C 2D",
    "3S 3C 4S 4C",
    "3S 3C 3D 5S 5C 5D",
    "3S 3C 3D 3H 4S 4C 4D 4H",
    "3S 3C 3D 4S 4C",
  ])("rejects %s", (codes) => {
    expect(classify(parseCards(codes))).toBeNull();
  });

  it("rejects empty, duplicate and out of range input", () => {
    expect(classify([])).toBeNull();
    expect(classify([4, 4])).toBeNull();
    expect(classify([52])).toBeNull();
    expect(classify([1.5])).toBeNull();
  });
});

describe("normal plays", () => {
  it.each([
    ["3H", "3S"],
    ["4S", "3H"],
    ["5S 5H", "5C 5D"],
    ["6S 6C 6D", "5S 5C 5D"],
    ["4S 5S 6S", "3H 4H 5H"],
    ["3S 4S 5H", "3H 4H 5D"],
  ])("%s beats %s", (a, b) => {
    expect(beats(combo(a), combo(b))).toBe(true);
    expect(beats(combo(b), combo(a))).toBe(false);
  });

  it("requires the same type and length", () => {
    expect(beatFailure(combo("2S 2H"), combo("3S"))).toBe("wrongType");
    expect(beatFailure(combo("4S 5S 6S 7S"), combo("3S 4H 5H"))).toBe("wrongLength");
    expect(beatFailure(combo("3S"), combo("3H"))).toBe("tooLow");
  });
});

/** Weakest to strongest. Every entry must beat every entry before it. */
const BOMB_LADDER = [
  "3S 3C 3D 4S 4C 4D",
  "4S 4C 4D 5S 5C 5D",
  "KS KC KD AS AC AD",
  "3S 3C 3D 4S 4C 4D 5S 5C 5D",
  "4S 4C 4D 5S 5C 5D 6S 6C 6D",
  "3S 3C 3D 4S 4C 4D 5S 5C 5D 6S 6C 6D",
  "3S 3C 4S 4C 5S 5C",
  "3D 3H 4D 4H 5D 5H",
  "4S 4C 5S 5C 6S 6C",
  "QS QC KS KC AS AC",
  "3S 3C 4S 4C 5S 5C 6S 6C",
  "4S 4C 5S 5C 6S 6C 7S 7C",
  "3S 3C 4S 4C 5S 5C 6S 6C 7S 7C",
  "4S 4C 5S 5C 6S 6C 7S 7C 8S 8C",
  "3S 3C 4S 4C 5S 5C 6S 6C 7S 7C 8S 8C",
  "3S 3C 3D 3H",
  "AS AC AD AH",
  "2S 2C 2D 2H",
].map(combo);

describe("bombs", () => {
  it("follow the full strength order", () => {
    BOMB_LADDER.forEach((high, i) => {
      BOMB_LADDER.forEach((low, j) => {
        expect(beats(high, low), `${i} over ${j}`).toBe(i > j);
      });
    });
  });

  it.each([
    "3S",
    "2H",
    "2S 2H",
    "2S 2C 2H",
    "4S 5S 6S",
    "3H 4H 5H 6H 7H 8H 9H 10H JH QH KH AH",
  ])("every bomb beats the normal play %s", (normal) => {
    for (const bomb of BOMB_LADDER) {
      expect(beats(bomb, combo(normal))).toBe(true);
      expect(beatFailure(combo(normal), bomb)).toBe("needStrongerBomb");
    }
  });
});
