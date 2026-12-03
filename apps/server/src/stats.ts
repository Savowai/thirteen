import type { AuthEnv } from "./auth.ts";
import type { FinishedGame } from "./table.ts";

export interface StatsEnv extends AuthEnv {
  /** Wrangler secret whose hash is stored in the database. Without it nothing is recorded. */
  STATS_SECRET?: string;
}

export async function recordGame(game: FinishedGame, env: StatsEnv): Promise<void> {
  if (!env.STATS_SECRET || !env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/record_game`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: env.STATS_SECRET, p_winner: game.winner, p_players: game.players }),
  });
  if (!res.ok) console.error("Could not record a game", res.status);
}
