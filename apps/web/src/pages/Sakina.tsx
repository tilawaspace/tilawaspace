import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { X, Play, Pause, SpeakerHigh, SpeakerSlash, Timer, CaretDown } from "@phosphor-icons/react";
import { RECITERS as allReciters, type Reciter } from "../lib/quran";

const VERSES = [
  { ar: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", ref: { ar: "الرعد: ٢٨", en: "Ar-Ra'd: 28" }, en: "Verily, in the remembrance of Allah do hearts find rest" },
  { ar: "هُوَ الَّذِي أَنزَلَ السَّكِينَةَ فِي قُلُوبِ الْمُؤْمِنِينَ لِيَزْدَادُوا إِيمَانًا مَّعَ إِيمَانِهِمْ", ref: { ar: "الفتح: ٤", en: "Al-Fath: 4" }, en: "It is He who sent down tranquility into the hearts of the believers" },
  { ar: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ", ref: { ar: "البقرة: ١٥٢", en: "Al-Baqarah: 152" }, en: "So remember Me; I will remember you. And be grateful to Me and do not deny Me" },
  { ar: "وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ", ref: { ar: "البقرة: ١٨٦", en: "Al-Baqarah: 186" }, en: "And when My servants ask you about Me — indeed I am near. I respond to the invocation of the supplicant when he calls upon Me" },
  { ar: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", ref: { ar: "الشرح: ٦", en: "Ash-Sharh: 6" }, en: "Indeed, with hardship comes ease" },
  { ar: "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ", ref: { ar: "الضحى: ٥", en: "Ad-Duha: 5" }, en: "And your Lord is going to give you, and you will be satisfied" },
  { ar: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", ref: { ar: "طه: ٢٥-٢٦", en: "Ta-Ha: 25–26" }, en: "My Lord, expand for me my breast and ease for me my task" },
  { ar: "وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ", ref: { ar: "الإسراء: ٨٢", en: "Al-Isra: 82" }, en: "And We send down of the Quran that which is healing and mercy for the believers" },
  { ar: "سَلَامٌ قَوْلًا مِّن رَّبٍّ رَّحِيمٍ", ref: { ar: "يس: ٥٨", en: "Ya-Sin: 58" }, en: '"Peace," a word from a Merciful Lord' },
  { ar: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", ref: { ar: "آل عمران: ١٧٣", en: "Ali 'Imran: 173" }, en: "Sufficient for us is Allah, and He is the best Disposer of affairs" },
  { ar: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ", ref: { ar: "الطلاق: ٣", en: "At-Talaq: 3" }, en: "And whoever relies upon Allah — then He is sufficient for him" },
  { ar: "ادْعُونِي أَسْتَجِبْ لَكُمْ", ref: { ar: "غافر: ٦٠", en: "Ghafir: 60" }, en: "Call upon Me; I will respond to you" },
  { ar: "يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً", ref: { ar: "الفجر: ٢٧-٢٨", en: "Al-Fajr: 27–28" }, en: "O reassured soul, return to your Lord, well-pleased and pleasing to Him" },
  { ar: "إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِّنَ الْمُحْسِنِينَ", ref: { ar: "الأعراف: ٥٦", en: "Al-A'raf: 56" }, en: "Indeed, the mercy of Allah is near to the doers of good" },
  { ar: "وَاللَّهُ يَدْعُو إِلَىٰ دَارِ السَّلَامِ", ref: { ar: "يونس: ٢٥", en: "Yunus: 25" }, en: "And Allah invites to the Home of Peace" },
];

const CALM_SURAHS = [
  { num: 55, nameAr: "الرحمن", nameEn: "Ar-Rahman", ayahs: 78 },
  { num: 67, nameAr: "الملك", nameEn: "Al-Mulk", ayahs: 30 },
  { num: 36, nameAr: "يس", nameEn: "Ya-Sin", ayahs: 83 },
  { num: 56, nameAr: "الواقعة", nameEn: "Al-Waqi'ah", ayahs: 96 },
  { num: 93, nameAr: "الضحى", nameEn: "Ad-Duha", ayahs: 11 },
  { num: 94, nameAr: "الشرح", nameEn: "Ash-Sharh", ayahs: 8 },
  { num: 112, nameAr: "الإخلاص", nameEn: "Al-Ikhlas", ayahs: 4 },
];

const CALM_RECITER_IDS = ["alafasy", "husary", "minshawi", "abdulbasit", "maher", "sudais", "dussary", "rifai"];
const calmReciters = allReciters.filter((r: Reciter) => CALM_RECITER_IDS.includes(r.id));

const pad3 = (n: number) => String(n).padStart(3, "0");
const TIMER_OPTIONS = [0, 5, 10, 15, 30, 60];

function seededRandom(seed: number) {
  let s = seed;
  return () => { s = (s * 16807 + 0) % 2147483647; return s / 2147483647; };
}

function makeStarShadows(count: number, w: number, h: number, seed: number): string {
  const rng = seededRandom(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * w);
    const y = Math.floor(rng() * h);
    const o = (0.3 + rng() * 0.7).toFixed(2);
    out.push(`${x}px ${y}px 0 rgba(255,255,255,${o})`);
  }
  return out.join(",");
}

export function SakinaPage() {
  const { t, lang } = useI18n();
  const nav = useNavigate();

  const [verseIdx, setVerseIdx] = useState(0);
  const [verseFade, setVerseFade] = useState<"in" | "out">("in");
  const [controlsShow, setControlsShow] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [reciterIdx, setReciterIdx] = useState(0);
  const [surahIdx, setSurahIdx] = useState(0);
  const [ayahIdx, setAyahIdx] = useState(1);
  const [timerMin, setTimerMin] = useState(0);
  const [timerLeft, setTimerLeft] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hideRef = useRef(0);
  const timerRef = useRef(0);

  const stars1 = useMemo(() => makeStarShadows(180, 2000, 2000, 42), []);
  const stars2 = useMemo(() => makeStarShadows(80, 2000, 2000, 137), []);
  const stars3 = useMemo(() => makeStarShadows(30, 2000, 2000, 271), []);

  const verse = VERSES[verseIdx];
  const reciter = calmReciters[reciterIdx];
  const surah = CALM_SURAHS[surahIdx];

  // Verse cycling: fade out → change → fade in
  useEffect(() => {
    const cycle = () => {
      setVerseFade("out");
      setTimeout(() => {
        setVerseIdx((i) => (i + 1) % VERSES.length);
        setVerseFade("in");
      }, 2000);
    };
    const id = setInterval(cycle, 14000);
    return () => clearInterval(id);
  }, []);

  // Auto-hide controls
  const showControls = useCallback(() => {
    setControlsShow(true);
    clearTimeout(hideRef.current);
    hideRef.current = window.setTimeout(() => { if (!settingsOpen) setControlsShow(false); }, 5000);
  }, [settingsOpen]);

  useEffect(() => {
    showControls();
    const onMove = () => showControls();
    document.addEventListener("mousemove", onMove);
    document.addEventListener("touchstart", onMove);
    return () => { document.removeEventListener("mousemove", onMove); document.removeEventListener("touchstart", onMove); clearTimeout(hideRef.current); };
  }, [showControls]);

  // Audio management
  const audioUrl = useMemo(
    () => `https://everyayah.com/data/${reciter.everyayah}/${pad3(surah.num)}${pad3(ayahIdx)}.mp3`,
    [reciter.everyayah, surah.num, ayahIdx],
  );

  useEffect(() => {
    if (!playing) return;
    const a = new Audio(audioUrl);
    a.volume = muted ? 0 : 0.6;
    audioRef.current = a;
    a.play().catch(() => {});
    const onEnd = () => setAyahIdx((i) => (i < surah.ayahs ? i + 1 : 1));
    a.addEventListener("ended", onEnd);
    return () => { a.removeEventListener("ended", onEnd); a.pause(); a.src = ""; };
  }, [audioUrl, playing, surah.ayahs]);

  useEffect(() => { if (audioRef.current) audioRef.current.volume = muted ? 0 : 0.6; }, [muted]);

  // Timer
  useEffect(() => {
    if (!timerMin) { setTimerLeft(0); return; }
    setTimerLeft(timerMin * 60);
    timerRef.current = window.setInterval(() => {
      setTimerLeft((l) => {
        if (l <= 1) { clearInterval(timerRef.current); nav(-1); return 0; }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerMin, nav]);

  // Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") nav(-1); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [nav]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const togglePlay = () => {
    if (playing) { audioRef.current?.pause(); setPlaying(false); }
    else setPlaying(true);
  };

  const switchReciter = (idx: number) => {
    setReciterIdx(idx);
    setAyahIdx(1);
    if (playing) { audioRef.current?.pause(); setPlaying(true); }
  };

  const switchSurah = (idx: number) => {
    setSurahIdx(idx);
    setAyahIdx(1);
    if (playing) { audioRef.current?.pause(); setPlaying(true); }
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="sakina" onClick={() => { if (settingsOpen) setSettingsOpen(false); else showControls(); }}>
      {/* Stars layers */}
      <div className="sakina-stars sakina-stars-1" style={{ boxShadow: stars1 }} />
      <div className="sakina-stars sakina-stars-2" style={{ boxShadow: stars2 }} />
      <div className="sakina-stars sakina-stars-3" style={{ boxShadow: stars3 }} />

      {/* Aurora gradient overlay */}
      <div className="sakina-aurora" />
      <div className="sakina-aurora sakina-aurora-2" />

      {/* Nebula clouds */}
      <div className="sakina-nebula sakina-nebula-1" />
      <div className="sakina-nebula sakina-nebula-2" />

      {/* Moon */}
      <div className="sakina-moon">
        <div className="sakina-moon-glow" />
        <div className="sakina-moon-body" />
        <div className="sakina-moon-crater sakina-crater-1" />
        <div className="sakina-moon-crater sakina-crater-2" />
        <div className="sakina-moon-crater sakina-crater-3" />
      </div>

      {/* Planets */}
      <div className="sakina-planet sakina-planet-1" />
      <div className="sakina-planet sakina-planet-2" />
      <div className="sakina-planet sakina-planet-3" />

      {/* Shooting stars (multiple) */}
      <div className="sakina-shooting sakina-shooting-1" />
      <div className="sakina-shooting sakina-shooting-2" />
      <div className="sakina-shooting sakina-shooting-3" />

      {/* Cosmic dust / floating particles */}
      <div className="sakina-dust">
        {Array.from({ length: 20 }, (_, i) => <span key={i} className="sakina-particle" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 100}%`, animationDelay: `${(i * 1.7) % 8}s`, animationDuration: `${6 + (i % 5) * 2}s`, width: `${2 + (i % 3)}px`, height: `${2 + (i % 3)}px` }} />)}
      </div>

      {/* Verse display */}
      <div className={`sakina-verse ${verseFade === "in" ? "sakina-verse-visible" : ""}`}>
        <p className="sakina-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <p className="sakina-ayah" dir="rtl">{verse.ar}</p>
        {lang !== "ar" && <p className="sakina-translation">{verse.en}</p>}
        <p className="sakina-ref">{lang === "ar" ? verse.ref.ar : verse.ref.en}</p>
      </div>

      {/* Timer display */}
      {timerLeft > 0 && (
        <div className={`sakina-timer-display ${controlsShow ? "" : "sakina-dim"}`}>
          <Timer size={16} weight="fill" />
          <span>{fmtTime(timerLeft)}</span>
        </div>
      )}

      {/* Exit button */}
      <button className={`sakina-exit ${controlsShow ? "" : "sakina-dim"}`} onClick={(e) => { e.stopPropagation(); nav(-1); }} aria-label={t("common.close")}>
        <X size={22} weight="bold" />
      </button>

      {/* Controls panel */}
      <div className={`sakina-controls ${controlsShow ? "sakina-controls-visible" : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="sakina-controls-row">
          <button className="sakina-btn" onClick={togglePlay} aria-label={playing ? t("sakina.pause") : t("sakina.play")}>
            {playing ? <Pause size={28} weight="fill" /> : <Play size={28} weight="fill" />}
          </button>
          <button className="sakina-btn sakina-btn-sm" onClick={() => setMuted(!muted)} aria-label={muted ? t("sakina.unmute") : t("sakina.mute")}>
            {muted ? <SpeakerSlash size={22} /> : <SpeakerHigh size={22} />}
          </button>
          <button className="sakina-btn-text" onClick={(e) => { e.stopPropagation(); setSettingsOpen(!settingsOpen); }}>
            <span>{lang === "ar" ? reciter.ar : reciter.en}</span>
            <CaretDown size={14} />
          </button>
          <span className="sakina-divider" />
          <button className="sakina-btn-text" onClick={(e) => { e.stopPropagation(); setSettingsOpen(!settingsOpen); }}>
            <span>{lang === "ar" ? surah.nameAr : surah.nameEn}</span>
            <CaretDown size={14} />
          </button>
          <span className="sakina-divider" />
          <div className="sakina-timer-pick">
            <Timer size={18} />
            <select value={timerMin} onChange={(e) => setTimerMin(Number(e.target.value))}>
              {TIMER_OPTIONS.map((m) => <option key={m} value={m}>{m === 0 ? (lang === "ar" ? "بدون مؤقت" : "No timer") : `${m} ${lang === "ar" ? "د" : "min"}`}</option>)}
            </select>
          </div>
        </div>

        {/* Expanded settings panel */}
        {settingsOpen && (
          <div className="sakina-settings">
            <div className="sakina-settings-section">
              <h4>{t("sakina.reciter")}</h4>
              <div className="sakina-pill-row">
                {calmReciters.map((r: Reciter, i: number) => (
                  <button key={r.id} className={`sakina-pill ${i === reciterIdx ? "active" : ""}`} onClick={() => switchReciter(i)}>
                    {lang === "ar" ? r.ar : r.en}
                  </button>
                ))}
              </div>
            </div>
            <div className="sakina-settings-section">
              <h4>{t("sakina.surah")}</h4>
              <div className="sakina-pill-row">
                {CALM_SURAHS.map((s, i) => (
                  <button key={s.num} className={`sakina-pill ${i === surahIdx ? "active" : ""}`} onClick={() => switchSurah(i)}>
                    {lang === "ar" ? s.nameAr : s.nameEn}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
