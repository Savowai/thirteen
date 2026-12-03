"use client";

import { TABLE_CODE_LENGTH, tableCodeSchema } from "@thirteen/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar.tsx";
import { SignIn } from "@/components/SignIn.tsx";
import { createTable, loadIdentity, type Identity } from "@/lib/identity.ts";

export default function Home() {
  const router = useRouter();
  const [identity, setIdentity] = useState<Identity | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setIdentity(loadIdentity()), []);
  const parsed = tableCodeSchema.safeParse(code);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      router.push(`/t/${await createTable(identity!)}`);
    } catch {
      setError("Could not reach the game server. Try again.");
      setBusy(false);
    }
  };

  return (
    <main className="rail flex h-dvh p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="felt flex flex-1 flex-col items-center gap-6 overflow-y-auto rounded-[2rem] px-5 py-10">
        <header className="text-center">
          <h1 className="font-title text-6xl font-bold tracking-wide text-gold-light drop-shadow-lg">Thirteen</h1>
          <p className="mt-1 text-sm opacity-80">Tien Len for four friends</p>
        </header>
        {identity === undefined ? null : !identity || editing ? (
          <SignIn initial={identity} onDone={(i) => (setIdentity(i), setEditing(false))} />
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
            <button className="btn-ghost min-h-14 gap-3" onClick={() => setEditing(true)}>
              <Avatar avatar={identity.avatar} className="size-9" />
              My Profile: {identity.username}
            </button>
          </div>
        )}
        {error && <p role="alert" className="rounded-lg bg-red-950/80 px-3 py-2 text-sm">{error}</p>}
      </div>
    </main>
  );
}
