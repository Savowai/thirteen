"use client";

import { useInstall } from "@/lib/install.ts";

export function InstallHint() {
  const state = useInstall();
  if (state.kind === "hidden") return null;
  return (
    <div className="panel w-full max-w-sm p-4 text-center text-sm" data-testid="install">
      {state.kind === "prompt" ? (
        <button className="btn-ghost w-full" onClick={state.install}>
          Install Thirteen
        </button>
      ) : (
        <p>
          <strong className="text-gold-light">Play it like an app:</strong> in Safari tap Share, then Add to Home Screen. Log in once more when you open it from there.
        </p>
      )}
    </div>
  );
}
