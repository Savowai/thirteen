/** "dev" is the local name picker used by `pnpm play`. Anything else means real accounts. */
export const DEV_AUTH = process.env.NEXT_PUBLIC_AUTH_MODE === "dev";

// Both values are public by design: row level security and the server protect the data.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://brmibsjzpbhzzvmofdwf.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_EgWKcvyygb_gEbDLy4evvQ_pJJ0EAfk";

/** Reset emails need a mail provider on the Supabase project. Until then the host resets passwords. */
export const EMAIL_RESET = process.env.NEXT_PUBLIC_EMAIL_RESET === "true";
