/**
 * TV browsers and TV apps (LG webOS, Samsung Tizen, and any big screen used with a remote): the arrow keys move
 * the focus to the nearest control in that direction (spatial navigation), OK/Enter presses it, the remote's
 * Back key goes back, and its media keys reach the player.
 */

const TV_UA = /Web0S|webOS|Tizen|SMART-TV|SmartTV|SmartHub|GoogleTV|Android TV|AFT[A-Z]|BRAVIA|NetCast|HbbTV|VIDAA|CrKey/i;
const KEY = "tilawa.tvMode";

/** A real TV: a TV browser, or the LG / Samsung package (which shows the site in its frame). */
export function isTvDevice(): boolean {
  if (typeof window === "undefined") return false;
  let framed = false;
  try { framed = window.parent !== window; } catch { framed = true; }
  return TV_UA.test(navigator.userAgent) || framed;
}

export function isTv(): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.pathname.startsWith("/tv-app")) return true;
  if (isTvDevice()) return true;
  // Only a real TV is remembered as one. A computer that opened the TV version once keeps no trace of it
  // (older versions remembered every device — that flag is cleared here).
  try { if (localStorage.getItem(KEY) === "1") localStorage.removeItem(KEY); } catch { /* ignore */ }
  return false;
}

export function rememberTv() {
  if (!isTvDevice()) return;
  try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
}

/** Remote keys by platform. */
const BACK = new Set([461 /* webOS */, 10009 /* Tizen */, 8 /* Backspace */, 27 /* Escape */]);
const PLAY_PAUSE = new Set([10252 /* Tizen MediaPlayPause */, 179 /* MediaPlayPause */, 463 /* webOS */]);
const PLAY = new Set([415]);
const PAUSE = new Set([19]);
const STOP = new Set([413]);

/** The player on screen listens for this ("toggle" | "play" | "pause" | "stop"). */
export const TV_MEDIA_EVENT = "tilawa:tv-media";

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const s = getComputedStyle(el);
  return s.visibility !== "hidden" && s.display !== "none" && !el.closest("[aria-hidden='true'], [inert]");
}

/** The nearest control in a direction from the focused one (by centres, preferring ones in line). */
function next(from: HTMLElement | null, dir: "up" | "down" | "left" | "right"): HTMLElement | null {
  // Inside an open dialog, stay in it.
  const scope: ParentNode = document.querySelector("[role='dialog'][aria-modal='true'], .modal-backdrop") ?? document;
  const all = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((e) => e !== from && visible(e));
  if (!from || !visible(from)) return all[0] ?? null;
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const e of all) {
    const b = e.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    let main: number, cross: number;
    switch (dir) {
      case "right": if (b.left < a.right - 4 && dx <= 4) continue; main = dx; cross = Math.abs(dy); break;
      case "left": if (b.right > a.left + 4 && dx >= -4) continue; main = -dx; cross = Math.abs(dy); break;
      case "down": if (b.top < a.bottom - 4 && dy <= 4) continue; main = dy; cross = Math.abs(dx); break;
      default: if (b.bottom > a.top + 4 && dy >= -4) continue; main = -dy; cross = Math.abs(dx);
    }
    if (main <= 0) continue;
    // Overlapping in the other axis (same row / column) wins over a nearer one off to the side.
    const overlap = dir === "left" || dir === "right" ? !(b.bottom < a.top || b.top > a.bottom) : !(b.right < a.left || b.left > a.right);
    const score = main + cross * (overlap ? 0.3 : 2.5) + (overlap ? 0 : 400);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

let installed = false;

/** The TV look (focus rings) on a real TV or inside /tv-app only; a computer that leaves the TV version gets the website back. */
export function syncTvMode() {
  if (typeof document === "undefined") return;
  const on = installed && (isTvDevice() || window.location.pathname.startsWith("/tv-app"));
  document.documentElement.classList.toggle("tv-mode", on);
}

/** Starts remote navigation for the whole page (once). */
export function installTvNavigation(onBack: () => void) {
  if (installed || typeof window === "undefined") return;
  installed = true;
  rememberTv();
  document.documentElement.classList.add("tv-mode");
  // The pointer is hidden only on a real TV (a computer trying the TV version keeps its mouse).
  if (isTvDevice()) document.documentElement.classList.add("tv-device");
  // Inside the Samsung package's frame: tell the package the app is up (else it opens the site directly).
  if (window.parent !== window) { try { window.parent.postMessage({ type: "tilawa-ready" }, "*"); } catch { /* ignore */ } }
  // Samsung: the media keys reach the page only once asked for.
  try {
    const t = (window as unknown as { tizen?: { tvinputdevice?: { registerKeyBatch?: (k: string[]) => void } } }).tizen;
    t?.tvinputdevice?.registerKeyBatch?.(["MediaPlayPause", "MediaPlay", "MediaPause", "MediaStop"]);
  } catch { /* not Tizen */ }

  window.addEventListener("keydown", (e) => {
    // On a computer the remote keys only apply inside the TV version; the rest of the website behaves normally.
    if (!isTvDevice() && !window.location.pathname.startsWith("/tv-app")) return;
    const el = document.activeElement as HTMLElement | null;
    const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && (el as HTMLInputElement).type !== "checkbox";
    const k = e.keyCode;
    const media = PLAY_PAUSE.has(k) || e.key === "MediaPlayPause" ? "toggle" : PLAY.has(k) || e.key === "MediaPlay" ? "play" : PAUSE.has(k) || e.key === "MediaPause" ? "pause" : STOP.has(k) || e.key === "MediaStop" ? "stop" : null;
    if (media) { e.preventDefault(); window.dispatchEvent(new CustomEvent(TV_MEDIA_EVENT, { detail: media })); return; }
    if (BACK.has(k) && !(typing && (k === 8))) {
      e.preventDefault();
      // A dialog closes first.
      const close = document.querySelector<HTMLElement>("[role='dialog'] [aria-label='Close'], [role='dialog'] .modal-close, .modal [aria-label='إغلاق']");
      if (close) { close.click(); return; }
      onBack();
      return;
    }
    const dir = e.key === "ArrowUp" ? "up" : e.key === "ArrowDown" ? "down" : e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : null;
    if (!dir) return;
    // In a text field, left/right move the caret.
    if (typing && (dir === "left" || dir === "right")) return;
    const to = next(el && el !== document.body ? el : null, dir);
    if (to) {
      e.preventDefault();
      to.focus({ preventScroll: true });
      to.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
  });
  // Something is always focused (a remote has no pointer to start with).
  window.addEventListener("focusout", () => setTimeout(() => {
    if (!isTvDevice() && !window.location.pathname.startsWith("/tv-app")) return;
    if (!document.activeElement || document.activeElement === document.body) next(null, "down")?.focus({ preventScroll: true });
  }, 50));
}

/** Leaves the TV app (the remote's Back on its first screen). */
export function exitTvApp() {
  // Inside the Samsung package (the site in a frame): the package itself closes the app.
  if (window.parent !== window) {
    try { window.parent.postMessage({ type: "tilawa-exit" }, "*"); return; } catch { /* fall through */ }
  }
  try {
    const w = window as unknown as { tizen?: { application?: { getCurrentApplication?: () => { exit: () => void } } }; webOS?: { platformBack?: () => void } };
    if (w.tizen?.application?.getCurrentApplication) { w.tizen.application.getCurrentApplication().exit(); return; }
    if (w.webOS?.platformBack) { w.webOS.platformBack(); return; }
  } catch { /* ignore */ }
  // A computer or phone trying the TV version: back to the website.
  if (!isTvDevice()) { window.location.assign("/"); return; }
  window.close();
}

/** Remote navigation for every page while on a TV; Back on the first screen leaves the app. */
export function startTv() {
  installTvNavigation(() => {
    const p = window.location.pathname;
    if (p === "/tv-app" || p === "/tv-app/" || window.history.length <= 1) exitTvApp();
    else window.history.back();
  });
}
