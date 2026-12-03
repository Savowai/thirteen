import type { User } from "./table.ts";

export interface AuthEnv {
  /** "dev" accepts unsigned tokens. Only ever set by local scripts and tests. */
  AUTH_MODE?: string;
  SUPABASE_URL?: string;
  /** Public by design. Row level security protects the data. */
  SUPABASE_PUBLISHABLE_KEY?: string;
}

const DEV_TOKEN = /^dev:([A-Za-z0-9_-]{1,40}):([A-Za-z0-9_ ]{1,20})(?::([0-9]{1,2}))?$/;

function devUser(token: string): User | null {
  const match = DEV_TOKEN.exec(token);
  return match ? { userId: match[1]!, username: match[2]!, avatar: Number(match[3] ?? 0) } : null;
}

/**
 * Resolves a token to a user, or null. Asks Supabase on every use, so a removed account
 * stops working at once. Fails closed.
 */
export async function verifyToken(
  token: string,
  env: AuthEnv,
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): Promise<User | null> {
  if (token.startsWith("dev:")) return env.AUTH_MODE === "dev" ? devUser(token) : null;
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = env;
  if (!url || !key || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null;
  const headers = { apikey: key, Authorization: `Bearer ${token}` };
  try {
    const who = await fetcher(`${url}/auth/v1/user`, { headers });
    if (!who.ok) return null;
    const { id } = (await who.json()) as { id?: string };
    if (!id) return null;
    const res = await fetcher(
      `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=username,avatar`,
      { headers },
    );
    if (!res.ok) return null;
    const [profile] = (await res.json()) as { username: string; avatar: number }[];
    return profile ? { userId: id, username: profile.username, avatar: profile.avatar } : null;
  } catch {
    return null;
  }
}
