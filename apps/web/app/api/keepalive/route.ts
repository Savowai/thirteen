import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config.ts";

export const dynamic = "force-dynamic";

/** Run daily by Vercel so the free Supabase project is not paused for inactivity. */
export async function GET() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/invite_is_open`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: "keepalive" }),
    cache: "no-store",
  });
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 502 });
}
