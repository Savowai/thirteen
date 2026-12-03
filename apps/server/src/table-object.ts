import { DurableObject } from "cloudflare:workers";
import { clientMessageSchema, type ServerMessage } from "@thirteen/shared";
import { verifyToken } from "./auth.ts";
import type { WorkerEnv } from "./env.ts";
import { recordGame } from "./stats.ts";
import {
  DEFAULT_TIMERS,
  createTable,
  disconnect,
  handle,
  isExpired,
  join,
  nextDeadline,
  seatOf,
  tick,
  viewFor,
  type Env,
  type Table,
} from "./table.ts";

type CloseReason = Extract<ServerMessage, { t: "closed" }>["reason"];
interface Attachment {
  userId: string | null;
}

const MAX_SOCKETS = 16;
const MAX_MESSAGE_BYTES = 8192;

/** One per table. The only authority on its game. Uses hibernating WebSockets and one alarm. */
export class TableObject extends DurableObject<WorkerEnv> {
  private table: Table | null = null;
  private readonly config: Env;
  /** Serialises handlers across the await in token verification. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(ctx: DurableObjectState, env: WorkerEnv) {
    super(ctx, env);
    const ms = (value: string | undefined, fallback: number) => Number(value) || fallback;
    this.config = {
      timers: {
        sortMs: ms(env.SORT_MS, DEFAULT_TIMERS.sortMs),
        turnMs: ms(env.TURN_MS, DEFAULT_TIMERS.turnMs),
        awayMs: ms(env.AWAY_MS, DEFAULT_TIMERS.awayMs),
        graceMs: ms(env.GRACE_MS, DEFAULT_TIMERS.graceMs),
        emptyMs: ms(env.EMPTY_MS, DEFAULT_TIMERS.emptyMs),
      },
    };
    ctx.blockConcurrencyWhile(async () => {
      this.table = (await ctx.storage.get<Table>("table")) ?? null;
    });
  }

  /** Claims this code for a new table. Returns false if the code is already in use. */
  async create(code: string, hostId: string): Promise<boolean> {
    if (this.table) return false;
    this.table = createTable(code, hostId, Date.now());
    await this.save();
    return true;
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a WebSocket", { status: 426 });
    }
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      return new Response("Too many connections", { status: 429 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ userId: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    return this.serial(() => this.onMessage(ws, raw));
  }

  override webSocketClose(ws: WebSocket): Promise<void> {
    return this.serial(() => this.onClose(ws));
  }

  override webSocketError(ws: WebSocket): Promise<void> {
    return this.serial(() => this.onClose(ws));
  }

  override alarm(): Promise<void> {
    return this.serial(async () => {
      if (!this.table) return;
      const now = Date.now();
      if (isExpired(this.table, now, this.config.timers)) {
        for (const ws of this.ctx.getWebSockets()) this.close(ws, "tableNotFound");
        this.table = null;
        await this.ctx.storage.deleteAll();
        return;
      }
      const changed = tick(this.table, now, this.config);
      await this.save();
      if (changed) this.broadcast();
    });
  }

  private serial(work: () => Promise<void>): Promise<void> {
    const run = this.queue.then(work);
    this.queue = run.catch(() => {});
    return run;
  }

  private async onMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_BYTES) return ws.close(1009, "Too big");
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return this.error(ws, "badMessage", "Unreadable message.");
    }
    const parsed = clientMessageSchema.safeParse(json);
    if (!parsed.success) return this.error(ws, "badMessage", "Unrecognised message.");
    const msg = parsed.data;
    if (msg.t === "ping") return this.send(ws, { t: "pong" });

    const table = this.table;
    if (!table) return this.close(ws, "tableNotFound");
    const timedOut = tick(table, Date.now(), this.config);
    const userId = (ws.deserializeAttachment() as Attachment).userId;

    if (msg.t === "join") {
      if (userId) return this.error(ws, "badState", "Already joined.");
      const user = await verifyToken(msg.token, this.env);
      if (!user) return this.close(ws, "unauthorized");
      const result = join(table, user, Date.now());
      if (!result.ok) return this.close(ws, "tableFull");
      for (const other of this.socketsOf(user.userId)) {
        if (other !== ws) this.close(other, "replaced");
      }
      ws.serializeAttachment({ userId: user.userId } satisfies Attachment);
      await this.save();
      this.send(ws, { t: "history", entries: table.chat });
      return this.broadcast();
    }

    if (!userId) return this.close(ws, "unauthorized");
    const result = handle(table, userId, msg, Date.now(), this.config);
    if (!result.ok) {
      this.error(ws, result.code, result.message);
      if (timedOut) {
        await this.save();
        this.broadcast();
      }
      return;
    }
    if (result.removed) {
      for (const other of this.socketsOf(result.removed.userId)) {
        this.close(other, result.removed.reason);
      }
    }
    await this.save();
    if (result.chat) {
      for (const other of this.ctx.getWebSockets()) {
        if (this.userOf(other)) this.send(other, { t: "chat", entry: result.chat });
      }
      if (!timedOut) return;
    }
    this.broadcast();
  }

  private async onClose(ws: WebSocket): Promise<void> {
    const userId = this.userOf(ws);
    if (!userId || !this.table) return;
    // Detach first so this socket no longer counts as the user's connection.
    ws.serializeAttachment({ userId: null } satisfies Attachment);
    if (this.socketsOf(userId).length > 0 || seatOf(this.table, userId) < 0) return;
    disconnect(this.table, userId, Date.now());
    await this.save();
    this.broadcast();
  }

  private async save(): Promise<void> {
    if (!this.table) return;
    const finished = this.table.unrecorded;
    this.table.unrecorded = null;
    if (finished) this.ctx.waitUntil(recordGame(finished, this.env));
    await this.ctx.storage.put("table", this.table);
    const next = nextDeadline(this.table, this.config);
    if (next === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(next);
  }

  private userOf(ws: WebSocket): string | null {
    return (ws.deserializeAttachment() as Attachment | null)?.userId ?? null;
  }

  private socketsOf(userId: string): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => this.userOf(ws) === userId);
  }

  private broadcast(): void {
    if (!this.table) return;
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const userId = this.userOf(ws);
      if (userId && seatOf(this.table, userId) >= 0) {
        this.send(ws, { t: "state", view: viewFor(this.table, userId, now, this.config) });
      }
    }
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // The socket is already gone. Its close handler tidies up.
    }
  }

  private error(ws: WebSocket, code: string, message: string): void {
    this.send(ws, { t: "error", code, message });
  }

  private close(ws: WebSocket, reason: CloseReason): void {
    this.send(ws, { t: "closed", reason });
    ws.serializeAttachment({ userId: null } satisfies Attachment);
    try {
      ws.close(4000, reason);
    } catch {
      // Already closed.
    }
  }
}
