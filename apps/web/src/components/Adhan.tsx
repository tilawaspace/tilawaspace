/**
 * Automatic adhan: while the site is open, the adhan plays when a prayer time arrives (for the
 * member's saved city or location). Browsers only allow sound after the visitor has interacted
 * with the page once, so the player is "unlocked" on the first tap/click/key press; if it is
 * still locked at prayer time, the home banner offers a play button instead.
 * The recording is set by the admin (Settings › Adhan); without one a soft chime plays.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { Bell, Pause, Play, SpeakerSimpleSlash, X } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { isAndroidApp } from "../lib/nativeApp";
import { useSiteSettings } from "../lib/site";
import { nextPrayer, prayerParams, savedCity, savedCoords, savedMadhab, useNow, usePrayerTimes, type PrayerKey } from "../lib/prayer";

const ENABLED_KEY = "tilawa.adhan";
const VOICE_KEY = "tilawa.adhan.voice";

/** The adhan recordings (public/adhan/{id}.mp3) — the same voices as the app. */
export const ADHAN_VOICES: Array<{ id: string; ar: string; en: string }> = [
  { id: "makkah", ar: "أذان الحرم المكي", en: "Masjid al-Haram (Makkah)" },
  { id: "madinah", ar: "أذان المسجد النبوي", en: "Al-Masjid an-Nabawi (Madinah)" },
  { id: "turkish", ar: "أذان تركي", en: "Turkish adhan" },
];
const FAJR_KEY = "tilawa.adhan.fajr";
/** Fajr has its own adhan ("As-salatu khayrun min an-nawm"), on by default. */
export const fajrSpecial = () => { try { return localStorage.getItem(FAJR_KEY) !== "off"; } catch { return true; } };
const FAJR_URL = "/adhan/fajr.mp3";
export const adhanVoice = () => {
  try { const v = localStorage.getItem(VOICE_KEY); if (v && (v === "site" || ADHAN_VOICES.some((x) => x.id === v))) return v; } catch { /* ignore */ }
  return ADHAN_VOICES[0].id;
};
/** The recording for a voice ("site" = the one set by the admin, when there is one). */
export const adhanUrl = (voice: string, siteUrl?: string) => (voice === "site" && siteUrl ? siteUrl : `/adhan/${voice === "site" ? ADHAN_VOICES[0].id : voice}.mp3`);
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

// ── Shared player ────────────────────────────────────────────────────
let audio: HTMLAudioElement | null = null;
// The Android app allows sound without a first tap.
let unlocked = isAndroidApp;
let playing = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setPlaying = (v: boolean) => { playing = v; emit(); };

function player() {
  if (!audio) {
    audio = new Audio();
    audio.preload = "none";
    audio.addEventListener("ended", () => setPlaying(false));
    audio.addEventListener("pause", () => setPlaying(false));
    audio.addEventListener("play", () => setPlaying(true));
  }
  return audio;
}

if (typeof window !== "undefined") {
  const unlock = () => {
    if (unlocked) return;
    const a = player();
    a.muted = true;
    a.src = SILENT;
    a.play().then(() => { a.pause(); a.muted = false; unlocked = true; }).catch(() => {});
  };
  for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, unlock, { capture: true, passive: true });
}

function chime() {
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
    setPlaying(true);
    setTimeout(() => { setPlaying(false); void ctx.close(); }, 3000);
  } catch { /* no audio */ }
}

let current: string | null = null;
export async function playAdhan(url?: string) {
  if (!url) return chime();
  const a = player();
  a.muted = false;
  a.src = url;
  current = url;
  // A recording that can't load (missing file, offline): the soft chime instead of silence.
  a.onerror = () => { if (current === url) { setPlaying(false); chime(); } };
  try { await a.play(); } catch (e) { setPlaying(false); if ((e as Error).name !== "NotAllowedError") chime(); }
}
export const playingUrl = () => (playing ? current : null);
export const stopAdhan = () => { audio?.pause(); setPlaying(false); };
export const useAdhanPlaying = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => playing, () => false);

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
  const url = current === "fajr" && fajrSpecial() ? FAJR_URL : adhanUrl(adhanVoice(), links?.media?.adhan || undefined);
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
  const [closed, setClosed] = useState<string | null>(null);
  if (!data || !next?.current || next.currentSince > 20 * 60_000) return null;
  const id = `${data.date}.${next.current}`;
  if (closed === id) return null;
  const mins = Math.floor(next.currentSince / 60_000);
  return (
    <section className="prayer-now" aria-live="polite">
      <span className="prayer-now-ico"><Bell size={24} weight="fill" /></span>
      <div className="grow">
        <strong>{t("adhan.now", { name: tx("prayer", next.current) })}</strong>
        <span className="small">{t("adhan.since", { time: data.times[next.current].local, min: mins })} · <Link to="/utilities">{t("util.prayerTimes")}</Link></span>
      </div>
      <button type="button" className="btn btn-sm prayer-now-btn" onClick={() => (isPlaying ? stopAdhan() : void playAdhan(next.current === "fajr" && fajrSpecial() ? FAJR_URL : adhanUrl(adhanVoice(), links?.media?.adhan || undefined)))}>
        {isPlaying ? <><Pause size={16} weight="fill" /> {t("adhan.stop")}</> : <><Play size={16} weight="fill" /> {t("adhan.play")}</>}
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
  const [fajr, setFajr] = useState(fajrSpecial);
  const isPlaying = useAdhanPlaying();
  const voices = [...ADHAN_VOICES, ...(siteUrl ? [{ id: "site", ar: "أذان الموقع", en: "Site adhan" }] : [])];
  const pick = (v: string) => { setVoice(v); try { localStorage.setItem(VOICE_KEY, v); } catch { /* ignore */ } if (isPlaying) stopAdhan(); };
  return (
    <div className="adhan-settings">
      <label className="row gap-sm small adhan-toggle">
        <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); try { localStorage.setItem(ENABLED_KEY, e.target.checked ? "on" : "off"); } catch { /* ignore */ } if (!e.target.checked) stopAdhan(); }} />
        {on ? <Bell size={16} /> : <SpeakerSimpleSlash size={16} />} {t("adhan.auto")}
      </label>
      {on && (
        <div className="adhan-voices" role="radiogroup" aria-label={ar ? "صوت الأذان" : "Adhan voice"}>
          <span className="small muted">{ar ? "صوت الأذان" : "Adhan voice"}</span>
          {voices.map((v) => {
            const url = adhanUrl(v.id, siteUrl);
            const playingThis = isPlaying && playingUrl() === url;
            return (
              <div key={v.id} className={`adhan-voice ${voice === v.id ? "active" : ""}`}>
                <label className="row gap-sm grow">
                  <input type="radio" name="adhan-voice" checked={voice === v.id} onChange={() => pick(v.id)} />
                  <span>{ar ? v.ar : v.en}</span>
                </label>
                <button type="button" className="btn-icon" onClick={() => (playingThis ? stopAdhan() : void playAdhan(url))} aria-label={playingThis ? t("adhan.stop") : (ar ? "استماع" : "Listen")}>
                  {playingThis ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
                </button>
              </div>
            );
          })}
          <div className={`adhan-voice ${fajr ? "active" : ""}`}>
            <label className="row gap-sm grow">
              <input type="checkbox" checked={fajr} onChange={(e) => { setFajr(e.target.checked); try { localStorage.setItem(FAJR_KEY, e.target.checked ? "on" : "off"); } catch { /* ignore */ } }} />
              <span>{ar ? "أذان الفجر الخاص («الصلاة خير من النوم»)" : "Special Fajr adhan (\u201cAs-salatu khayrun min an-nawm\u201d)"}</span>
            </label>
            <button type="button" className="btn-icon" onClick={() => (isPlaying && playingUrl() === FAJR_URL ? stopAdhan() : void playAdhan(FAJR_URL))} aria-label={ar ? "استماع" : "Listen"}>
              {isPlaying && playingUrl() === FAJR_URL ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
