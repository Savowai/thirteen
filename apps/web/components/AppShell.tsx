"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "@/lib/install.ts";

/** Registers the service worker and holds on to the browser's install prompt. */
export function AppShell() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return captureInstallPrompt();
  }, []);
  return null;
}
