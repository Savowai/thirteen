"use client";

import { useState, type ReactNode } from "react";

export type AuthTab = "login" | "create";

/** The two ways in, shown to everyone who is signed out. */
export function AuthTabs({ initial, login, create }: { initial: AuthTab; login: ReactNode; create: ReactNode }) {
  const [tab, setTab] = useState<AuthTab>(initial);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <div role="tablist" aria-label="Account" className="grid w-full grid-cols-2 gap-2">
        {(["login", "create"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "btn-gold" : "btn-ghost"} onClick={() => setTab(id)}>
            {id === "login" ? "Log in" : "Create account"}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="flex w-full flex-col items-center gap-3">
        {tab === "login" ? login : create}
      </div>
    </div>
  );
}
