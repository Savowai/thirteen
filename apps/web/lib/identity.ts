/**
 * Local development identity, used only with NEXT_PUBLIC_AUTH_MODE=dev. The server accepts
 * these tokens only when started in dev mode.
 */
import { USERNAME_PATTERN } from "@thirteen/shared";

export interface Identity {
  userId: string;
  username: string;
  avatar: number;
}

const KEY = "thirteen.identity";

export function loadIdentity(): Identity | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null") as Identity | null;
    return value && USERNAME_PATTERN.test(value.username) ? value : null;
  } catch {
    return null;
  }
}

export function saveIdentity(username: string, avatar: number): Identity {
  const userId = loadIdentity()?.userId ?? crypto.getRandomValues(new Uint32Array(2)).join("-");
  const identity = { userId, username: username.trim(), avatar };
  localStorage.setItem(KEY, JSON.stringify(identity));
  return identity;
}

export const tokenFor = (i: Identity) => `dev:${i.userId}:${i.username}:${i.avatar}`;

export const serverUrl = () =>
  process.env.NEXT_PUBLIC_GAME_SERVER_URL ?? `http://${location.hostname}:8787`;

export async function createTable(token: string): Promise<string> {
  const res = await fetch(`${serverUrl()}/tables`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Server said ${res.status}`);
  return ((await res.json()) as { code: string }).code;
}
