"use client";

import { useCallback, useEffect, useState } from "react";
import { DEV_AUTH } from "./config.ts";
import { supabase } from "./supabase.ts";

/** Players you have blocked. Their chat and emotes are hidden from you. */
export function useBlocks() {
  const [blocked, setBlocked] = useState<string[]>([]);

  const reload = useCallback(async () => {
    if (DEV_AUTH) return;
    const { data } = await supabase().from("blocks").select("blocked");
    if (data) setBlocked(data.map((r) => r.blocked as string));
  }, []);
  useEffect(() => void reload(), [reload]);

  const setBlock = useCallback(
    async (userId: string, on: boolean) => {
      if (DEV_AUTH) {
        setBlocked((b) => (on ? [...b, userId] : b.filter((id) => id !== userId)));
        return;
      }
      const table = supabase().from("blocks");
      await (on ? table.insert({ blocked: userId }) : table.delete().eq("blocked", userId));
      await reload();
    },
    [reload],
  );

  return { blocked, setBlock };
}
