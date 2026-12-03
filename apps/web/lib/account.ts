"use client";

import { useCallback, useEffect, useState } from "react";
import { DEV_AUTH } from "./config.ts";
import { loadIdentity, tokenFor, type Identity } from "./identity.ts";
import { supabase } from "./supabase.ts";

export interface Account extends Identity {
  isAdmin: boolean;
  wins: number;
  games: number;
}

/** The token the game server checks. Supabase refreshes it when it is close to expiry. */
export async function getToken(): Promise<string> {
  if (DEV_AUTH) {
    const identity = loadIdentity();
    return identity ? tokenFor(identity) : "";
  }
  return (await supabase().auth.getSession()).data.session?.access_token ?? "";
}

async function fetchAccount(): Promise<Account | null> {
  if (DEV_AUTH) {
    const identity = loadIdentity();
    return identity && { ...identity, isAdmin: false, wins: 0, games: 0 };
  }
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) return null;
  const { data: p, error } = await supabase()
    .from("profiles")
    .select("username, avatar, is_admin, wins, games")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!p) {
    // The account was removed.
    await supabase().auth.signOut({ scope: "local" });
    return null;
  }
  return { userId: id, username: p.username, avatar: p.avatar, isAdmin: p.is_admin, wins: p.wins, games: p.games };
}

/** `undefined` while loading, `null` when signed out. */
export function useAccount() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [offline, setOffline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchAccount();
      setOffline(false);
      // Keep the same object when nothing changed, so live connections are left alone.
      setAccount((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    if (DEV_AUTH) return;
    // Deferred: Supabase holds a lock while this callback runs.
    const { data } = supabase().auth.onAuthStateChange(() => setTimeout(refresh, 0));
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  return { account, offline, refresh };
}

export async function signOut(): Promise<void> {
  if (!DEV_AUTH) await supabase().auth.signOut({ scope: "local" });
}
