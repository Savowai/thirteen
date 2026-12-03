"use client";

import type { SeatView } from "@thirteen/shared";
import { useState } from "react";
import { DEV_AUTH } from "@/lib/config.ts";
import { supabase } from "@/lib/supabase.ts";
import { Modal } from "./Modal.tsx";

interface Props {
  seat: SeatView;
  code: string;
  blocked: boolean;
  onBlock: (on: boolean) => Promise<void>;
  onClose: () => void;
}

export function PlayerDialog({ seat, code, blocked, onBlock, onClose }: Props) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  return (
    <Modal title={seat.username} onClose={onClose}>
      <button className="btn-ghost" onClick={() => void onBlock(!blocked)}>
        {blocked ? "Unblock" : "Block and hide their chat"}
      </button>
      {!DEV_AUTH && (
        <form
          className="flex flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase()
              .from("reports")
              .insert({ reported: seat.userId, reason: reason.trim(), table_code: code });
            setMessage(error ? "Could not send the report." : "Report sent to the host.");
            if (!error) setReason("");
          }}
        >
          <textarea className="field min-h-20 py-2" required maxLength={500} placeholder="What happened?" aria-label="Report reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn-ghost" disabled={!reason.trim()}>
            Report player
          </button>
        </form>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
    </Modal>
  );
}
