"use client";

import { USERNAME_PATTERN } from "@thirteen/shared";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AvatarPicker } from "@/components/AvatarPicker.tsx";
import { Notice, Page } from "@/components/Page.tsx";
import { useAccount } from "@/lib/account.ts";
import { accounts, supabase } from "@/lib/supabase.ts";

export default function InvitePage() {
  const token = String(useParams().token);
  const router = useRouter();
  const { account } = useAccount();
  const [open, setOpen] = useState<boolean | null>(null);
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [avatar, setAvatar] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void supabase()
      .rpc("invite_is_open", { p_token: token })
      .then(({ data, error: failed }) => (failed ? setError("Could not check this invite. Reload to try again.") : setOpen(data === true)));
  }, [token]);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const valid = USERNAME_PATTERN.test(form.username.trim()) && form.email.includes("@") && form.password.length >= 8;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await accounts({ action: "signup", invite: token, avatar, ...form });
      router.replace("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Page title="Join Thirteen">
      {account && !busy ? (
        <>
          <Notice>You are already signed in as {account.username}.</Notice>
          <Link href="/" className="btn-gold">
            Go to the game
          </Link>
        </>
      ) : open === false ? (
        <>
          <Notice>This invite has been used, has expired or was turned off. Ask your host for a new one.</Notice>
          <Link href="/" className="btn-ghost">
            I already have an account: Log in
          </Link>
        </>
      ) : open ? (
        <form
          className="panel flex w-full max-w-sm flex-col gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void submit();
          }}
        >
          <label className="flex flex-col gap-2 text-sm">
            Username, shown to other players
            <input className="field" value={form.username} maxLength={20} onChange={set("username")} autoComplete="username" autoCapitalize="none" autoCorrect="off" />
          </label>
          <label className="flex flex-col gap-2 text-sm">
            Email, for password reset only
            <input className="field" type="email" value={form.email} onChange={set("email")} autoComplete="email" />
          </label>
          <label className="flex flex-col gap-2 text-sm">
            Password, 8 characters or more
            <input className="field" type="password" value={form.password} maxLength={72} onChange={set("password")} autoComplete="new-password" />
          </label>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          <button className="btn-gold" disabled={!valid || busy}>
            Create account
          </button>
          <Link href="/" className="btn-ghost">
            I already have an account: Log in
          </Link>
          <Link href="/privacy" className="text-center text-xs underline">
            Privacy
          </Link>
        </form>
      ) : null}
      {error && <Notice>{error}</Notice>}
    </Page>
  );
}
