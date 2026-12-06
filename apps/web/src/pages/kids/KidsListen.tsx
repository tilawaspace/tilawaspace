import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Repeat, ArrowCounterClockwise } from "@phosphor-icons/react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../../lib/i18n";
import { arabicDigits, ayahAudio, RECITERS, useSurahText } from "../../lib/quran";
import type { Surah } from "../../lib/types";
import { inRange, RangePicker, SURAH_RANGES, type RangeId } from "./shared";

/**
 * "Listen & repeat" with the Teaching Mushaf (al-Mushaf al-Muʿallim) of Sheikh Mahmoud Khalil al-Husary:
 * he recites each ayah and children repeat after him. Any of the 114 surahs, verse by verse,
 * with the ayah shown on screen, ayah repetition and looping the whole surah.
 */
const MUALLIM = RECITERS.find((r) => r.id === "husary_muallim")!;
const AYAH_REPEATS = [1, 2, 3, 5] as const;
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export function KidsListen({ surahs, mine, childId, initialSurah = null }: { surahs: Surah[]; mine: Set<number>; childId: string; initialSurah?: number | null }) {
  const { t, lang, fmtNum } = useI18n();
  const prefKey = `tilawa.kidsListen.${childId}`;
  const [surah, setSurah] = useState<number | null>(null);
  const [range, setRange] = useState<RangeId>(() => (store.get(`${prefKey}.range`) as RangeId) || (mine.size ? "mine" : "j30"));
  const [loopSurah, setLoopSurah] = useState(() => store.get(`${prefKey}.loop`) !== "0");
  const [ayahRepeat, setAyahRepeat] = useState<(typeof AYAH_REPEATS)[number]>(1);
  const [ayah, setAyah] = useState<number | null>(null); // 0 = basmala intro
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [rounds, setRounds] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const urlIndex = useRef(0);
  const plays = useRef(0);
  const text = useSurahText(surah);
  const basmala = useSurahText(surah && surah !== 1 && surah !== 9 ? 1 : null);
  const meta = surah ? surahs[surah - 1] : null;
  const hasBasmala = !!surah && surah !== 1 && surah !== 9;

  useEffect(() => { store.set(`${prefKey}.range`, range); }, [range, prefKey]);
  useEffect(() => { store.set(`${prefKey}.loop`, loopSurah ? "1" : "0"); }, [loopSurah, prefKey]);

  const urls = useCallback((s: number, a: number) => (a === 0 ? ayahAudio(MUALLIM, surahs, 1, 1) : ayahAudio(MUALLIM, surahs, s, a)), [surahs]);

  const load = useCallback((s: number, a: number) => {
    const el = audio.current;
    if (!el) return;
    urlIndex.current = 0;
    plays.current = 0;
    setError(false);
    setAyah(a);
    setLoading(true);
    el.src = urls(s, a)[0];
    el.play().catch(() => { /* handled by onError */ });
  }, [urls]);

  const start = (s: number) => {
    setSurah(s);
    setRounds(0);
    // Wait for the element to receive the new surah before loading.
    setTimeout(() => load(s, s !== 1 && s !== 9 ? 0 : 1));
  };

  const onEnded = () => {
    if (!surah || ayah === null || !meta) return;
    if (ayah === 0) { load(surah, 1); return; }
    plays.current += 1;
    if (plays.current < ayahRepeat) { audio.current!.currentTime = 0; audio.current!.play().catch(() => {}); return; }
    if (ayah < meta.ayahs) { load(surah, ayah + 1); return; }
    // End of the surah: start again from the beginning, or stop.
    if (loopSurah) { setRounds((r) => r + 1); load(surah, hasBasmala ? 0 : 1); }
    else { setPlaying(false); setAyah(null); }
  };

  const onError = () => {
    if (!surah || ayah === null) return;
    const list = urls(surah, ayah);
    if (urlIndex.current + 1 < list.length) {
      urlIndex.current += 1;
      audio.current!.src = list[urlIndex.current];
      audio.current!.play().catch(() => {});
    } else { setError(true); setLoading(false); setPlaying(false); }
  };

  const toggle = () => {
    const el = audio.current;
    if (!el || !surah) return;
    if (ayah === null) { load(surah, hasBasmala ? 0 : 1); return; }
    if (el.paused) el.play().catch(() => {}); else el.pause();
  };
  const step = (dir: 1 | -1) => {
    if (!surah || !meta) return;
    const next = Math.min(meta.ayahs, Math.max(1, (ayah || 1) + dir));
    load(surah, next);
  };

  // Lock-screen controls (listening with the screen off).
  useEffect(() => {
    if (!("mediaSession" in navigator) || !meta || ayah === null) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${meta.nameAr}${ayah ? ` · ${arabicDigits(ayah)}` : ""}`,
      artist: MUALLIM.ar,
      album: t("listen.title"),
      artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    });
  }, [meta, ayah, t]);

  useEffect(() => () => { audio.current?.pause(); }, []);
  // Opened from a surah on the board: start it right away.
  useEffect(() => { if (initialSurah) start(initialSurah); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const options: Array<{ id: RangeId; label: string; sub?: string }> = [
    ...(mine.size ? [{ id: "mine" as RangeId, label: t("kids.rangeMine"), sub: fmtNum(mine.size) }] : []),
    ...SURAH_RANGES.map((r) => ({ id: r.id as RangeId, label: lang === "ar" ? r.ar : r.en, sub: t("kids.juzN", { n: r.juz }) })),
    { id: "all", label: t("kids.rangeAll"), sub: fmtNum(114) },
  ];
  const list = inRange(surahs, range, mine);
  const ordered = range === "j30" || range === "j29" || range === "j28" ? list.slice().reverse() : list;

  return (
    <section className="kids-listen">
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
      <div className="kl-head">
        <span className="kl-ico">🎧</span>
        <div>
          <h2>{t("listen.title")}</h2>
          <p>{t("listen.subtitle")}</p>
        </div>
      </div>

      {surah && meta ? (
        <div className="kl-player">
          <div className="kl-surah">
            <strong className="quran-font">سُورَةُ {meta.nameAr}</strong>
            <span>{ayah === 0 ? t("listen.basmala") : ayah ? t("listen.ayahOf", { n: ayah, total: meta.ayahs }) : t("util.ayahs", { n: fmtNum(meta.ayahs) })}</span>
          </div>
          <p className="kl-ayah quran-font" dir="rtl" lang="ar">
            {ayah === 0 ? basmala.data?.ayahs[0] : ayah && text.data ? <>{text.data.ayahs[ayah - 1]} <span className="ayah-num">﴿{arabicDigits(ayah)}﴾</span></> : "…"}
          </p>
          <div className="kl-progress" aria-hidden><span style={{ width: `${ayah ? (ayah / meta.ayahs) * 100 : 0}%` }} /></div>
          {error && <p className="kl-error">{t("reader.audioError")}</p>}
          <div className="kl-controls" dir="ltr">
            <button className="kids-icon-btn" onClick={() => step(-1)} disabled={!ayah || ayah <= 1} aria-label={t("reader.prevAyah")}><SkipBack size={26} weight="fill" /></button>
            <button className="kl-play" onClick={toggle} aria-label={playing ? t("audio.pause") : t("audio.play")}>
              {loading && playing ? <span className="spinner-dot" /> : playing ? <Pause size={40} weight="fill" /> : <Play size={40} weight="fill" />}
            </button>
            <button className="kids-icon-btn" onClick={() => step(1)} disabled={!ayah || ayah >= meta.ayahs} aria-label={t("reader.nextAyah")}><SkipForward size={26} weight="fill" /></button>
          </div>
          <div className="kl-options">
            <button className={`kl-toggle ${loopSurah ? "on" : ""}`} onClick={() => setLoopSurah(!loopSurah)} aria-pressed={loopSurah}>
              <Repeat size={20} weight="bold" /> {t("listen.loopSurah")}
            </button>
            <button className={`kl-toggle ${ayahRepeat > 1 ? "on" : ""}`} onClick={() => setAyahRepeat(AYAH_REPEATS[(AYAH_REPEATS.indexOf(ayahRepeat) + 1) % AYAH_REPEATS.length])}>
              <ArrowCounterClockwise size={20} weight="bold" /> {t("listen.repeatAyah", { n: ayahRepeat })}
            </button>
          </div>
          {rounds > 0 && <p className="kl-rounds">🌟 {t("listen.rounds", { n: rounds })}</p>}
          <button className="kids-btn secondary" onClick={() => { audio.current?.pause(); setSurah(null); setAyah(null); }}>{t("listen.otherSurah")}</button>
        </div>
      ) : (
        <>
          <RangePicker value={range} onChange={setRange} options={options} />
          <div className="kl-grid">
            {ordered.map((s) => (
              <button key={s.number} className={`kl-surah-btn ${mine.has(s.number) ? "mine" : ""}`} onClick={() => start(s.number)}>
                <span className="kl-num">{lang === "ar" ? arabicDigits(s.number) : s.number}</span>
                <span className="arabic">{s.nameAr}</span>
                {lang === "en" && <small>{s.nameTranslit}</small>}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
