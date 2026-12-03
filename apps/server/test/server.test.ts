/** Integration: a real local Worker and Durable Object, played over real WebSockets. */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { unstable_dev, type Unstable_DevWorker } from "wrangler";
import { Bot, createRemoteTable, devToken, type BotOptions } from "../bots/bot.ts";

let worker: Unstable_DevWorker;
let url: string;
let bots: Bot[] = [];
let users = 0;

beforeAll(async () => {
  worker = await unstable_dev("src/index.ts", {
    config: "wrangler.jsonc",
    ip: "127.0.0.1",
    persist: false,
    logLevel: "error",
    vars: {
      AUTH_MODE: "dev",
      SUPABASE_URL: "",
      SORT_MS: "2500",
      TURN_MS: "1500",
      AWAY_MS: "200",
      GRACE_MS: "2000",
      EMPTY_MS: "1500",
    },
    experimental: { disableExperimentalWarning: true },
  });
  url = `http://127.0.0.1:${worker.port}`;
});

afterAll(async () => {
  await worker?.stop();
});

afterEach(() => {
  for (const bot of bots) bot.drop();
  bots = [];
});

function bot(code: string, options: BotOptions = {}): Bot {
  const n = ++users;
  const b = new Bot(url, code, devToken(`u${n}`, `Player ${n}`), options);
  bots.push(b);
  return b.connect();
}

async function table(options: BotOptions = {}, count = 4): Promise<Bot[]> {
  const code = await createRemoteTable(url, devToken(`u${users + 1}`, "Host"));
  const seated: Bot[] = [];
  for (let i = 0; i < count; i++) {
    const b = bot(code, options);
    await b.until((v) => v.you === i, `seat ${i}`);
    seated.push(b);
  }
  return seated;
}

/** Readies everyone and waits for the sort phase, redealing past rare instant wins. */
async function toSorting(players: Bot[]): Promise<void> {
  const first = players[0]!;
  await first.until((v) => v.seats.every(Boolean), "four seats");
  for (const p of players) p.send({ t: "ready", ready: true });
  for (;;) {
    await first.until((v) => v.status === "sorting" || v.status === "finished", "the deal");
    if (first.view!.status === "sorting") break;
    const id = first.view!.turnId;
    for (const p of players) p.send({ t: "rematch" });
    await first.until((v) => v.turnId !== id, "a redeal");
  }
  await Promise.all(players.map((p) => p.until((v) => v.status === "sorting", "sorting")));
}

async function toPlaying(players: Bot[]): Promise<void> {
  await toSorting(players);
  for (const p of players) p.send({ t: "ready", ready: true });
  await Promise.all(players.map((p) => p.until((v) => v.status === "playing", "playing")));
}

const inTurn = (players: Bot[]) => players[players[0]!.view!.turn!]!;

describe("access", () => {
  it("rejects bad tokens and unknown tables", async () => {
    expect((await fetch(`${url}/tables`, { method: "POST" })).status).toBe(401);
    const code = await createRemoteTable(url, devToken("x", "X"));
    const bad = new Bot(url, code, "nonsense").connect();
    await bad.waitFor(() => bad.closedReason === "unauthorized", "rejection");
    const lost = bot("ZZZZZZ");
    await lost.waitFor(() => lost.closedReason === "tableNotFound", "not found");
    expect(bad.views).toHaveLength(0);
  });

  it("seats exactly four", async () => {
    const players = await table();
    const fifth = bot(players[0]!.code);
    await fifth.waitFor(() => fifth.closedReason === "tableFull", "full");
  });

  it("closes an empty table", async () => {
    const [only] = await table({}, 1);
    only!.send({ t: "leave" });
    await only!.waitFor(() => only!.closedReason === "left", "leaving");
    await new Promise((r) => setTimeout(r, 2500));
    const late = bot(only!.code);
    await late.waitFor(() => late.closedReason === "tableNotFound", "closed table");
  });
});

describe("full games", () => {
  it("four bots play, rematch and reset scores", async () => {
    const players = await table({ autoReady: true, autoPlay: true });
    const first = players[0]!;
    await Promise.all(players.map((p) => p.until((v) => v.status === "finished", "a winner", 30_000)));

    const deal = players.map((p) => p.views.find((v) => v.hand.length === 13));
    if (deal.every(Boolean)) {
      expect(new Set(deal.flatMap((v) => v!.hand)).size).toBe(52);
    }
    const { result, seats } = first.view!;
    expect(seats[result!.seat]!.score).toBe(1);
    expect(seats.reduce((sum, s) => sum + s!.score, 0)).toBe(1);
    expect(players.flatMap((p) => p.errors)).toEqual([]);

    for (const p of players) p.options.autoPlay = true;
    for (const p of players) p.send({ t: "rematch" });
    await first.until((v) => v.status === "finished" && v.seats.reduce((n, s) => n + s!.score, 0) === 2, "second game", 30_000);

    players[1]!.send({ t: "resetScores" });
    await players[1]!.waitFor(() => players[1]!.errors.includes("notHost"), "host check");
    first.send({ t: "resetScores" });
    await first.until((v) => v.seats.every((s) => s!.score === 0), "reset");
  });
});

describe("sort phase and turns", () => {
  it("starts early only when all four are ready", async () => {
    const players = await table();
    await toSorting(players);
    for (const p of players.slice(0, 3)) p.send({ t: "ready", ready: true });
    await players[0]!.until((v) => v.seats.filter((s) => s!.ready).length === 3, "three ready");
    expect(players[0]!.view!.status).toBe("sorting");
    const endsAt = players[0]!.view!.sortEndsAt!;
    players[3]!.send({ t: "ready", ready: true });
    await players[0]!.until((v) => v.status === "playing", "early start");
    expect(players[0]!.view!.serverNow).toBeLessThan(endsAt);
  });

  it("starts when the sort timer ends, then auto plays idle turns", async () => {
    const players = await table();
    await toSorting(players);
    await players[0]!.until((v) => v.status === "playing", "sort timeout");
    const opener = players[0]!.view!.turn!;
    await players[0]!.until((v) => v.turn === (opener + 1) % 4, "forced opening");
    expect(players[0]!.view!.pile!.cards).toEqual([0]);
    await players[0]!.until((v) => v.turn === (opener + 2) % 4, "forced pass");
    expect(players[0]!.view!.seats[(opener + 1) % 4]!.passed).toBe(true);
  });

  it("rejects out of turn and stale actions", async () => {
    const players = await table();
    await toPlaying(players);
    const turn = players[0]!.view!.turn!;
    const other = players[(turn + 1) % 4]!;
    other.send({ t: "pass", turnId: other.view!.turnId });
    await other.waitFor(() => other.errors.includes("notYourTurn"), "turn check");
    const current = players[turn]!;
    current.send({ t: "play", turnId: current.view!.turnId - 1, cards: [0] });
    await current.waitFor(() => current.errors.includes("staleTurn"), "stale check");
  });
});

describe("connections", () => {
  it("restores the full state on reconnect, including during sorting", async () => {
    const players = await table();
    await toSorting(players);
    const p = players[2]!;
    const arranged = [...p.view!.hand].reverse();
    p.send({ t: "arrange", cards: arranged });
    await p.until((v) => v.hand[0] === arranged[0], "arrangement");
    p.drop();
    await players[0]!.until((v) => v.seats[2]!.connected === false, "disconnect seen");
    p.connect();
    await p.until((v) => v.you === 2, "reconnect");
    expect(p.view!.status).toBe("sorting");
    expect(p.view!.hand).toEqual(arranged);
  });

  it("auto passes a disconnected player quickly", async () => {
    const players = await table();
    await toPlaying(players);
    const away = inTurn(players);
    const seat = away.view!.you;
    const watcher = players[(seat + 1) % 4]!;
    away.drop();
    await watcher.until((v) => v.turn !== seat, "away turn", 1_200);
  });

  it("voids the game after the grace period and accepts a replacement", async () => {
    const players = await table();
    await toPlaying(players);
    players[3]!.drop();
    const first = players[0]!;
    await first.until((v) => v.status === "waiting", "void", 8_000);
    expect(first.view!.seats[3]).toBeNull();
    expect(first.view!.notice).toContain("no points");
    expect(first.view!.seats.every((s) => !s || s.score === 0)).toBe(true);
    const sub = bot(first.code);
    await sub.until((v) => v.you === 3, "replacement");
    await toSorting([players[0]!, players[1]!, players[2]!, sub]);
  });

  it("voids the game at once when someone leaves, and relays chat", async () => {
    const players = await table();
    await toPlaying(players);
    players[1]!.send({ t: "chat", text: "gg" });
    await players[2]!.waitFor(() => players[2]!.chats.some((c) => c.text === "gg"), "chat");
    players[1]!.send({ t: "leave" });
    await players[0]!.until((v) => v.status === "waiting" && v.seats[1] === null, "void");
    expect(players[0]!.view!.hand).toEqual([]);
  });
});
