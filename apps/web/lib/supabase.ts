import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config.ts";

let client: SupabaseClient | null = null;

/** Created lazily so server rendering never touches browser storage. */
export const supabase = (): SupabaseClient => (client ??= createClient(SUPABASE_URL, SUPABASE_KEY));

interface AccountsReply {
  session?: { access_token: string; refresh_token: string };
  password?: string;
}

/** Calls the `accounts` edge function. Throws with a message fit to show the player. */
export async function accounts(body: Record<string, unknown>): Promise<AccountsReply> {
  const token = (await supabase().auth.getSession()).data.session?.access_token;
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/accounts`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not connect. Check your internet and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as AccountsReply & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  if (data.session) {
    const { error } = await supabase().auth.setSession(data.session);
    if (error) throw new Error("Could not start your session. Try logging in.");
  }
  return data;
}
