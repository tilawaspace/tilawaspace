import { useEffect, useRef } from "react";

/**
 * Back closes the open dialog first (the browser's Back button, a phone's Back gesture, a TV remote's Back),
 * instead of leaving the page underneath — as in a native app.
 *
 * While a dialog is open it owns one history entry (same URL, marked in history.state). Back removes that
 * entry and closes the dialog; closing it any other way (✕, a choice, the backdrop) removes the entry too, so
 * the history stays as it was. Dialogs opened over dialogs close one by one, the top one first.
 */
const stack: Array<{ id: string; close: () => void }> = [];
let listening = false;
/** Our own history.back() calls (a dialog closed by ✕): their popstate must not close other dialogs. */
let skip = 0;

function onPop() {
  if (skip > 0) { skip--; return; }
  // Every dialog whose entry is no longer the current one closes, top first.
  const current = (window.history.state as { __dlg?: string } | null)?.__dlg;
  while (stack.length && stack[stack.length - 1].id !== current) {
    const top = stack.pop()!;
    top.close();
    if (stack.some((d) => d.id === current)) continue;
    break;
  }
}

export function useBackClose(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    if (!listening) { window.addEventListener("popstate", onPop); listening = true; }
    const id = Math.random().toString(36).slice(2);
    const entry = { id, close: () => close.current() };
    // Added a moment later: a dialog that opens and closes in the same instant (React's development double
    // effects, a re-render) never touches the history.
    let pushed = false;
    const timer = window.setTimeout(() => {
      pushed = true;
      stack.push(entry);
      window.history.pushState({ ...(window.history.state ?? {}), __dlg: id }, "");
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (!pushed) return;
      const i = stack.indexOf(entry);
      if (i < 0) return; // closed by Back: its entry is already gone
      stack.splice(i, 1);
      // Closed another way: take its entry back off (unless the page has moved on to somewhere else).
      if ((window.history.state as { __dlg?: string } | null)?.__dlg === id) { skip++; window.history.back(); }
    };
  }, [open]);
}
