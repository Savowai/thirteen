"use client";

import { USERNAME_PATTERN } from "@thirteen/shared";
import Link from "next/link";
import { useState } from "react";
import { DEV_AUTH, EMAIL_RESET } from "@/lib/config.ts";
import { loadIdentity, saveIdentity } from "@/lib/identity.ts";
import { accounts, supabase } from "@/lib/supabase.ts";
import { AuthTabs } from "./AuthTabs.tsx";
import { AvatarPicker } from "./AvatarPicker.tsx";
import { InviteEntry } from "./InviteEntry.tsx";

export function SignIn({ onDone }: { onDone: () => void }) {
  return DEV_AUTH ? <DevSignIn onDone={onDone} /> : <AuthTabs initial="login" login={<Login onDone={onDone} />} create={<InviteEntry />} />;
}

/** Local development only: pick a name, no password. */
function DevSignIn({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState(() => loadIdentity()?.username ?? "");
  const [avatar, setAvatar] = useState(() => loadIdentity()?.avatar ?? 0);
  const valid = USERNAME_PATTERN.test(name.trim());
  return (
    <form
      className="panel flex w-full max-w-sm flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        saveIdentity(name, avatar);
        onDone();
      }}
    >
      <label className="flex flex-col gap-2 text-sm">
        Your name
        <input className="field" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
      </label>
      <AvatarPicker value={avatar} onChange={setAvatar} />
      <button className="btn-gold" disabled={!valid}>
        Continue
      </button>
      {name && !valid && <p className="text-sm">Use letters, numbers, spaces or underscores.</p>}
    </form>
  );
}

export function Login({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await work();
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      {forgot ? (
        <form
          className="panel flex flex-col gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset` });
              setMessage("If that email has an account, a reset link is on its way. No email? Ask your host to reset your password.");
            });
          }}
        >
          <label className="flex flex-col gap-2 text-sm">
            Account email
            <input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <button className="btn-gold" disabled={busy}>
            Send reset link
          </button>
          <button type="button" className="text-sm underline" onClick={() => setForgot(false)}>
            Back to log in
          </button>
        </form>
      ) : (
        <form
          className="panel flex flex-col gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await accounts({ action: "login", username: username.trim(), password });
              onDone();
            });
          }}
        >
          <label className="flex flex-col gap-2 text-sm">
            Username
            <input className="field" required value={username} maxLength={20} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" />
          </label>
          <label className="flex flex-col gap-2 text-sm">
            Password
            <input className="field" type="password" required value={password} maxLength={72} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          <button className="btn-gold" disabled={busy}>
            Log in
          </button>
          <button type="button" className="text-sm underline" onClick={() => (EMAIL_RESET ? setForgot(true) : setMessage("Ask your host to reset your password. They will send you a temporary one."))}>
            Forgot password?
          </button>
        </form>
      )}
      {message && <p role="alert" className="rounded-lg bg-black/60 px-3 py-2 text-sm">{message}</p>}
      <p className="flex justify-center gap-4 text-xs underline">
        <Link href="/privacy">Privacy</Link>
        <Link href="/support">Support</Link>
      </p>
    </div>
  );
}
