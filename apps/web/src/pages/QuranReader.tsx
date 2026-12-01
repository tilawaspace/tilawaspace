import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  CaretLeft, CaretRight, Pause, Play, SkipBack, SkipForward, Repeat, TextAa, Eye, EyeSlash, SpeakerHigh, WarningCircle,
} from "@phosphor-icons/react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../lib/i18n";
import { arabicDigits, ayahAudio, LAST_READ_KEY, RECITERS, useSurahs, useSurahText } from "../lib/quran";
import { Spinner } from "../components/ui";

/**
 * In-site mushaf reader with verse-by-verse recitation.
 * Text: King Fahd Complex Madinah Mushaf (Hafs), bundled with the site and verified (scripts/quran/build.mjs).
 */
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const REPEATS = [1, 2, 3, 5, 10, 0] as const; // 0 = endless
const SPEEDS = [1, 1.25, 0.75] as const;

/** "5" or "5-9" → [from, to] */
function parseRange(v: string | null, max: number): [number, number] | null {
  const m = v?.match(/^(\d+)(?:-(\d+))?$/);
  if (!m) return null;
  const a = Math.min(Math.max(1, Number(m[1])), max);
  const b = Math.min(Math.max(a, Number(m[2] ?? m[1])), max);
  return [a, b];
}

export function QuranReaderPage() {
  const { surah: param } = useParams();
  const n = Math.min(114, Math.max(1, Number(param) || 1));
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { t, lang, fmtNum } = useI18n();
  const { data: surahs } = useSurahs();
  const text = useSurahText(n);
  const basmalaText = useSurahText(n !== 1 && n !== 9 ? 1 : null);
  const meta = surahs?.[n - 1];

  const [size, setSize] = useState(() => Number(store.get("tilawa.quranSize")) || 1.9);
  const [memorize, setMemorize] = useState(false);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [reciterId, setReciterId] = useState(() => store.get("tilawa.reciter") ?? "alafasy");
  const [repeat, setRepeat] = useState<(typeof REPEATS)[number]>(1);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];

  // Playback state: `track` 0 = basmala intro, otherwise the ayah number.
  const audio = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const urlIndex = useRef(0);
  const plays = useRef(0);
  const track = useRef<number | null>(null);

  const range = useMemo(() => (meta ? parseRange(params.get("a"), meta.ayahs) : null), [params, meta]);
  const total = meta?.ayahs ?? 0;
  const hasBasmala = n !== 1 && n !== 9;

  useEffect(() => { setRevealed(new Set()); setCurrent(null); setAudioError(false); stop(); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { store.set("tilawa.quranSize", String(size)); }, [size]);
  useEffect(() => { store.set("tilawa.reciter", reciterId); }, [reciterId]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);
  useEffect(() => { if (meta) document.title = `${lang === "ar" ? `سورة ${meta.nameAr}` : meta.nameTranslit} · ${t("appName")}`; }, [meta, lang, t]);

  // Scroll to a linked ayah range once the text is shown.
  useEffect(() => {
    if (!range || !text.data) return;
    const el = document.getElementById(`ayah-${range[0]}`);
    el?.scrollIntoView({ block: "center" });
  }, [range, text.data]);

  // Remember where the reader is.
  useEffect(() => {
    if (meta) store.set(LAST_READ_KEY, JSON.stringify({ s: n, a: current ?? range?.[0] ?? 1 }));
  }, [n, current, range, meta]);

  const srcFor = useCallback((trk: number) => {
    if (!surahs) return [];
    return trk === 0 ? ayahAudio(reciter, surahs, 1, 1) : ayahAudio(reciter, surahs, n, trk);
  }, [surahs, reciter, n]);

  const load = useCallback((trk: number, autoplay = true) => {
    const a = audio.current;
    if (!a) return;
    track.current = trk;
    urlIndex.current = 0;
    plays.current = 0;
    setAudioError(false);
    setCurrent(trk === 0 ? 1 : trk);
    a.src = srcFor(trk)[0];
    a.playbackRate = speed;
    setLoading(true);
    if (autoplay) a.play().catch(() => { /* error handler below takes over */ });
    // Warm up the next ayah so playback flows.
    const nextTrk = trk === 0 ? 1 : trk + 1;
    if (nextTrk <= total) { const pre = new Audio(); pre.preload = "auto"; pre.src = srcFor(nextTrk)[0]; }
  }, [srcFor, speed, total]);

  const playFrom = (ayah: number) => load(ayah === 1 && hasBasmala ? 0 : ayah);

  function stop() {
    const a = audio.current;
    if (a) { a.pause(); a.removeAttribute("src"); a.load(); }
    track.current = null;
    setPlaying(false);
    setLoading(false);
  }

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (track.current === null) { playFrom(current ?? range?.[0] ?? 1); return; }
    if (a.paused) a.play().catch(() => {}); else a.pause();
  };

  const step = (dir: 1 | -1) => {
    const base = current ?? 1;
    const target = Math.min(total, Math.max(1, base + dir));
    load(target);
  };

  const onEnded = () => {
    const trk = track.current;
    if (trk === null) return;
    if (trk === 0) { load(1); return; } // basmala → ayah 1
    plays.current += 1;
    if (repeat === 0 || plays.current < repeat) {
      const a = audio.current!;
      a.currentTime = 0;
      a.play().catch(() => {});
      return;
    }
    const endAt = range ? range[1] : total;
    if (trk < endAt) load(trk + 1);
    else { setPlaying(false); track.current = null; }
  };

  const onError = () => {
    const trk = track.current;
    if (trk === null) return;
    const urls = srcFor(trk);
    if (urlIndex.current + 1 < urls.length) {
      urlIndex.current += 1;
      audio.current!.src = urls[urlIndex.current];
      audio.current!.play().catch(() => {});
    } else {
      setAudioError(true);
      setLoading(false);
      setPlaying(false);
    }
  };

  // Lock-screen / headset controls.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !meta || current === null) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${meta.nameAr} · ${arabicDigits(current)}`,
      artist: lang === "ar" ? reciter.ar : reciter.en,
      album: t("appName"),
      artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", () => audio.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1));
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the recitation.
  useEffect(() => {
    if (!playing || current === null) return;
    document.getElementById(`ayah-${current}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current, playing]);

  useEffect(() => () => { audio.current?.pause(); }, []);

  const onAyahClick = (i: number) => {
    if (memorize && !revealed.has(i)) { setRevealed(new Set(revealed).add(i)); return; }
    playFrom(i);
  };

  if (!meta || text.isLoading) return <Spinner />;
  if (text.isError || !text.data) return <div className="card"><p className="alert alert-error">{t("reader.loadError")}</p></div>;

  return (
    <div className="reader">
      <header className="card reader-head">
        <button className="btn-icon" disabled={n <= 1} onClick={() => nav(`/quran/${n - 1}`)} aria-label={t("reader.prevSurah")} title={t("reader.prevSurah")}>
          {lang === "ar" ? <CaretRight size={20} /> : <CaretLeft size={20} />}
        </button>
        <div className="reader-title">
          <h1 className="quran-font">سُورَةُ {meta.nameAr}</h1>
          <p className="muted small">
            {lang === "en" && <>{meta.nameTranslit} · {meta.nameEn} · </>}
            {t(text.data.type === "meccan" ? "reader.meccan" : "reader.medinan")} · {t("util.ayahs", { n: fmtNum(total) })}
          </p>
        </div>
        <button className="btn-icon" disabled={n >= 114} onClick={() => nav(`/quran/${n + 1}`)} aria-label={t("reader.nextSurah")} title={t("reader.nextSurah")}>
          {lang === "ar" ? <CaretLeft size={20} /> : <CaretRight size={20} />}
        </button>
      </header>

      <div className="reader-tools card">
        <select value={n} onChange={(e) => nav(`/quran/${e.target.value}`)} aria-label={t("util.surahs")}>
          {surahs!.map((s) => <option key={s.number} value={s.number}>{s.number}. {lang === "ar" ? s.nameAr : s.nameTranslit}</option>)}
        </select>
        <select value={reciterId} onChange={(e) => { setReciterId(e.target.value); stop(); }} aria-label={t("reader.reciter")}>
          {RECITERS.map((r) => <option key={r.id} value={r.id}>{lang === "ar" ? r.ar : r.en}</option>)}
        </select>
        <div className="row gap-xs">
          <button className="btn-icon" onClick={() => setSize((s) => Math.max(1.3, +(s - 0.15).toFixed(2)))} aria-label={t("reader.smaller")} title={t("reader.smaller")}><TextAa size={16} /></button>
          <button className="btn-icon" onClick={() => setSize((s) => Math.min(3.2, +(s + 0.15).toFixed(2)))} aria-label={t("reader.bigger")} title={t("reader.bigger")}><TextAa size={24} /></button>
          <button className={`btn-icon ${memorize ? "on" : ""}`} onClick={() => { setMemorize(!memorize); setRevealed(new Set()); }} aria-pressed={memorize} title={t("reader.memorize")} aria-label={t("reader.memorize")}>
            {memorize ? <EyeSlash size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </div>
      {memorize && <p className="alert alert-info small">{t("reader.memorizeHint")}</p>}

      <article className="card mushaf" style={{ ["--qsize" as string]: `${size}rem` }}>
        {hasBasmala && basmalaText.data && <p className="basmala quran-font">{basmalaText.data.ayahs[0]}</p>}
        <p className="mushaf-text quran-font" dir="rtl" lang="ar">
          {text.data.ayahs.map((a, i) => {
            const num = i + 1;
            const inRange = range && num >= range[0] && num <= range[1];
            return (
              <span
                key={num}
                id={`ayah-${num}`}
                className={`ayah ${current === num ? "current" : ""} ${inRange ? "linked" : ""} ${memorize && !revealed.has(num) ? "hidden" : ""}`}
                onClick={() => onAyahClick(num)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAyahClick(num))}
                aria-label={t("reader.ayahN", { n: num })}
              >
                {a}<span className="ayah-num" aria-hidden>﴿{arabicDigits(num)}﴾</span>{" "}
              </span>
            );
          })}
        </p>
        <p className="small muted reader-source">{t("reader.source")}</p>
      </article>

      <div className="reader-next row between wrap gap-sm">
        {n > 1 ? <Link className="btn btn-ghost" to={`/quran/${n - 1}`}>{surahs![n - 2].nameAr}</Link> : <span />}
        {n < 114 && <Link className="btn btn-primary" to={`/quran/${n + 1}`}>{t("reader.nextSurah")}: {surahs![n].nameAr}</Link>}
      </div>

      <div className="reader-player" role="region" aria-label={t("reader.player")}>
        <audio
          ref={audio}
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onPlaying={() => setLoading(false)}
          onWaiting={() => setLoading(true)}
          onCanPlay={() => setLoading(false)}
          onEnded={onEnded}
          onError={onError}
        />
        <div className="rp-info">
          <SpeakerHigh size={18} className="muted" aria-hidden />
          <span className="small">
            {audioError ? (
              <span className="danger-text"><WarningCircle size={14} weight="fill" /> {t("reader.audioError")}</span>
            ) : current ? (
              <>{t("reader.ayahN", { n: current })} / {fmtNum(total)}</>
            ) : (
              t("reader.tapToListen")
            )}
          </span>
        </div>
        <div className="rp-controls" dir="ltr">
          <button className="btn-icon" onClick={() => step(-1)} disabled={!current || current <= 1} aria-label={t("reader.prevAyah")}><SkipBack size={20} weight="fill" /></button>
          <button className="rp-play" onClick={toggle} aria-label={playing ? t("audio.pause") : t("audio.play")}>
            {loading && playing ? <span className="spinner-dot" /> : playing ? <Pause size={22} weight="fill" /> : <Play size={22} weight="fill" />}
          </button>
          <button className="btn-icon" onClick={() => step(1)} disabled={!current || current >= total} aria-label={t("reader.nextAyah")}><SkipForward size={20} weight="fill" /></button>
        </div>
        <div className="rp-opts">
          <button className={`rp-chip ${repeat !== 1 ? "on" : ""}`} onClick={() => setRepeat(REPEATS[(REPEATS.indexOf(repeat) + 1) % REPEATS.length])} title={t("reader.repeat")} aria-label={t("reader.repeat")}>
            <Repeat size={16} /> {repeat === 0 ? "∞" : `×${repeat}`}
          </button>
          <button className="rp-chip" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} title={t("audio.speed")} aria-label={t("audio.speed")}>{speed}×</button>
        </div>
      </div>
    </div>
  );
}
