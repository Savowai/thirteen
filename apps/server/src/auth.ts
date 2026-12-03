import type { User } from "./table.ts";

export interface AuthEnv {
  /** "dev" accepts unsigned tokens. Only ever set by local scripts and tests. */
  AUTH_MODE?: string;
}

/**
 * Resolves a token to a user, or null. Fails closed: until Supabase verification lands in
 * phase 4, only the explicit dev mode lets anyone in.
 */
export async function verifyToken(token: string, env: AuthEnv): Promise<User | null> {
  if (env.AUTH_MODE !== "dev") return null;
  const match = /^dev:([A-Za-z0-9_-]{1,40}):([A-Za-z0-9_ ]{1,20})(?::([0-9]{1,2}))?$/.exec(token);
  return match ? { userId: match[1]!, username: match[2]!, avatar: Number(match[3] ?? 0) } : null;
}
