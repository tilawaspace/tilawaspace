/**
 * Automatic adhan: while the site is open, the adhan plays when a prayer time arrives (for the
 * member's saved city or location). Browsers only allow sound after the visitor has interacted
 * with the page once, so the player is "unlocked" on the first tap/click/key press; if it is
 * still locked at prayer time, the home banner offers a play button instead.
 * The recording is set by the admin (Settings › Adhan); without one a soft chime plays.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { Mosque, Pause, Play, SpeakerSimpleSlash, X } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { isAndroidApp } from "../lib/nativeApp";
import { useSiteSettings } from "../lib/site";
import { nextPrayer, prayerParams, savedCity, savedCoords, savedMadhab, useNow, usePrayerTimes, type PrayerKey } from "../lib/prayer";

const ENABLED_KEY = "tilawa.adhan";
const VOICE_KEY = "tilawa.adhan.voice";

/**
 * The adhan recordings (public/adhan/{id}.mp3) — the same voices as the app. Each voice has its Fajr
 * adhan by the same muezzin ({id}-fajr.mp3, with "As-salatu khayrun min an-nawm").
 */
export const ADHAN_VOICES: Array<{ id: string; ar: string; en: string }> = [
  { id: "alafasy", ar: "مشاري راشد العفاسي", en: "Mishary Rashid Alafasy" },
  { id: "abdulbasit", ar: "عبد الباسط عبد الصمد", en: "Abdul Basit Abdus Samad" },
  { id: "nabawi", ar: "أذان المسجد النبوي", en: "Al-Masjid an-Nabawi (Madinah)" },
  { id: "toubar", ar: "نصر الدين طوبار", en: "Nasreddine Toubar" },
  { id: "raheq", ar: "إبراهيم جبر أبو رحيق", en: "Ibrahim Jabr Abu Raheeq" },
  { id: "trablsi", ar: "أحمد الطرابلسي", en: "Ahmad Al-Trabulsi" },
  { id: "mejlad", ar: "أحمد نواف المجلد", en: "Ahmad Nawaf Al-Mejlad" },
  { id: "kuwait", ar: "أذان الكويت", en: "Kuwait adhan" },
];
/** Voices of earlier versions → the voice that replaces them. */
const RENAMED: Record<string, string> = { mishary: "alafasy", egypt: "abdulbasit", madinah: "nabawi" };
/** Fajr plays the Fajr adhan of the same voice (the site's own adhan uses the first voice's). */
export const fajrUrl = (voice: string) => `/adhan/${ADHAN_VOICES.find((v) => v.id === voice)?.id ?? ADHAN_VOICES[0].id}-fajr.mp3`;
export const adhanVoice = () => {
  try {
    const saved = localStorage.getItem(VOICE_KEY);
    const v = saved ? RENAMED[saved] ?? saved : null;
    if (v && (v === "site" || ADHAN_VOICES.some((x) => x.id === v))) return v;
  } catch { /* ignore */ }
  return ADHAN_VOICES[0].id;
};
/** The recording for a voice ("site" = the one set by the admin, when there is one). */
export const adhanUrl = (voice: string, siteUrl?: string) => (voice === "site" && siteUrl ? siteUrl : `/adhan/${voice === "site" ? ADHAN_VOICES[0].id : voice}.mp3`);
const SILENT = "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"; // 10 ms of real silence (an empty WAV fails to load on some browsers)

// ── Shared player ────────────────────────────────────────────────────
let audio: HTMLAudioElement | null = null;
// The Android app allows sound without a first tap.
let unlocked = isAndroidApp;
// Play state is read from the player itself on every media event, so the play/stop icons always
// match what is actually heard (switching voices fires pause/play events in no fixed order).
let chimeOn = false;
// The recording was asked to play but no sound yet (still downloading / buffering).
let waiting = false;
let snap: { url: string | null; playing: boolean; loading: boolean } = { url: null, playing: false, loading: false };
const subs = new Set<() => void>();
function sync() {
  const a = audio;
  const on = !!a && !a.paused && !a.ended && !a.error && !!a.currentSrc && !a.currentSrc.startsWith("data:");
  const next = on ? { url: current, playing: true, loading: waiting } : { url: null, playing: chimeOn, loading: false };
  if (next.url !== snap.url || next.playing !== snap.playing || next.loading !== snap.loading) { snap = next; subs.forEach((f) => f()); }
}

function player() {
  if (!audio) {
    audio = new Audio();
    audio.preload = "none";
    for (const ev of ["play", "playing", "pause", "ended", "error", "emptied", "abort"]) audio.addEventListener(ev, sync);
    const a = audio;
    a.addEventListener("waiting", () => { waiting = true; sync(); });
    for (const ev of ["playing", "pause", "ended", "error", "emptied", "abort"]) a.addEventListener(ev, () => { waiting = false; sync(); });
  }
  return audio;
}

if (typeof window !== "undefined") {
  // Never touch the player once an adhan has been loaded: swapping its source mid-adhan used to stop it
  // (and, when the silent clip failed to load, set off the fallback chime on top).
  const unlock = () => {
    if (unlocked || current) return;
    const a = player();
    a.muted = true;
    a.src = SILENT;
    a.play().then(() => { if (!current) a.pause(); a.muted = false; unlocked = true; }).catch(() => { a.muted = false; });
  };
  for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, unlock, { capture: true, passive: true });
}

function chime() {
  // Never over an adhan that is really playing (a failed load can still read as "not paused").
  if (chiming || (audio && !audio.paused && !audio.error)) return;
  chiming = true;
  setTimeout(() => { chiming = false; }, 3500);
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine";
      const t = ctx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7);
    });
    chimeOn = true; sync();
    setTimeout(() => { chimeOn = false; sync(); void ctx.close(); }, 3000);
  } catch { /* no audio */ }
}

let current: string | null = null;
let chiming = false;
/** Plays one adhan at a time. Starting another replaces it; the chime is only a fallback when the
 *  recording itself can't load — never on top of an adhan that is playing. */
export async function playAdhan(url?: string) {
  if (!url) return chime();
  const a = player();
  a.muted = false;
  if (current === url && !a.paused) return; // already playing this one
  a.pause();
  a.src = url;
  a.currentTime = 0;
  current = url;
  waiting = true; // until the first sound
  const abs = new URL(url, window.location.href).href;
  // Fallback chime only when this very recording failed to load (not a silent clip, not a replaced one).
  a.onerror = () => { if (current === url && a.error && a.src === abs) chime(); };
  sync();
  try { await a.play(); unlocked = true; } catch { /* blocked autoplay or replaced by another start: no sound of our own */ }
  sync();
}
export const playingUrl = () => snap.url;
export const stopAdhan = () => { audio?.pause(); chimeOn = false; sync(); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Re-renders on every change; returns whether something is playing (adhan or chime). */
export const useAdhanPlaying = () => useSyncExternalStore(subscribe, () => snap.playing, () => false);
/** The adhan recording playing right now (null when none). */
export const useAdhanPlayingUrl = () => useSyncExternalStore(subscribe, () => snap.url, () => null);
/** True while the adhan that was started is still loading (no sound yet). */
export const useAdhanLoading = () => useSyncExternalStore(subscribe, () => snap.loading, () => false);

export const adhanEnabled = () => { try { return localStorage.getItem(ENABLED_KEY) !== "off"; } catch { return true; } };

// ── Prayer state for the saved place ─────────────────────────────────
function usePrayerNow() {
  const { lang } = useI18n();
  const params = prayerParams({ city: savedCity(), coords: savedCoords(), madhab: savedMadhab(), lang });
  const times = usePrayerTimes(params);
  const now = useNow();
  const next = times.data ? nextPrayer(times.data, now) : null;
  return { data: times.data, next, now };
}

const playedKey = (date: string, k: PrayerKey) => `tilawa.adhan.played.${date}.${k}`;

/** Mounted once in the layout: starts the adhan when a prayer time arrives while the site is open. */
export function AdhanWatcher() {
  const { data, next } = usePrayerNow();
  const { links } = useSiteSettings();
  const current = next?.current;
  const url = current === "fajr" ? fajrUrl(adhanVoice()) : adhanUrl(adhanVoice(), links?.media?.adhan || undefined);
  const since = next?.currentSince ?? Infinity;
  useEffect(() => {
    if (!data || !current || since > 3 * 60_000 || !adhanEnabled()) return;
    const key = playedKey(data.date, current);
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* ignore */ }
    if (unlocked) void playAdhan(url);
  }, [data, current, since < 3 * 60_000, url]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Home: "It's time for Dhuhr" during the first 20 minutes of each prayer. */
export function PrayerNowBanner() {
  const { t, tx } = useI18n();
  const { data, next } = usePrayerNow();
  const { links } = useSiteSettings();
  const isPlaying = useAdhanPlaying();
  const loading = useAdhanLoading();
  const [closed, setClosed] = useState<string | null>(null);
  if (!data || !next?.current || next.currentSince > 20 * 60_000) return null;
  const id = `${data.date}.${next.current}`;
  if (closed === id) return null;
  const mins = Math.floor(next.currentSince / 60_000);
  return (
    <section className="prayer-now" aria-live="polite">
      <span className="prayer-now-ico"><Mosque size={24} weight="fill" /></span>
      <div className="grow">
        <strong>{t("adhan.now", { name: tx("prayer", next.current) })}</strong>
        <span className="small">{t("adhan.since", { time: data.times[next.current].local, min: mins })} · <Link to="/utilities">{t("util.prayerTimes")}</Link></span>
      </div>
      <button type="button" className="btn btn-sm prayer-now-btn" onClick={() => (isPlaying ? stopAdhan() : void playAdhan(next.current === "fajr" ? fajrUrl(adhanVoice()) : adhanUrl(adhanVoice(), links?.media?.adhan || undefined)))}>
        {isPlaying && loading ? <><span className="spinner-dot" /> {t("adhan.stop")}</> : isPlaying ? <><Pause size={16} weight="fill" /> {t("adhan.stop")}</> : <><Play size={16} weight="fill" /> {t("adhan.play")}</>}
      </button>
      <button type="button" className="btn-icon prayer-now-close" onClick={() => { stopAdhan(); setClosed(id); }} aria-label={t("common.close")}><X size={18} /></button>
    </section>
  );
}

/** Prayer page: the automatic adhan on/off for this browser, and the voice (listen before choosing). */
export function AdhanToggle() {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const { links } = useSiteSettings();
  const siteUrl = links?.media?.adhan || undefined;
  const [on, setOn] = useState(adhanEnabled);
  const [voice, setVoice] = useState(adhanVoice);
  const nowUrl = useAdhanPlayingUrl();
  const loading = useAdhanLoading();
  const voices = [...ADHAN_VOICES, ...(siteUrl ? [{ id: "site", ar: "أذان الموقع", en: "Site adhan" }] : [])];
  const pick = (v: string) => { setVoice(v); try { localStorage.setItem(VOICE_KEY, v); } catch { /* ignore */ } };
  return (
    <div className="adhan-settings">
      <label className="row gap-sm small adhan-toggle">
        <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); try { localStorage.setItem(ENABLED_KEY, e.target.checked ? "on" : "off"); } catch { /* ignore */ } if (!e.target.checked) stopAdhan(); }} />
        {on ? <Mosque size={16} /> : <SpeakerSimpleSlash size={16} />} {t("adhan.auto")}
      </label>
      {on && (
        <div className="adhan-voices" role="radiogroup" aria-label={ar ? "صوت الأذان" : "Adhan voice"}>
          <span className="small muted">{ar ? "صوت الأذان" : "Adhan voice"}</span>
          {voices.map((v) => {
            const url = adhanUrl(v.id, siteUrl);
            const playingThis = nowUrl === url;
            return (
              <div key={v.id} className={`adhan-voice ${voice === v.id ? "active" : ""}`}>
                <label className="row gap-sm grow">
                  <input type="radio" name="adhan-voice" checked={voice === v.id} onChange={() => pick(v.id)} />
                  <span>{ar ? v.ar : v.en}</span>
                </label>
                <button type="button" className="btn-icon" onClick={() => (playingThis ? stopAdhan() : void playAdhan(url))} aria-label={playingThis ? t("adhan.stop") : (ar ? "استماع" : "Listen")}>
                  {playingThis && loading ? <span className="spinner-dot" /> : playingThis ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
                </button>
              </div>
            );
          })}
          <div className="adhan-voice adhan-fajr">
            <span className="grow">{(() => {
              const who = ADHAN_VOICES.find((v) => v.id === voice) ?? ADHAN_VOICES[0];
              return ar ? `أذان الفجر — بصوت ${who.ar} نفسه، بصيغة «الصلاة خير من النوم»` : `Fajr adhan — in the same voice (${who.en}), with \u201cAs-salatu khayrun min an-nawm\u201d`;
            })()}</span>
            <button type="button" className="btn-icon" onClick={() => (nowUrl === fajrUrl(voice) ? stopAdhan() : void playAdhan(fajrUrl(voice)))} aria-label={ar ? "استماع" : "Listen"}>
              {nowUrl === fajrUrl(voice) && loading ? <span className="spinner-dot" /> : nowUrl === fajrUrl(voice) ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
