import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Repeat, ArrowCounterClockwise } from "@phosphor-icons/react";
import "@fontsource/amiri-quran/400.css";
import { useI18n } from "../../lib/i18n";
import { arabicDigits, ayahAudio, RECITERS, useSurahText } from "../../lib/quran";
import type { Surah } from "../../lib/types";
import { inRange, RangePicker, SURAH_RANGES, type RangeId } from "./shared";

/**
 * "Listen & repeat" with a teaching mushaf (al-Mushaf al-Muʿallim) — the sheikh is the child's choice:
 * he recites each ayah and children repeat after him. Any of the 114 surahs, verse by verse,
 * with the ayah shown on screen, ayah repetition and looping the whole surah.
 */
const MUALLIM = RECITERS.find((r) => r.id === "husary_muallim")!;
const pad = (n: number) => String(n).padStart(3, "0");
/**
 * The teaching voices (the same as the app's). [server]: whole-surah recordings our server cuts per ayah
 * (ayah 0 = the basmala); surahs outside [surahs] play in Al-Husary's teaching voice.
 */
interface KidsVoice { id: string; ar: string; en: string; hintAr: string; hintEn: string; folder?: string; server?: string; surahs?: (s: number) => boolean }
export const KIDS_VOICES: KidsVoice[] = [
  { id: "minshawi_kids", ar: "المنشاوي مع الأطفال", en: "Al-Minshawi with children", hintAr: "الشيخ يقرأ والأطفال يردّدون خلفه", hintEn: "The sheikh reads, children repeat after him", folder: "Minshawy_Teacher_128kbps" },
  { id: "azazi_kids", ar: "الحسيني العزازي مع الأطفال", en: "Al-Husayni Al-Azazi with children", hintAr: "صوت عالٍ واضح، والأطفال يردّدون خلفه (من المجادلة إلى الناس)", hintEn: "Loud, clear voice, children repeat after him (Al-Mujadila to An-Nas)", server: "azazi-kids", surahs: (s) => s >= 58 },
  { id: "husary_muallim", ar: "الحصري — المصحف المعلّم", en: "Al-Husary — teaching mushaf", hintAr: "قراءة متأنية مع مهلة للترديد", hintEn: "Slow reading with time to repeat" },
  { id: "swaid_teach", ar: "أيمن سويد — المصحف المعلّم", en: "Ayman Swaid — teaching mushaf", hintAr: "تعليم واضح بأحكام التجويد، القرآن كاملًا", hintEn: "Clear teaching with tajweed, the whole Quran", server: "swaid-teach" },
  { id: "muaiqly_teach", ar: "ماهر المعيقلي — المصحف المعلّم", en: "Maher Al-Muaiqly — teaching mushaf", hintAr: "الفاتحة وجزء عمّ (من النبأ إلى الناس)", hintEn: "Al-Fatihah and Juz' Amma (An-Naba to An-Nas)", server: "muaiqly-teach", surahs: (s) => s === 1 || s >= 78 },
];
const HUSARY = KIDS_VOICES[2];
/** The voice that reads [surah]: the chosen one, or Al-Husary where it has no recording. */
const voiceFor = (v: KidsVoice, surah: number) => (!v.surahs || v.surahs(surah) ? v : HUSARY);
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
  const [voiceId, setVoiceId] = useState(() => store.get("tilawa.kids.voice") || KIDS_VOICES[0].id);
  const chosen = KIDS_VOICES.find((v) => v.id === voiceId) ?? KIDS_VOICES[0];
  const [ayahRepeat, setAyahRepeat] = useState<(typeof AYAH_REPEATS)[number]>(1);
  const [ayah, setAyah] = useState<number | null>(null); // 0 = basmala intro
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [rounds, setRounds] = useState(0);
  // A silence after each ayah (as long as it) for the child to repeat — read live, switching it never restarts.
  const [pauseOn, setPauseOn] = useState(() => store.get(`${prefKey}.pause`) === "1");
  const pauseRef = useRef(pauseOn);
  const [yourTurn, setYourTurn] = useState(false);
  const turnTimer = useRef<number | null>(null);
  const cancelTurn = () => { if (turnTimer.current) { clearTimeout(turnTimer.current); turnTimer.current = null; } setYourTurn(false); };
  const audio = useRef<HTMLAudioElement>(null);
  const urlIndex = useRef(0);
  const plays = useRef(0);
  const text = useSurahText(surah);
  const basmala = useSurahText(surah && surah !== 1 && surah !== 9 ? 1 : null);
  const meta = surah ? surahs[surah - 1] : null;
  const hasBasmala = !!surah && surah !== 1 && surah !== 9;

  useEffect(() => { store.set(`${prefKey}.range`, range); }, [range, prefKey]);
  useEffect(() => { store.set(`${prefKey}.loop`, loopSurah ? "1" : "0"); }, [loopSurah, prefKey]);
  useEffect(() => { store.set("tilawa.kids.voice", voiceId); }, [voiceId]);
  useEffect(() => { pauseRef.current = pauseOn; store.set(`${prefKey}.pause`, pauseOn ? "1" : "0"); if (!pauseOn) cancelTurn(); }, [pauseOn, prefKey]);
  const voice = surah ? voiceFor(chosen, surah) : chosen;

  // Each voice's file, with Al-Husary's as the fallback (a basmala not recorded apart, a network hiccup).
  const urls = useCallback((s: number, a: number) => {
    const husary = a === 0 ? ayahAudio(MUALLIM, surahs, 1, 1) : ayahAudio(MUALLIM, surahs, s, a);
    const v = voiceFor(chosen, s);
    if (v.server) return [`/api/v1/quran/audio/${v.server}/${s}/${a}.mp3`, ...husary];
    if (v.folder) return [`https://everyayah.com/data/${v.folder}/${a === 0 ? "001001" : pad(s) + pad(a)}.mp3`, ...husary];
    return husary;
  }, [surahs, chosen]);

  const load = useCallback((s: number, a: number) => {
    const el = audio.current;
    if (!el) return;
    cancelTurn();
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
    // The child's turn: wait as long as the ayah took, then go on.
    if (pauseRef.current && ayah > 0) {
      const ms = Math.min(20_000, Math.max(1500, (audio.current?.duration || 3) * 1000));
      setYourTurn(true);
      turnTimer.current = window.setTimeout(() => { turnTimer.current = null; setYourTurn(false); advance(); }, ms);
      return;
    }
    advance();
  };

  const advance = () => {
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
    // Stopping during the child's turn: stay on this ayah; play again goes on from it.
    if (yourTurn) { cancelTurn(); setPlaying(false); return; }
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
      artist: voice.ar,
      album: t("listen.title"),
      artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    });
  }, [meta, ayah, t, voice.ar]);

  useEffect(() => () => { audio.current?.pause(); if (turnTimer.current) clearTimeout(turnTimer.current); }, []);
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
            <small className="kl-voice">🎙️ {lang === "ar" ? voice.ar : voice.en}{voice.id !== chosen.id && (lang === "ar" ? ` (هذه السورة غير مسجّلة بصوت ${chosen.ar})` : ` (not recorded by ${chosen.en})`)}</small>
            <span className={yourTurn ? "kl-turn" : undefined}>{yourTurn ? (lang === "ar" ? "🎤 دورك! ردّد الآية" : "🎤 Your turn! Repeat the ayah") : ayah === 0 ? t("listen.basmala") : ayah ? t("listen.ayahOf", { n: ayah, total: meta.ayahs }) : t("util.ayahs", { n: fmtNum(meta.ayahs) })}</span>
          </div>
          <p className="kl-ayah quran-font" dir="rtl" lang="ar">
            {ayah === 0 ? basmala.data?.ayahs[0] : ayah && text.data ? <>{text.data.ayahs[ayah - 1]} <span className="ayah-num">﴿{arabicDigits(ayah)}﴾</span></> : "…"}
          </p>
          <div className="kl-progress" aria-hidden><span style={{ width: `${ayah ? (ayah / meta.ayahs) * 100 : 0}%` }} /></div>
          {error && <p className="kl-error">{t("reader.audioError")}</p>}
          <div className="kl-controls" dir="ltr">
            <button className="kids-icon-btn" onClick={() => step(-1)} disabled={!ayah || ayah <= 1} aria-label={t("reader.prevAyah")}><SkipBack size={26} weight="fill" /></button>
            <button className="kl-play" onClick={toggle} aria-label={playing ? t("audio.pause") : t("audio.play")}>
              {loading && playing ? <span className="spinner-dot" /> : playing || yourTurn ? <Pause size={40} weight="fill" /> : <Play size={40} weight="fill" />}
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
            <button className={`kl-toggle ${pauseOn ? "on" : ""}`} onClick={() => setPauseOn(!pauseOn)} aria-pressed={pauseOn}>
              🎤 {lang === "ar" ? "مهلة للترديد" : "Time to repeat"}
            </button>
          </div>
          {rounds > 0 && <p className="kl-rounds">🌟 {t("listen.rounds", { n: rounds })}</p>}
          <button className="kids-btn secondary" onClick={() => { cancelTurn(); audio.current?.pause(); setSurah(null); setAyah(null); }}>{t("listen.otherSurah")}</button>
        </div>
      ) : (
        <>
          <div className="kl-voices" role="radiogroup" aria-label={lang === "ar" ? "اختر الشيخ" : "Pick the sheikh"}>
            {KIDS_VOICES.map((v) => (
              <button key={v.id} role="radio" aria-checked={v.id === voiceId} className={`kl-voice-btn ${v.id === voiceId ? "on" : ""}`} onClick={() => setVoiceId(v.id)}>
                <strong>{lang === "ar" ? v.ar : v.en}</strong>
                <small>{lang === "ar" ? v.hintAr : v.hintEn}</small>
              </button>
            ))}
          </div>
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
