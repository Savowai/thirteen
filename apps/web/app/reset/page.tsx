"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Notice, Page } from "@/components/Page.tsx";
import { useAccount } from "@/lib/account.ts";
import { supabase } from "@/lib/supabase.ts";

/** Reached from the reset email, which signs the player in. */
export default function ResetPage() {
  const router = useRouter();
  const { account } = useAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <Page title="New password" back>
      {account === null && <Notice>Open this page from the link in your reset email.</Notice>}
      {account && (
        <form
          className="panel flex w-full max-w-sm flex-col gap-4 p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error: failed } = await supabase().auth.updateUser({ password });
            if (failed) setError(failed.message);
            else router.replace("/");
          }}
        >
          <label className="flex flex-col gap-2 text-sm">
            New password for {account.username}
            <input className="field" type="password" minLength={8} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </label>
          <button className="btn-gold">Save password</button>
        </form>
      )}
      {error && <Notice>{error}</Notice>}
    </Page>
  );
}
