import { callApp, isAndroidApp } from "./nativeApp";
/**
 * Firebase on the web: Google sign-in, Analytics and Cloud Messaging (web push).
 * The SDK is loaded lazily so it never slows down the first page view.
 * These values are public identifiers (not secrets); they can be overridden at build time.
 */
import type { FirebaseApp } from "firebase/app";
import type { Analytics } from "firebase/analytics";

const env = import.meta.env;
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? "AIzaSyB-w4NRXp3Q2WLxTV3VEoh1Tjdt_Sy9k_c",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? "tilawaspace-2cd4f.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? "tilawaspace-2cd4f",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? "tilawaspace-2cd4f.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "883949813451",
  appId: env.VITE_FIREBASE_APP_ID ?? "1:883949813451:web:a6693361fdaa235472e54e",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID ?? "G-0N8D0ZGWFB",
};

/** Analytics runs in production builds only (or when VITE_ANALYTICS=true), so local testing doesn't pollute reports. */
const analyticsWanted = env.PROD ? env.VITE_ANALYTICS !== "false" : env.VITE_ANALYTICS === "true";

let appPromise: Promise<FirebaseApp> | null = null;
export function firebaseApp() {
  appPromise ??= import("firebase/app").then(({ initializeApp, getApps }) => getApps()[0] ?? initializeApp(firebaseConfig));
  return appPromise;
}

// ── Google sign-in ───────────────────────────────────────────────────

/**
 * Opens the Google account chooser and returns a Firebase ID token for our API to verify.
 * The Firebase session itself is discarded: TilawaSpace keeps its own session.
 */
export async function googleIdToken(): Promise<string> {
  // In the Android app Google does not allow its sign-in page; the app signs in natively.
  if (isAndroidApp) return callApp<string>("googleSignIn");
  const app = await firebaseApp();
  const { getAuth, GoogleAuthProvider, signInWithPopup, signOut } = await import("firebase/auth");
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  const token = await cred.user.getIdToken();
  signOut(auth).catch(() => {});
  return token;
}

/** Firebase popup errors that mean "the user closed it" — not worth showing. */
export const isPopupCancel = (e: unknown) =>
  /auth\/(popup-closed-by-user|cancelled-popup-request|user-cancelled)|^cancelled$/.test(String((e as { code?: string })?.code ?? e));

export const isPopupBlocked = (e: unknown) => /auth\/popup-blocked/.test(String((e as { code?: string })?.code ?? e));

// ── Analytics ────────────────────────────────────────────────────────

/** Analytics only runs after the visitor accepts cookies (see CookieBanner). */
export const COOKIE_KEY = "tilawa.cookies";
const consented = () => { try { return localStorage.getItem(COOKIE_KEY) === "all"; } catch { return false; } };

let analyticsPromise: Promise<Analytics | null> | null = null;
function analytics() {
  if (!analyticsWanted || !consented()) return Promise.resolve(null);
  analyticsPromise ??= (async () => {
    try {
      const { isSupported, initializeAnalytics } = await import("firebase/analytics");
      if (!(await isSupported())) return null;
      // Page views are sent by the router (single-page app), not automatically.
      return initializeAnalytics(await firebaseApp(), { config: { send_page_view: false } });
    } catch {
      return null;
    }
  })();
  return analyticsPromise;
}

type Params = Record<string, string | number | boolean | undefined>;

/** Log an Analytics event (no-op when analytics is off or blocked). Never send personal data in params. */
export function track(event: string, params?: Params) {
  analytics().then(async (a) => {
    if (!a) return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(a, event, params);
  });
}

export function trackPage(path: string, title?: string) {
  track("page_view", { page_path: path, page_location: location.origin + path, page_title: title ?? document.title });
}

/** Associates events with the member's internal id and coarse properties (no names or emails). */
export function setAnalyticsUser(user: { id: string; role?: string; accountType?: string; isTeacher?: boolean; locale?: string } | null) {
  analytics().then(async (a) => {
    if (!a) return;
    const { setUserId, setUserProperties } = await import("firebase/analytics");
    setUserId(a, user?.id ?? null);
    if (user) {
      setUserProperties(a, {
        role: user.role ?? "USER",
        account_type: user.accountType ?? "PERSONAL",
        teacher: user.isTeacher ? "yes" : "no",
        site_language: user.locale ?? "ar",
      });
    }
  });
}
