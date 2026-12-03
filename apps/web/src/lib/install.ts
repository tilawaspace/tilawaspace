/**
 * "Add TilawaSpace to the home screen". Chrome/Edge/Samsung fire `beforeinstallprompt`, which we
 * keep to show our own button; iPhone/iPad Safari has no prompt, so we show the steps instead.
 */
import { useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
}

export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export const isIOS = () =>
  typeof navigator !== "undefined" &&
  (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

/** "prompt": we can show the browser's install dialog; "ios": show steps; null: nothing to offer. */
export function useInstall(): { mode: "prompt" | "ios" | null; install: () => Promise<boolean> } {
  const ready = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => deferred, () => null);
  const mode = isStandalone() ? null : ready ? "prompt" : isIOS() ? "ios" : null;
  return {
    mode,
    install: async () => {
      if (!deferred) return false;
      const e = deferred;
      deferred = null;
      emit();
      await e.prompt();
      return (await e.userChoice).outcome === "accepted";
    },
  };
}
