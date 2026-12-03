"use client";

import { AVATAR_COUNT, USERNAME_PATTERN } from "@thirteen/shared";
import { useState } from "react";
import { saveIdentity, type Identity } from "@/lib/identity.ts";
import { Avatar } from "./Avatar.tsx";

/** Development sign in: pick a name. Replaced by invite only accounts in phase 4. */
export function SignIn({ initial, onDone }: { initial?: Identity | null; onDone: (i: Identity) => void }) {
  const [name, setName] = useState(initial?.username ?? "");
  const [avatar, setAvatar] = useState(initial?.avatar ?? 0);
  const valid = USERNAME_PATTERN.test(name.trim());
  return (
    <form
      className="panel flex w-full max-w-sm flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onDone(saveIdentity(name, avatar));
      }}
    >
      <label className="flex flex-col gap-2 text-sm">
        Your name
        <input className="field" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
      </label>
      <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-label="Avatar">
        {Array.from({ length: AVATAR_COUNT }, (_, i) => (
          <button type="button" key={i} role="radio" aria-checked={avatar === i} aria-label={`Avatar ${i + 1}`} onClick={() => setAvatar(i)} className={`justify-self-center rounded-full ${avatar === i ? "ring-4 ring-gold-light" : "opacity-70"}`}>
            <Avatar avatar={i} className="size-14" />
          </button>
        ))}
      </div>
      <button className="btn-gold" disabled={!valid}>
        Continue
      </button>
      {name && !valid && <p className="text-sm">Use letters, numbers, spaces or underscores.</p>}
    </form>
  );
}
