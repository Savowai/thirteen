/** A headless player used by tests and local development. Never part of the real game. */
import { classify, isBomb, legalPlays, type Card } from "@thirteen/rules";
import type { ChatEntry, ClientMessage, ServerMessage, TableView } from "@thirteen/shared";

export interface BotOptions {
  autoReady?: boolean;
  autoPlay?: boolean;
  autoRematch?: boolean;
  /** Pause before acting, to look human in the dev UI. */
  delayMs?: number;
}

type DistributiveOmit<T, K extends string> = T extends unknown ? Omit<T, K> : never;
export type Outgoing = DistributiveOmit<ClientMessage, never>;

/** The weakest legal play, saving bombs for last. Null means pass. */
export function choosePlay(view: TableView): Card[] | null {
  const options = legalPlays({
    hand: view.hand,
    pile: view.pile ? classify(view.pile.cards) : null,
    isOpening: view.isOpening,
    isTurn: true,
    hasPassed: false,
  }).sort(
    (a, b) => Number(isBomb(a)) - Number(isBomb(b)) || b.cards.length - a.cards.length || a.top - b.top,
  );
  return options[0]?.cards ?? null;
}

export class Bot {
  view: TableView | null = null;
  readonly views: TableView[] = [];
  readonly chats: ChatEntry[] = [];
  readonly errors: string[] = [];
  closedReason: string | null = null;
  private ws: WebSocket | null = null;
  private acted = "";
  private listeners = new Set<() => void>();

  readonly serverUrl: string;
  readonly code: string;
  readonly token: string;
  options: BotOptions;

  constructor(serverUrl: string, code: string, token: string, options: BotOptions = {}) {
    this.serverUrl = serverUrl;
    this.code = code;
    this.token = token;
    this.options = options;
  }

  connect(): this {
    const url = `${this.serverUrl.replace(/^http/, "ws")}/tables/${this.code}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;
    this.view = null;
    this.closedReason = null;
    this.acted = "";
    ws.addEventListener("open", () => this.send({ t: "join", token: this.token }));
    ws.addEventListener("message", (event) => {
      if (ws !== this.ws) return;
      this.receive(JSON.parse(String(event.data)) as ServerMessage);
    });
    ws.addEventListener("error", () => {});
    return this;
  }

  /** Drops the connection without leaving the table. */
  drop(): void {
    const ws = this.ws;
    this.ws = null;
    ws?.close();
  }

  send(msg: Outgoing): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  waitFor(predicate: () => boolean, what: string, timeoutMs = 10_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const done = () => {
        if (!predicate()) return;
        clearTimeout(timer);
        this.listeners.delete(done);
        resolve();
      };
      const timer = setTimeout(() => {
        this.listeners.delete(done);
        const v = this.view;
        reject(new Error(`Timed out waiting for ${what} (status ${v?.status}, closed ${this.closedReason}, errors ${this.errors.slice(-3)})`));
      }, timeoutMs);
      this.listeners.add(done);
      done();
    });
  }

  until(predicate: (v: TableView) => boolean, what: string, timeoutMs?: number): Promise<void> {
    return this.waitFor(() => this.view !== null && predicate(this.view), what, timeoutMs);
  }

  private receive(msg: ServerMessage): void {
    if (msg.t === "state") {
      this.view = msg.view;
      this.views.push(msg.view);
      this.react(msg.view);
    } else if (msg.t === "chat") this.chats.push(msg.entry);
    else if (msg.t === "history") this.chats.push(...msg.entries);
    else if (msg.t === "error") this.errors.push(msg.code);
    else if (msg.t === "closed") this.closedReason = msg.reason;
    for (const listener of [...this.listeners]) listener();
  }

  private react(view: TableView): void {
    const me = view.seats[view.you];
    if (!me) return;
    const once = (key: string, msg: Outgoing) => {
      if (this.acted === key) return;
      this.acted = key;
      if (this.options.delayMs) setTimeout(() => this.send(msg), this.options.delayMs);
      else this.send(msg);
    };
    const full = view.seats.every((s) => s !== null);
    if (this.options.autoReady && !me.ready && full && (view.status === "waiting" || view.status === "sorting")) {
      once(`ready:${view.status}:${view.turnId}`, { t: "ready", ready: true });
    } else if (this.options.autoRematch && !me.ready && view.status === "finished") {
      once(`rematch:${view.turnId}`, { t: "rematch" });
    } else if (this.options.autoPlay && view.status === "playing" && view.turn === view.you) {
      const cards = choosePlay(view);
      once(`turn:${view.turnId}`, cards ? { t: "play", turnId: view.turnId, cards } : { t: "pass", turnId: view.turnId });
    }
  }
}

export const devToken = (id: string, name: string, avatar = 0) => `dev:${id}:${name}:${avatar}`;

export async function createRemoteTable(serverUrl: string, token: string): Promise<string> {
  const res = await fetch(`${serverUrl}/tables`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Could not create a table: ${res.status}`);
  return ((await res.json()) as { code: string }).code;
}
