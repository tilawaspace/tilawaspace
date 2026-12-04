import { useEffect, useRef, useState } from "react";
import { DownloadSimple, ShieldCheck } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";

declare global {
  interface Window {
    grecaptcha?: { render: (el: HTMLElement, opts: Record<string, unknown>) => number; reset: (id?: number) => void; execute: (id?: number) => void };
    __recaptchaReady?: () => void;
  }
}

/** Loads Google reCAPTCHA v2 once (explicit rendering, in the page language). */
function loadRecaptcha(lang: string): Promise<void> {
  if (window.grecaptcha?.render) return Promise.resolve();
  return new Promise((resolve, reject) => {
    window.__recaptchaReady = () => resolve();
    if (document.getElementById("recaptcha-js")) return;
    const s = document.createElement("script");
    s.id = "recaptcha-js";
    s.src = `https://www.google.com/recaptcha/api.js?onload=__recaptchaReady&render=explicit&hl=${lang}`;
    s.async = true;
    s.onerror = () => reject(new Error("recaptcha"));
    document.head.appendChild(s);
  });
}

const WAIT = 10;

/**
 * Protected APK download: a 10-second countdown, then Google reCAPTCHA, then a one-time link
 * from the server (valid 5 minutes). There is no public direct link to the file.
 */
export function SecureApkDownload({ sizeMb }: { sizeMb: string | null }) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [ticket, setTicket] = useState<string | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [left, setLeft] = useState(WAIT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<{ url: string; until: number } | null>(null);
  const [startFailed, setStartFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<number | null>(null);

  // Start: get a ticket from the server, then count down.
  useEffect(() => {
    let alive = true;
    setStartFailed(false); setError(null);
    api<{ ticket: string; waitSeconds: number; siteKey: string | null }>("/downloads/apk/start", { method: "POST", body: {} })
      .then((r) => { if (alive) { setTicket(r.ticket); setSiteKey(r.siteKey); setLeft(r.waitSeconds || WAIT); } })
      .catch(() => { if (alive) { setStartFailed(true); setError(ar ? "تعذّر الاتصال بالخادم لبدء التحميل." : "Couldn't reach the server to start the download."); } });
    return () => { alive = false; };
  }, [ar, attempt]);
  useEffect(() => {
    if (!ticket || left <= 0) return;
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [ticket, left]);

  // Invisible reCAPTCHA (when configured on the server): prepared during the countdown, run on the button tap.
  // Most visitors never see a challenge; only suspicious traffic gets one.
  useEffect(() => {
    if (!ticket || !siteKey || !box.current || widget.current != null) return;
    loadRecaptcha(lang).then(() => {
      if (!box.current || widget.current != null || !window.grecaptcha) return;
      widget.current = window.grecaptcha.render(box.current, {
        sitekey: siteKey,
        size: "invisible",
        badge: "inline",
        callback: (tok: string) => void fetchLink(tok),
        "error-callback": () => { setBusy(false); setError(ar ? "تعذّر التحقق. حاول مرة أخرى." : "Verification failed. Try again."); },
      });
    }).catch(() => setError(ar ? "تعذّر تحميل التحقق. تحقّق من الاتصال." : "Couldn't load the verification. Check your connection."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket, siteKey, lang, ar]);

  const go = (url: string) => {
    setDone(true);
    window.location.href = url;
    // The browser shows its own download progress; the button is ready again after a moment.
    window.setTimeout(() => setDone(false), 4000);
  };

  // A fresh signed link from the server (after the invisible check, when it is on).
  const ticketRef = useRef<string | null>(null);
  ticketRef.current = ticket;
  const fetchLink = async (captcha?: string) => {
    setBusy(true); setError(null);
    try {
      const r = await api<{ url: string; expiresIn?: number }>("/downloads/apk/token", { method: "POST", body: { ticket: ticketRef.current, captcha } });
      setFile({ url: r.url, until: Date.now() + Math.max(30, (r.expiresIn ?? 300) - 20) * 1000 });
      go(r.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (widget.current != null) window.grecaptcha?.reset(widget.current);
    }
  };

  const download = () => {
    if (!ticket) return;
    // The signed link stays valid for a few minutes: reuse it for "download again" instead of a new check.
    if (file && file.until > Date.now()) return go(file.url);
    if (siteKey) {
      if (widget.current == null || !window.grecaptcha?.execute) return setError(ar ? "جارٍ تجهيز التحقق، انتظر لحظة." : "Preparing the verification, one moment.");
      setBusy(true); setError(null);
      // If the visitor closes a challenge without answering, the button becomes usable again.
      window.setTimeout(() => setBusy(false), 20000);
      window.grecaptcha.execute(widget.current);
    } else void fetchLink();
  };

  const ready = left <= 0;
  const pct = ((WAIT - Math.max(left, 0)) / WAIT) * 100;
  return (
    <div className="apk-secure">
      {startFailed ? null : left > 0 ? (
        <div className="apk-countdown" role="timer" aria-live="polite">
          <div className="apk-ring" style={{ ["--p" as string]: `${pct}%` }}>
            <span dir="ltr">{left}</span>
          </div>
          <p className="muted small">{ar ? `سيبدأ تجهيز رابط التحميل خلال ${left} ثوانٍ…` : `Preparing your download link in ${left} seconds…`}</p>
        </div>
      ) : (
        <>
          <button className="btn btn-primary apk-btn" disabled={!ready || busy || done} onClick={download}>
            <DownloadSimple size={20} weight="bold" /> {done ? (ar ? "بدأ التحميل ✓" : "Download started ✓") : file ? (ar ? "تحميل مرة أخرى" : "Download again") : t("apk.download")}{sizeMb && !done ? ` · ${sizeMb} MB` : ""}
          </button>
        </>
      )}
      {error && <p className="small danger-text">{error}</p>}
      <div ref={box} className="apk-recaptcha" />
      {siteKey && (
        <p className="apk-recaptcha-note"><ShieldCheck size={14} /> {ar ? "محمي بواسطة reCAPTCHA من Google — " : "Protected by reCAPTCHA — Google "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer noopener">{ar ? "الخصوصية" : "Privacy"}</a> · <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer noopener">{ar ? "الشروط" : "Terms"}</a>
        </p>
      )}
      {startFailed && <button type="button" className="btn btn-ghost" onClick={() => setAttempt((n) => n + 1)}>{ar ? "حاول مرة أخرى" : "Try again"}</button>}
    </div>
  );
}
