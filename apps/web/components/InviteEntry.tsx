"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Accepts a whole invite link or just its code. */
export function inviteFrom(text: string): string | null {
  const value = text.trim();
  return /\/invite\/([A-Za-z0-9]+)/.exec(value)?.[1] ?? (/^[A-Za-z0-9]{16,64}$/.test(value) ? value : null);
}

/** Creating an account needs an invite, so this asks for it. */
export function InviteEntry() {
  const router = useRouter();
  const [text, setText] = useState("");
  const token = inviteFrom(text);
  return (
    <form
      className="panel flex w-full flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (token) router.push(`/invite/${token}`);
      }}
    >
      <label className="flex flex-col gap-2 text-sm">
        Paste your invite link
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </label>
      <button className="btn-gold" disabled={!token}>
        Continue
      </button>
      <p className="text-xs opacity-80">Thirteen is invite only. No link yet? Ask your host to send you one.</p>
    </form>
  );
}
