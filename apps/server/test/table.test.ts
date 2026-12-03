import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMERS,
  createTable,
  disconnect,
  handle,
  hostSeat,
  join,
  nextDeadline,
  tick,
  viewFor,
  type Env,
  type Table,
} from "../src/table.ts";

/** A fixed shuffle that deals no instant win. */
function env(): Env {
  let seed = 7;
  return {
    timers: DEFAULT_TIMERS,
    random: (max) => {
      seed = (seed * 48271) % 2147483647;
      return seed % max;
    },
  };
}

const ids = ["a", "b", "c", "d"];

function seated(e: Env): Table {
  const t = createTable("ABC234", "a", 0);
  ids.forEach((id, i) => join(t, { userId: id, username: id, avatar: 0 }, i));
  return t;
}

function sorting(e: Env): Table {
  const t = seated(e);
  for (const id of ids) handle(t, id, { t: "ready", ready: true }, 1_000, e);
  return t;
}

describe("table timers", () => {
  it("ends the sort phase after exactly one minute", () => {
    const e = env();
    const t = sorting(e);
    expect(t.status).toBe("sorting");
    expect(nextDeadline(t, e)).toBe(61_000);
    expect(tick(t, 60_999, e)).toBe(false);
    tick(t, 61_000, e);
    expect(t.status).toBe("playing");
  });

  it("forces a turn after 45 seconds", () => {
    const e = env();
    const t = sorting(e);
    tick(t, 61_000, e);
    const first = t.game!.turn;
    expect(nextDeadline(t, e)).toBe(106_000);
    tick(t, 106_000, e);
    expect(t.game!.turn).toBe((first + 1) % 4);
    expect(t.game!.pile?.combo.cards).toEqual([0]);
  });

  it("holds a seat for 60 seconds, then voids the game", () => {
    const e = env();
    const t = sorting(e);
    disconnect(t, "c", 2_000);
    tick(t, 61_999, e);
    expect(t.seats[2]).not.toBeNull();
    tick(t, 62_000, e);
    expect(t).toMatchObject({ status: "waiting", game: null, result: null });
    expect(t.seats[2]).toBeNull();
    expect(t.notice).toContain("no points");
    expect(t.seats.every((s) => !s || s.score === 0)).toBe(true);
  });

  it("passes the host role on and closes an empty table after 30 minutes", () => {
    const e = env();
    const t = seated(e);
    handle(t, "a", { t: "leave" }, 100, e);
    expect(hostSeat(t)).toBe(1);
    for (const id of ["b", "c", "d"]) handle(t, id, { t: "leave" }, 200, e);
    expect(nextDeadline(t, e)).toBe(200 + 30 * 60_000);
  });

  it("never shows another player's cards", () => {
    const e = env();
    const t = sorting(e);
    ids.forEach((id, i) => {
      const view = viewFor(t, id, 1_000, e);
      expect(view.hand).toEqual(t.game!.hands[i]);
      const others = t.game!.hands.filter((_, j) => j !== i);
      expect(JSON.stringify(view)).not.toContain(JSON.stringify(others[0]));
      expect(view).not.toHaveProperty("game");
    });
  });

  it("limits chat speed and censors profanity", () => {
    const e = env();
    const t = seated(e);
    const first = handle(t, "a", { t: "chat", text: "oh shit, Scunthorpe" }, 0, e);
    expect(first.ok && first.chat?.text).toBe("oh ****, Scunthorpe");
    for (let i = 0; i < 4; i++) handle(t, "a", { t: "chat", text: "hi" }, 10, e);
    expect(handle(t, "a", { t: "chat", text: "hi" }, 20, e)).toMatchObject({ code: "slowDown" });
  });
});
