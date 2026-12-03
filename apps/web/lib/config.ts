/** "dev" is the local name picker used by `pnpm play`. Anything else means real accounts. */
export const DEV_AUTH = process.env.NEXT_PUBLIC_AUTH_MODE === "dev";

// Both values are public by design: row level security and the server protect the data.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://brmibsjzpbhzzvmofdwf.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_EgWKcvyygb_gEbDLy4evvQ_pJJ0EAfk";
