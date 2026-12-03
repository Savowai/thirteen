"use client";

import { useEffect, useState } from "react";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

let saved: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const publish = (event: InstallPrompt | null) => {
  saved = event;
  listeners.forEach((l) => l());
};

export function captureInstallPrompt(): () => void {
  const onPrompt = (e: Event) => {
    e.preventDefault();
    publish(e as InstallPrompt);
  };
  const onInstalled = () => publish(null);
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export type InstallState = { kind: "hidden" } | { kind: "ios" } | { kind: "prompt"; install: () => void };

/** How this device can add the game to its home screen. */
export function useInstall(): InstallState {
  const [, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    setReady(true);
    return () => void listeners.delete(listener);
  }, []);
  if (!ready) return { kind: "hidden" };
  const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return { kind: "hidden" };
  const prompt = saved;
  if (prompt) return { kind: "prompt", install: () => void prompt.prompt().then(() => publish(null)) };
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? { kind: "ios" } : { kind: "hidden" };
}
