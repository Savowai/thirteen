import { PLAYERS } from "./cards.ts";

/** Table scoreboard, indexed by seat. */
export type Scores = number[];

export const emptyScores = (): Scores => Array.from({ length: PLAYERS }, () => 0);

/** Winner gets 1 point, everyone else 0. */
export const addWin = (scores: Scores, seat: number): Scores =>
  scores.map((s, i) => (i === seat ? s + 1 : s));
