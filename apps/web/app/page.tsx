"use client";

import { TABLE_CODE_LENGTH, tableCodeSchema } from "@thirteen/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar.tsx";
import { InstallHint } from "@/components/InstallHint.tsx";
import { Notice, Page } from "@/components/Page.tsx";
import { SignIn } from "@/components/SignIn.tsx";
import { getToken, useAccount } from "@/lib/account.ts";
import { DEV_AUTH } from "@/lib/config.ts";
import { createTable } from "@/lib/identity.ts";

export default function Home() {
  const router = useRouter();
  const { account, offline, refresh } = useAccount();
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const parsed = tableCodeSchema.safeParse(code);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      router.push(`/t/${await createTable(await getToken())}`);
    } catch {
      setError("Could not reach the game server. Try again.");
      setBusy(false);
    }
  };

  return (
    <Page title="Thirteen">
      <p className="-mt-3 text-sm opacity-80">Tien Len for four friends</p>
      {offline && <Notice>Could not reach the account service. Check your connection.</Notice>}
      {account === undefined ? null : !account || editing ? (
        <SignIn onDone={() => (setEditing(false), void refresh())} />
      ) : (
        <div className="flex w-full max-w-sm flex-col gap-4">
          <button className="btn-gold min-h-14 text-base" onClick={create} disabled={busy}>
            Create Table
          </button>
          <form
            className="panel flex flex-col gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (parsed.success) router.push(`/t/${code}`);
            }}
          >
            <label className="flex flex-col gap-2 text-sm">
              Table code
              <input className="field text-center text-xl tracking-[0.4em] uppercase" value={code} maxLength={TABLE_CODE_LENGTH} autoCapitalize="characters" autoCorrect="off" onChange={(e) => setCode(e.target.value.toUpperCase().trim())} />
            </label>
            <button className="btn-ghost" disabled={!parsed.success}>
              Join with Code
            </button>
          </form>
          {DEV_AUTH ? (
            <button className="btn-ghost min-h-14 gap-3" onClick={() => setEditing(true)}>
              <Avatar avatar={account.avatar} className="size-9" />
              My Profile: {account.username}
            </button>
          ) : (
            <Link href="/profile" className="btn-ghost min-h-14 gap-3">
              <Avatar avatar={account.avatar} className="size-9" />
              My Profile: {account.username}
            </Link>
          )}
          {account.isAdmin && (
            <Link href="/admin" className="btn-ghost">
              Admin: invites and players
            </Link>
          )}
        </div>
      )}
      {error && <Notice>{error}</Notice>}
      <InstallHint />
    </Page>
  );
}
