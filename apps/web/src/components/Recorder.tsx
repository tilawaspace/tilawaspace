import { useEffect, useRef, useState } from "react";
import { Microphone, Stop, ArrowCounterClockwise, Check, Pause, Play } from "@phosphor-icons/react";
import { useI18n, type TKey } from "../lib/i18n";
import fixWebmDuration from "fix-webm-duration";
import { AudioPlayer } from "./AudioPlayer";

const MAX_SECONDS = 15 * 60;

type State = "idle" | "asking" | "recording" | "paused" | "review" | "error";

/** Pick a recording format the browser supports (Chrome/Firefox: webm/opus, Safari: mp4/aac). */
function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

function errorKey(e: unknown): TKey {
  const name = (e as DOMException)?.name;
  if (name === "NotAllowedError" || name === "SecurityError") return "rec.denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "rec.noMic";
  if (name === "NotReadableError") return "rec.busy";
  return "rec.failed";
}

/**
 * In-browser recitation recorder: asks for microphone permission, shows a live level meter
 * and timer, supports pause/resume, and lets the user listen back before using the take.
 */
export function Recorder({ onUse, onCancel }: { onUse: (blob: Blob, filename: string) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const [state, setState] = useState<State>("idle");
  const [err, setErr] = useState<TKey | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string>();
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef<number>(0);
  // Exact recorded time (pauses excluded) — written into WebM files, which browsers save without a duration.
  const activeMs = useRef(0);
  const segStart = useRef<number | null>(null);
  const markStart = () => { segStart.current = performance.now(); };
  const markStop = () => {
    if (segStart.current !== null) activeMs.current += performance.now() - segStart.current;
    segStart.current = null;
  };

  const supported = typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
  const secure = typeof window === "undefined" || window.isSecureContext;

  const cleanup = () => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
  };
  useEffect(() => () => { cleanup(); if (url) URL.revokeObjectURL(url); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (state !== "recording") return;
    const id = setInterval(() => setSeconds((s) => {
      if (s + 1 >= MAX_SECONDS) rec.current?.stop();
      return s + 1;
    }), 1000);
    return () => clearInterval(id);
  }, [state]);

  const start = async () => {
    setErr(null);
    setState("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      // Live input level meter.
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        const ac = new AC();
        ctx.current = ac;
        const an = ac.createAnalyser();
        an.fftSize = 512;
        ac.createMediaStreamSource(s).connect(an);
        const data = new Uint8Array(an.fftSize);
        const tick = () => {
          an.getByteTimeDomainData(data);
          let peak = 0;
          for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
          setLevel(Math.min(1, peak / 90));
          raf.current = requestAnimationFrame(tick);
        };
        tick();
      }
      const mime = pickMime();
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = async () => {
        markStop();
        cleanup();
        const type = (r.mimeType || mime || "audio/webm").split(";")[0];
        let b = new Blob(chunks, { type });
        if (type.includes("webm")) {
          try {
            b = await fixWebmDuration(b, Math.max(1, Math.round(activeMs.current)), { logger: false });
          } catch { /* keep the original; the player can still work out the length */ }
        }
        setBlob(b);
        setUrl(URL.createObjectURL(b));
        setState("review");
        setLevel(0);
      };
      activeMs.current = 0;
      r.start(1000);
      markStart();
      rec.current = r;
      setSeconds(0);
      setState("recording");
    } catch (e) {
      cleanup();
      setErr(errorKey(e));
      setState("error");
    }
  };

  const pause = () => { rec.current?.pause(); markStop(); setState("paused"); };
  const resume = () => { rec.current?.resume(); markStart(); setState("recording"); };
  const stop = () => rec.current?.stop();
  const redo = () => {
    if (url) URL.revokeObjectURL(url);
    setBlob(null);
    setUrl(undefined);
    setSeconds(0);
    start();
  };
  const use = () => {
    if (!blob) return;
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    onUse(blob, `recitation-${Date.now()}.${ext}`);
  };
  const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

  if (!supported || !secure)
    return (
      <div className="recorder">
        <p className="alert alert-error small">{t(!secure ? "rec.insecure" : "rec.unsupported")}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>{t("common.close")}</button>
      </div>
    );

  return (
    <div className={`recorder ${state}`}>
      {state === "idle" && (
        <div className="recorder-row">
          <button type="button" className="rec-btn" onClick={start} aria-label={t("composer.record")}><Microphone size={26} weight="fill" /></button>
          <div className="grow">
            <strong>{t("rec.ready")}</strong>
            <p className="small muted">{t("rec.permissionHint")}</p>
          </div>
          <button type="button" className="btn-link small" onClick={onCancel}>{t("common.cancel")}</button>
        </div>
      )}
      {state === "asking" && <p className="small muted">🎙 {t("rec.asking")}</p>}
      {(state === "recording" || state === "paused") && (
        <div className="recorder-row">
          <span className={`rec-dot ${state === "recording" ? "live" : ""}`} aria-hidden />
          <span className="rec-time" dir="ltr">{mmss(seconds)}</span>
          <div className="level" aria-hidden><span style={{ transform: `scaleX(${state === "paused" ? 0 : Math.max(0.04, level)})` }} /></div>
          {state === "recording" ? (
            <button type="button" className="btn-icon" onClick={pause} aria-label={t("rec.pause")} title={t("rec.pause")}><Pause size={22} weight="fill" /></button>
          ) : (
            <button type="button" className="btn-icon" onClick={resume} aria-label={t("rec.resume")} title={t("rec.resume")}><Play size={22} weight="fill" /></button>
          )}
          <button type="button" className="btn btn-danger btn-sm" onClick={stop}><Stop size={16} weight="fill" /> {t("composer.stop")}</button>
        </div>
      )}
      {(state === "recording" || state === "paused") && <p className="small muted">{t("rec.limit", { m: MAX_SECONDS / 60 })}</p>}
      {state === "review" && url && (
        <div className="stack-sm">
          <AudioPlayer src={url} preload="auto" />
          <div className="row wrap gap-sm">
            <button type="button" className="btn btn-primary btn-sm" onClick={use}><Check size={16} weight="bold" /> {t("rec.use")} ({mmss(seconds)})</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={redo}><ArrowCounterClockwise size={16} /> {t("rec.redo")}</button>
            <button type="button" className="btn-link small" onClick={onCancel}>{t("common.cancel")}</button>
          </div>
        </div>
      )}
      {state === "error" && err && (
        <div className="stack-sm">
          <p className="alert alert-error small">{t(err)}</p>
          <div className="row gap-sm">
            <button type="button" className="btn btn-ghost btn-sm" onClick={start}>{t("upload.retry")}</button>
            <button type="button" className="btn-link small" onClick={onCancel}>{t("common.cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
