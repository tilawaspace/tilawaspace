/**
 * Running inside the TilawaSpace Android app (apps/android): the app exposes
 * `window.TilawaAndroid` and answers asynchronous calls through `window.__tilawaNative.resolve`.
 * The site uses it for Google sign-in, push notifications, sharing and the status bar colour.
 */
interface AndroidBridge {
  appVersion(): string;
  features(): string;
  share(title: string, text: string, url: string): void;
  openExternal(url: string): void;
  setTheme(dark: boolean, background: string): void;
  googleSignIn(cb: string): void;
  notificationPermission(): "granted" | "denied" | "default";
  requestNotifications(cb: string): void;
  pushToken(cb: string): void;
}

declare global {
  interface Window {
    TilawaAndroid?: AndroidBridge;
    __tilawaNative?: { resolve: (id: string, value: unknown, error: string | null) => void };
  }
}

export const androidApp: AndroidBridge | null = typeof window !== "undefined" && window.TilawaAndroid ? window.TilawaAndroid : null;
export const isAndroidApp = !!androidApp;

export function appFeatures(): { googleSignIn: boolean; push: boolean; share: boolean } {
  try { return JSON.parse(androidApp?.features() ?? "{}"); } catch { return { googleSignIn: false, push: false, share: false }; }
}

const pending = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
let seq = 0;
if (typeof window !== "undefined" && isAndroidApp) {
  window.__tilawaNative = {
    resolve: (id, value, error) => {
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (error) p.reject(Object.assign(new Error(error), { code: error }));
      else p.resolve(value);
    },
  };
  // Android WebView has no navigator.share: use the app's share sheet.
  if (!navigator.share) {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (d: ShareData) => androidApp!.share(d.title ?? "", d.text ?? "", d.url ?? ""),
    });
  }
}

/** Call an asynchronous app method; resolves with its answer. */
export function callApp<T>(method: "googleSignIn" | "requestNotifications" | "pushToken"): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!androidApp) return reject(new Error("unavailable"));
    const id = `n${Date.now()}${seq++}`;
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    androidApp[method](id);
  });
}

/** Keep the phone's status bar in step with the site's light/dark theme. */
export function syncAppTheme() {
  if (!androidApp) return;
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const bg = getComputedStyle(document.body).getPropertyValue("background-color");
  const hex = (() => {
    const m = bg.match(/\d+/g);
    return m && m.length >= 3 ? "#" + m.slice(0, 3).map((x) => Number(x).toString(16).padStart(2, "0")).join("") : dark ? "#18221e" : "#ffffff";
  })();
  // The top bar is the surface colour; use it so the status bar blends in.
  const surface = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || hex;
  androidApp.setTheme(dark, surface);
}
