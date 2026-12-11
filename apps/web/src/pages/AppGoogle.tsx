import { useState } from "react";
import { api } from "../lib/api";
import { googleIdToken, isPopupCancel } from "../lib/firebase";
import { useI18n } from "../lib/i18n";

/**
 * Google sign-in for the Android app, done on the website (opened by the app when the
 * phone's own Google sheet can't sign in). The token is left on the server under the
 * app's challenge; the app claims it with its secret verifier. Nothing secret is in links.
 */
export function AppGooglePage() {
  const { lang: uiLang } = useI18n();
  const lang = new URLSearchParams(location.search).get("lang") ?? uiLang; // the app's language
  const L = (ar: string, en: string) => (lang === "en" ? en : ar);
  const challenge = new URLSearchParams(location.search).get("c") ?? "";
  const valid = /^[A-Za-z0-9_-]{43}$/.test(challenge);
  // Why the phone's own Google sheet failed + the installed build's signing key (not secret).
  const diag = (new URLSearchParams(location.search).get("d") ?? "").replace(/[^A-Za-z0-9:·?_-]/g, "").slice(0, 120);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const back = () => { location.href = "intent://google-done#Intent;scheme=tilawaspace;package=com.tilawaspace.app;end"; };

  const go = async () => {
    setState("busy");
    try {
      const idToken = await googleIdToken();
      await api("/auth/google/handoff", { body: { challenge, idToken } });
      setState("done"); // the app closes this sheet by itself within a moment
    } catch (e) {
      setState(isPopupCancel(e) ? "idle" : "error");
    }
  };

  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div className="card stack" style={{ maxWidth: 380, width: "100%", textAlign: "center", padding: 28 }}>
        <img src="/brand/tilawaspace-logo.svg" alt="" width={72} height={72} style={{ margin: "0 auto", borderRadius: 18 }} />
        <h2 style={{ margin: 0 }}>{L("تسجيل الدخول إلى تطبيق مجتمع تلاوة", "Sign in to the TilawaSpace app")}</h2>
        {!valid ? (
          <p className="muted">{L("افتح هذه الصفحة من داخل التطبيق.", "Open this page from the app.")}</p>
        ) : state === "done" ? (
          <>
            <p style={{ color: "var(--brand)", fontWeight: 700 }}>✓ {L("تم تسجيل الدخول. ارجع إلى التطبيق.", "Signed in. Go back to the app.")}</p>
            <button className="btn btn-primary" onClick={back}>{L("العودة إلى التطبيق", "Back to the app")}</button>
          </>
        ) : (
          <>
            <p className="muted small">{L("أكمل الدخول بحساب Google هنا، وسيكمل التطبيق تلقائيًا.", "Continue with Google here and the app will finish signing you in.")}</p>
            <button className="btn btn-primary" disabled={state === "busy"} onClick={go}>
              {state === "busy" ? L("جارٍ الدخول…", "Signing in…") : L("المتابعة بحساب Google", "Continue with Google")}
            </button>
            {state === "error" && <p className="small" style={{ color: "var(--danger)" }}>{L("تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى.", "Couldn't sign in with Google. Please try again.")}</p>}
          </>
        )}
        {diag && <p className="muted" dir="ltr" style={{ fontSize: 11, margin: 0, wordBreak: "break-all" }}>{L("رمز التشخيص", "Diagnostic")}: {diag}</p>}
      </div>
    </div>
  );
}
