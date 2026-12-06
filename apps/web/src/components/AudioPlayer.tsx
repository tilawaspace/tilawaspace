import { useEffect, useRef, useState } from "react";
import { Pause, Play, WarningCircle } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

/**
 * Consistent audio player for recitations, voice notes and feedback.
 *  - Works out the real length of recordings saved without one (WebM from browsers report
 *    "Infinity" until the end is reached), so the time and seek bar are always correct.
 *  - Seek bar always runs left→right (media convention), even in Arabic.
 *  - Only one player plays at a time; missing or unsupported files show a clear message.
 */
const PLAY_EVENT = "tilawa:audio-play";
const SPEEDS = [1, 1.25, 1.5, 0.75] as const;

export const fmtTime = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const t = Math.floor(s);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

export function AudioPlayer({ src, preload = "metadata", className = "" }: { src?: string | null; preload?: "none" | "metadata" | "auto"; className?: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLAudioElement>(null);
  const id = useRef(Math.random().toString(36).slice(2));
  const probing = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState<number | null>(null);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [dragging, setDragging] = useState<number | null>(null);
  const dragValue = useRef<number | null>(null);
  const pointerDown = useRef(false);

  // Reset when the source changes.
  useEffect(() => {
    setPlaying(false); setCurrent(0); setDuration(null); setFailed(false); setBuffering(false);
    probing.current = false;
  }, [src]);

  // Pause when another player starts.
  useEffect(() => {
    const onOther = (e: Event) => { if ((e as CustomEvent<string>).detail !== id.current) ref.current?.pause(); };
    window.addEventListener(PLAY_EVENT, onOther);
    return () => window.removeEventListener(PLAY_EVENT, onOther);
  }, []);

  const resolveDuration = () => {
    const a = ref.current;
    if (!a) return;
    if (Number.isFinite(a.duration) && a.duration > 0) {
      setDuration(a.duration);
      return;
    }
    // Recording without a duration: jump far ahead so the browser scans to the end and learns the length.
    if (!probing.current && a.readyState >= 1) {
      probing.current = true;
      const done = () => {
        if (!Number.isFinite(a.duration)) return;
        a.removeEventListener("durationchange", done);
        a.removeEventListener("timeupdate", done);
        setDuration(a.duration);
        a.currentTime = 0;
        setCurrent(0);
        probing.current = false;
      };
      a.addEventListener("durationchange", done);
      a.addEventListener("timeupdate", done);
      try { a.currentTime = Number.MAX_SAFE_INTEGER; } catch { probing.current = false; }
    }
  };

  const toggle = async () => {
    const a = ref.current;
    if (!a || failed) return;
    if (a.paused) {
      if (a.ended || (duration && a.currentTime >= duration - 0.05)) a.currentTime = 0;
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id.current }));
      // Spinner until sound actually comes out (the file may still be on its way).
      if (a.readyState < 3) setBuffering(true);
      try { await a.play(); } catch { setBuffering(false); /* blocked or failed: the error handler shows it */ }
    } else a.pause();
  };

  // A failed load (no connection for a moment) can be tried again.
  const retry = () => {
    const a = ref.current;
    setFailed(false); setBuffering(false); setDuration(null); setCurrent(0); probing.current = false;
    if (a) { a.load(); }
  };

  const seekTo = (v: number) => {
    const a = ref.current;
    if (!a || !duration) return;
    a.currentTime = Math.min(Math.max(0, v), duration);
    setCurrent(a.currentTime);
    // The new position may not be downloaded yet: show the spinner until it can play there.
    if (a.readyState < 3) setBuffering(true);
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (ref.current) ref.current.playbackRate = next;
  };

  const shown = dragging ?? current;
  const pct = duration ? Math.min(100, (shown / duration) * 100) : 0;

  if (failed || !src)
    return (
      <div className={`aplayer aplayer-error ${className}`} role="status">
        <WarningCircle size={20} weight="fill" />
        <span>{t("audio.unavailable")}</span>
        {src && <button type="button" className="aplayer-retry" onClick={retry}>{t("upload.retry")}</button>}
      </div>
    );

  return (
    <div className={`aplayer ${playing ? "is-playing" : ""} ${className}`} dir="ltr">
      <audio
        ref={ref}
        src={src}
        preload={preload}
        onLoadedMetadata={resolveDuration}
        onDurationChange={() => { if (!probing.current) resolveDuration(); }}
        onTimeUpdate={(e) => { if (!probing.current) setCurrent(e.currentTarget.currentTime); }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={(e) => { setPlaying(false); setCurrent(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : current); }}
        onWaiting={() => setBuffering(true)}
        onSeeking={(e) => { if (e.currentTarget.readyState < 3) setBuffering(true); }}
        onSeeked={(e) => { if (e.currentTarget.readyState >= 3) setBuffering(false); }}
        onPlaying={() => setBuffering(false)}
        onCanPlay={() => setBuffering(false)}
        onError={() => { setFailed(true); setPlaying(false); setBuffering(false); }}
      />
      <button type="button" className="aplayer-btn" onClick={toggle} aria-label={playing ? t("audio.pause") : t("audio.play")}>
        {buffering && !probing.current ? <span className="spinner-dot" /> : playing ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
      </button>
      <span className="aplayer-time">{fmtTime(shown)}</span>
      <input
        type="range"
        className="aplayer-seek"
        min={0}
        max={duration ?? 1}
        step={0.01}
        value={duration ? shown : 0}
        disabled={!duration}
        style={{ ["--pct" as string]: `${pct}%` }}
        aria-label={t("audio.seek")}
        aria-valuetext={`${fmtTime(shown)} / ${fmtTime(duration ?? 0)}`}
        onPointerDown={() => {
          // Commit the seek when the pointer is released anywhere (dragging can leave the bar).
          pointerDown.current = true;
          const up = () => {
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
            pointerDown.current = false;
            if (dragValue.current !== null) seekTo(dragValue.current);
            dragValue.current = null;
            setDragging(null);
          };
          window.addEventListener("pointerup", up);
          window.addEventListener("pointercancel", up);
        }}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (pointerDown.current) { dragValue.current = v; setDragging(v); }
          else seekTo(v); // keyboard or assistive technology: seek right away
        }}
      />
      <span className="aplayer-time muted">{duration ? fmtTime(duration) : buffering ? "…" : "--:--"}</span>
      <button type="button" className="aplayer-speed" onClick={cycleSpeed} aria-label={t("audio.speed")} title={t("audio.speed")}>{speed}×</button>
    </div>
  );
}
