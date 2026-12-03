"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar.tsx";
import { AvatarPicker } from "@/components/AvatarPicker.tsx";
import { Modal } from "@/components/Modal.tsx";
import { Notice, Page } from "@/components/Page.tsx";
import { signOut, useAccount } from "@/lib/account.ts";
import { useBlocks } from "@/lib/blocks.ts";
import { accounts, supabase } from "@/lib/supabase.ts";

export default function ProfilePage() {
  const router = useRouter();
  const { account, refresh } = useAccount();
  const { blocked, setBlock } = useBlocks();
  const [names, setNames] = useState<Record<string, string>>({});
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (account === null) router.replace("/");
  }, [account, router]);
  useEffect(() => {
    if (!blocked.length) return;
    void supabase()
      .from("profiles")
      .select("id, username")
      .in("id", blocked)
      .then(({ data }) => setNames(Object.fromEntries((data ?? []).map((p) => [p.id, p.username]))));
  }, [blocked]);

  if (!account) return <Page title="My Profile" back>{null}</Page>;

  return (
    <Page title="My Profile" back>
      <div className="panel flex w-full max-w-sm flex-col items-center gap-3 p-5">
        <Avatar avatar={account.avatar} className="size-20" />
        <p className="font-title text-2xl text-gold-light">{account.username}</p>
        <p className="text-sm">
          {account.wins} wins in {account.games} games
        </p>
        <AvatarPicker
          value={account.avatar}
          onChange={async (avatar) => {
            await supabase().from("profiles").update({ avatar }).eq("id", account.userId);
            await refresh();
          }}
        />
      </div>

      <form
        className="panel flex w-full max-w-sm flex-col gap-3 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase().auth.updateUser({ password });
          setMessage(error ? error.message : "Password changed.");
          if (!error) setPassword("");
        }}
      >
        <label className="flex flex-col gap-2 text-sm">
          Change password
          <input className="field" type="password" minLength={8} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </label>
        <button className="btn-ghost">Save</button>
      </form>

      {blocked.length > 0 && (
        <div className="panel w-full max-w-sm p-4">
          <h2 className="mb-2 font-title text-xl text-gold-light">Blocked players</h2>
          {blocked.map((id) => (
            <div key={id} className="flex items-center justify-between py-1 text-sm">
              <span>{names[id] ?? "Player"}</span>
              <button className="btn-ghost min-h-9" onClick={() => void setBlock(id, false)}>
                Unblock
              </button>
            </div>
          ))}
        </div>
      )}

      {message && <Notice>{message}</Notice>}
      <button className="btn-ghost" onClick={() => void signOut().then(() => router.replace("/"))}>
        Log out
      </button>
      <button className="text-sm underline opacity-80" onClick={() => setDeleting(true)}>
        Delete my account
      </button>

      {deleting && (
        <Modal title="Delete account?" onClose={() => setDeleting(false)}>
          <p className="text-sm">This removes your account, wins and block list for good. Type your username to confirm.</p>
          <input className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Your username" autoCapitalize="none" />
          <button
            className="btn-gold"
            disabled={confirm !== account.username}
            onClick={async () => {
              try {
                await accounts({ action: "delete" });
                await signOut();
                router.replace("/");
              } catch (e) {
                setDeleting(false);
                setMessage((e as Error).message);
              }
            }}
          >
            Delete forever
          </button>
        </Modal>
      )}
    </Page>
  );
}
