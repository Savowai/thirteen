"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/Modal.tsx";
import { Notice, Page } from "@/components/Page.tsx";
import { useAccount } from "@/lib/account.ts";
import { accounts, supabase } from "@/lib/supabase.ts";

interface Invite {
  id: string;
  token: string;
  kind: "personal" | "group";
  label: string;
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  active: boolean;
}
interface Player {
  id: string;
  username: string;
  email: string;
  isAdmin: boolean;
  wins: number;
  games: number;
  inviteKind: string | null;
  inviteLabel: string | null;
}
interface Report {
  id: string;
  reason: string;
  tableCode: string | null;
  reporter: string | null;
  reported: string;
}
interface Overview {
  invites: Invite[];
  users: Player[];
  reports: Report[];
}

const linkFor = (token: string) => `${location.origin}/invite/${token}`;

function status(i: Invite): string {
  if (!i.active) return "Off";
  if (i.expires_at && new Date(i.expires_at) < new Date()) return "Expired";
  if (i.max_uses !== null && i.uses >= i.max_uses) return "Used up";
  return "Open";
}

export default function AdminPage() {
  const { account } = useAccount();
  const [data, setData] = useState<Overview | null>(null);
  const [label, setLabel] = useState("");
  const [cap, setCap] = useState("");
  const [days, setDays] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");
  const [ask, setAsk] = useState<{ title: string; body: string; run: () => Promise<void> } | null>(null);

  const load = useCallback(async () => {
    const { data: next, error } = await supabase().rpc("admin_overview");
    if (error) setMessage("Could not load the admin data.");
    else setData(next as Overview);
  }, []);
  useEffect(() => {
    if (account?.isAdmin) void load();
  }, [account, load]);

  const rpc = async (name: string, args: Record<string, unknown>) => {
    const { error } = await supabase().rpc(name, args);
    setMessage(error ? "That did not work. Try again." : "");
    await load();
  };

  const create = (kind: "personal" | "group") =>
    rpc("admin_create_invite", {
      p_kind: kind,
      p_label: label.trim(),
      p_max_uses: kind === "group" && Number(cap) > 0 ? Math.floor(Number(cap)) : null,
      p_expires_at: kind === "group" && Number(days) > 0 ? new Date(Date.now() + Number(days) * 86_400_000).toISOString() : null,
    }).then(() => setLabel(""));

  const copy = async (invite: Invite) => {
    const url = linkFor(invite.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(invite.id);
    } catch {
      setMessage(url);
    }
  };

  if (!account?.isAdmin) {
    return (
      <Page title="Admin" back>
        {account !== undefined && <Notice>This page is for the host account.</Notice>}
      </Page>
    );
  }

  return (
    <Page title="Admin" back>
      <div className="panel flex w-full max-w-md flex-col gap-3 p-4">
        <h2 className="font-title text-xl text-gold-light">New invite</h2>
        <input className="field" placeholder="Label, such as a friend's name" aria-label="Invite label" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn-gold" onClick={() => void create("personal")}>
          Personal link (one use)
        </button>
        <div className="flex gap-2">
          <input className="field" inputMode="numeric" placeholder="Max sign ups" aria-label="Group maximum sign ups" value={cap} onChange={(e) => setCap(e.target.value)} />
          <input className="field" inputMode="numeric" placeholder="Days valid" aria-label="Group days valid" value={days} onChange={(e) => setDays(e.target.value)} />
        </div>
        <button className="btn-ghost" onClick={() => void create("group")}>
          Group link (reusable)
        </button>
        <p className="text-xs opacity-75">Leave the group fields blank for no limit and no expiry.</p>
      </div>

      {message && <Notice>{message}</Notice>}

      <section className="panel w-full max-w-md p-4">
        <h2 className="mb-2 font-title text-xl text-gold-light">Invites</h2>
        {data?.invites.length === 0 && <p className="text-sm opacity-70">None yet.</p>}
        {data?.invites.map((i) => (
          <div key={i.id} className="border-t border-gold/30 py-2 text-sm">
            <p>
              <span className="font-semibold">{i.label || (i.kind === "group" ? "Group link" : "Personal link")}</span>
              <span className="opacity-75">
                {" "}
                {i.kind}, {status(i)}, {i.uses} of {i.max_uses ?? "unlimited"} used
                {i.expires_at && `, expires ${new Date(i.expires_at).toLocaleDateString()}`}
              </span>
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {status(i) === "Open" && (
                <button className="btn-ghost min-h-9" onClick={() => void copy(i)}>
                  {copied === i.id ? "Copied" : "Copy link"}
                </button>
              )}
              {i.kind === "group" && (
                <button className="btn-ghost min-h-9" onClick={() => void rpc("admin_set_invite", { p_id: i.id, p_active: !i.active })}>
                  {i.active ? "Turn off" : "Turn on"}
                </button>
              )}
              {i.uses === 0 && (
                <button className="btn-ghost min-h-9" onClick={() => void rpc("admin_revoke_invite", { p_id: i.id })}>
                  Revoke
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="panel w-full max-w-md p-4">
        <h2 className="mb-2 font-title text-xl text-gold-light">Players</h2>
        {data?.users.map((u) => (
          <div key={u.id} className="border-t border-gold/30 py-2 text-sm">
            <p className="font-semibold">
              {u.username} {u.isAdmin && <span className="text-gold-light">(host)</span>}
            </p>
            <p className="break-all opacity-75">
              {u.email}, {u.wins} wins in {u.games} games, joined with {u.inviteKind === "owner" ? "the owner invite" : u.inviteLabel || u.inviteKind || "a deleted invite"}
            </p>
            {u.id !== account.userId && (
              <div className="mt-1 flex gap-2">
                <button
                  className="btn-ghost min-h-9"
                  onClick={() =>
                    setAsk({
                      title: `Reset ${u.username}'s password?`,
                      body: "A temporary password will be shown once for you to send them.",
                      run: async () => {
                        const { password } = await accounts({ action: "adminResetPassword", userId: u.id });
                        setMessage(`Temporary password for ${u.username}: ${password}`);
                      },
                    })
                  }
                >
                  Reset password
                </button>
                <button
                  className="btn-ghost min-h-9"
                  onClick={() =>
                    setAsk({
                      title: `Remove ${u.username}?`,
                      body: "Their account and stats are deleted for good.",
                      run: async () => {
                        await accounts({ action: "adminRemove", userId: u.id });
                        await load();
                      },
                    })
                  }
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      {!!data?.reports.length && (
        <section className="panel w-full max-w-md p-4">
          <h2 className="mb-2 font-title text-xl text-gold-light">Reports</h2>
          {data.reports.map((r) => (
            <p key={r.id} className="border-t border-gold/30 py-2 text-sm break-words select-text">
              <span className="font-semibold">{r.reporter ?? "Someone"}</span> reported <span className="font-semibold">{r.reported}</span>
              {r.tableCode && ` at table ${r.tableCode}`}: {r.reason}
            </p>
          ))}
        </section>
      )}

      {ask && (
        <Modal title={ask.title} onClose={() => setAsk(null)}>
          <p className="text-sm">{ask.body}</p>
          <button
            className="btn-gold"
            onClick={() => {
              setAsk(null);
              void ask.run().catch((e: Error) => setMessage(e.message));
            }}
          >
            Confirm
          </button>
        </Modal>
      )}
    </Page>
  );
}
