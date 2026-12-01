import { api } from "./api";
import { firebaseApp, track } from "./firebase";

/**
 * Web push for this browser. The device token is registered with our API, which sends
 * pushes through Firebase Cloud Messaging; /sw.js displays them.
 */
const TOKEN_KEY = "tilawa.pushToken";
const DISMISS_KEY = "tilawa.pushPromptDismissed";

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export type PushState = "unsupported" | "unavailable" | "denied" | "off" | "on";

interface PushConfig { web: { enabled: boolean; vapidKey: string | null } }
let configPromise: Promise<PushConfig> | null = null;
const pushConfig = () => (configPromise ??= api<PushConfig>("/push/config").catch(() => ({ web: { enabled: false, vapidKey: null } })));

export const browserSupportsPush = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext;

export async function pushState(): Promise<PushState> {
  if (!browserSupportsPush()) return "unsupported";
  const cfg = await pushConfig();
  if (!cfg.web.enabled || !cfg.web.vapidKey) return "unavailable";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && store.get(TOKEN_KEY) ? "on" : "off";
}

async function registration() {
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

async function fcmToken(vapidKey: string) {
  const [{ getMessaging, getToken, isSupported }, app] = await Promise.all([import("firebase/messaging"), firebaseApp()]);
  if (!(await isSupported())) throw new Error("unsupported");
  return getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: await registration() });
}

async function register(token: string, locale: string) {
  await api("/push/devices", { body: { token, platform: "WEB", locale } });
  store.set(TOKEN_KEY, token);
}

/** Ask permission (must be called from a click) and register this browser. */
export async function enablePush(locale: string): Promise<PushState> {
  if (!browserSupportsPush()) return "unsupported";
  const cfg = await pushConfig();
  if (!cfg.web.enabled || !cfg.web.vapidKey) return "unavailable";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  await register(await fcmToken(cfg.web.vapidKey), locale);
  track("push_enabled", { platform: "web" });
  return "on";
}

/** Stop pushes to this browser (keeps permission; removes the token everywhere). */
export async function disablePush() {
  const token = store.get(TOKEN_KEY);
  store.set(TOKEN_KEY, null);
  if (token) await api("/push/devices", { method: "DELETE", body: { token } }).catch(() => {});
  try {
    const [{ getMessaging, deleteToken }, app] = await Promise.all([import("firebase/messaging"), firebaseApp()]);
    await deleteToken(getMessaging(app));
  } catch { /* ignore */ }
  track("push_disabled", { platform: "web" });
}

/**
 * After sign-in / on each visit: if this browser already allowed notifications,
 * (re)attach its current token to the signed-in member. Tokens rotate, so this keeps them fresh.
 */
export async function syncPush(locale: string) {
  try {
    if (!browserSupportsPush() || Notification.permission !== "granted") return;
    if (!store.get(TOKEN_KEY)) return; // the member turned push off on this browser
    const cfg = await pushConfig();
    if (!cfg.web.enabled || !cfg.web.vapidKey) return;
    await register(await fcmToken(cfg.web.vapidKey), locale);
  } catch { /* ignore */ }
}

/** Before signing out: this browser should stop receiving the member's notifications. */
export async function detachPushOnLogout() {
  const token = store.get(TOKEN_KEY);
  if (token) await api("/push/devices", { method: "DELETE", body: { token } }).catch(() => {});
  // Keep the permission and remember to re-attach on the next sign-in.
  if (token) store.set(TOKEN_KEY, token);
}

export const promptDismissed = () => {
  const v = store.get(DISMISS_KEY);
  return !!v && Date.now() - Number(v) < 14 * 86_400_000;
};
export const dismissPrompt = () => store.set(DISMISS_KEY, String(Date.now()));
