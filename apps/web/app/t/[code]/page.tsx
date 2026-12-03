"use client";

import { useParams } from "next/navigation";
import { Notice, Page } from "@/components/Page.tsx";
import { SignIn } from "@/components/SignIn.tsx";
import { TableScreen } from "@/components/TableScreen.tsx";
import { useAccount } from "@/lib/account.ts";

/** A table link: sign in if needed, then straight into the table. */
export default function TablePage() {
  const code = String(useParams().code).toUpperCase();
  const { account, offline, refresh } = useAccount();
  if (account) return <TableScreen code={code} userId={account.userId} />;
  return (
    <Page title={`Join table ${code}`}>
      {offline && <Notice>Could not reach the account service. Check your connection.</Notice>}
      {account === null && <SignIn onDone={() => void refresh()} />}
    </Page>
  );
}
