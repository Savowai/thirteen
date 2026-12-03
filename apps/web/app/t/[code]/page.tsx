"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SignIn } from "@/components/SignIn.tsx";
import { TableScreen } from "@/components/TableScreen.tsx";
import { loadIdentity, type Identity } from "@/lib/identity.ts";

export default function TablePage() {
  const code = String(useParams().code).toUpperCase();
  const [identity, setIdentity] = useState<Identity | null | undefined>(undefined);
  useEffect(() => setIdentity(loadIdentity()), []);
  if (identity === undefined) return null;
  if (!identity) {
    return (
      <main className="felt flex h-dvh flex-col items-center justify-center gap-5 p-5">
        <h1 className="font-title text-3xl text-gold-light">Join table {code}</h1>
        <SignIn onDone={setIdentity} />
      </main>
    );
  }
  return <TableScreen code={code} identity={identity} />;
}
