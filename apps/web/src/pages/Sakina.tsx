import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { X, Play, Pause, SpeakerHigh, SpeakerSlash, Timer, CaretDown, CaretLeft, CaretRight, Sparkle } from "@phosphor-icons/react";
import { RECITERS, type Reciter, useSurahs } from "../lib/quran";

const VERSES = [
  { ar: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", ref: { ar: "الرعد: ٢٨", en: "Ar-Ra'd: 28" }, en: "Verily, in the remembrance of Allah do hearts find rest" },
  { ar: "هُوَ الَّذِي أَنزَلَ السَّكِينَةَ فِي قُلُوبِ الْمُؤْمِنِينَ لِيَزْدَادُوا إِيمَانًا مَّعَ إِيمَانِهِمْ", ref: { ar: "الفتح: ٤", en: "Al-Fath: 4" }, en: "It is He who sent down tranquility into the hearts of the believers" },
  { ar: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ", ref: { ar: "البقرة: ١٥٢", en: "Al-Baqarah: 152" }, en: "So remember Me; I will remember you. And be grateful to Me and do not deny Me" },
  { ar: "وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ", ref: { ar: "البقرة: ١٨٦", en: "Al-Baqarah: 186" }, en: "And when My servants ask you about Me — indeed I am near" },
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

interface SceneDef {
  id: string;
  nameAr: string;
  nameEn: string;
}

const SCENES: SceneDef[] = [
  { id: "nightsky", nameAr: "سماء الليل", nameEn: "Night Sky" },
  { id: "aurora", nameAr: "الشفق القطبي", nameEn: "Aurora" },
  { id: "ocean", nameAr: "أعماق المحيط", nameEn: "Deep Ocean" },
  { id: "desert", nameAr: "ليل الصحراء", nameEn: "Desert Night" },
  { id: "galaxy", nameAr: "المجرّة", nameEn: "Galaxy" },
  { id: "forest", nameAr: "الغابة المطيرة", nameEn: "Rain Forest" },
  { id: "meteor", nameAr: "زخّة الشهب", nameEn: "Meteor Shower" },
  { id: "golden", nameAr: "الفجر الذهبي", nameEn: "Golden Dawn" },
  { id: "mist", nameAr: "جبال الضباب", nameEn: "Misty Mountains" },
  { id: "garden", nameAr: "الجنّة", nameEn: "Celestial Garden" },
];

const CALM_SURAH_NUMS = [1, 2, 36, 55, 56, 67, 78, 93, 94, 112];
const CALM_RECITER_IDS = ["alafasy", "husary", "minshawi", "abdulbasit", "maher", "sudais", "dussary", "rifai"];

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

function makeParticles(count: number, seed: number, colorFn: (i: number) => string) {
  const rng = seededRandom(seed);
  return Array.from({ length: count }, (_, i) => ({
    left: `${(rng() * 100).toFixed(1)}%`,
    top: `${(rng() * 100).toFixed(1)}%`,
    animationDelay: `${(rng() * 8).toFixed(1)}s`,
    animationDuration: `${6 + rng() * 8}s`,
    width: `${2 + Math.floor(rng() * 3)}px`,
    height: `${2 + Math.floor(rng() * 3)}px`,
    background: colorFn(i),
  }));
}

export function SakinaPage() {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const { data: allSurahs } = useSurahs();

  const [sceneIdx, setSceneIdx] = useState(() => Math.floor(Math.random() * SCENES.length));
  const [verseIdx, setVerseIdx] = useState(0);
  const [verseFade, setVerseFade] = useState<"in" | "out">("in");
  const [controlsShow, setControlsShow] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [reciterIdx, setReciterIdx] = useState(0);
  const [surahNum, setSurahNum] = useState(55);
  const [ayahIdx, setAyahIdx] = useState(1);
  const [timerMin, setTimerMin] = useState(0);
  const [timerLeft, setTimerLeft] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"reciter" | "surah">("reciter");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hideRef = useRef(0);
  const timerRef = useRef(0);

  const scene = SCENES[sceneIdx];
  const stars1 = useMemo(() => makeStarShadows(180, 2000, 2000, 42 + sceneIdx), [sceneIdx]);
  const stars2 = useMemo(() => makeStarShadows(80, 2000, 2000, 137 + sceneIdx), [sceneIdx]);
  const stars3 = useMemo(() => makeStarShadows(30, 2000, 2000, 271 + sceneIdx), [sceneIdx]);

  const particles = useMemo(() => {
    const colors: Record<string, (i: number) => string> = {
      nightsky: () => "rgba(255,255,255,0.6)",
      aurora: (i) => i % 2 ? "rgba(100,255,180,0.5)" : "rgba(80,200,255,0.5)",
      ocean: (i) => i % 3 === 0 ? "rgba(0,200,255,0.4)" : "rgba(100,220,255,0.3)",
      desert: () => "rgba(255,220,150,0.4)",
      galaxy: (i) => i % 3 === 0 ? "rgba(200,150,255,0.5)" : i % 3 === 1 ? "rgba(100,180,255,0.4)" : "rgba(255,180,200,0.4)",
      forest: (i) => i % 2 ? "rgba(100,255,150,0.3)" : "rgba(200,255,100,0.25)",
      meteor: () => "rgba(255,200,100,0.5)",
      golden: (i) => i % 2 ? "rgba(255,220,100,0.5)" : "rgba(255,180,80,0.4)",
      mist: () => "rgba(200,220,255,0.3)",
      garden: (i) => i % 3 === 0 ? "rgba(100,255,150,0.4)" : i % 3 === 1 ? "rgba(255,220,100,0.4)" : "rgba(200,150,255,0.3)",
    };
    return makeParticles(25, 500 + sceneIdx * 100, colors[scene.id] || (() => "rgba(255,255,255,0.5)"));
  }, [sceneIdx, scene.id]);

  const verse = VERSES[verseIdx];
  const reciter = RECITERS[reciterIdx];
  const currentSurah = allSurahs?.find((s) => s.number === surahNum);
  const totalAyahs = currentSurah?.ayahs ?? 7;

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

  const audioUrl = useMemo(
    () => `https://everyayah.com/data/${reciter.everyayah}/${pad3(surahNum)}${pad3(ayahIdx)}.mp3`,
    [reciter.everyayah, surahNum, ayahIdx],
  );

  useEffect(() => {
    if (!playing) return;
    const a = new Audio(audioUrl);
    a.volume = muted ? 0 : 0.6;
    audioRef.current = a;
    a.play().catch(() => {});
    const onEnd = () => setAyahIdx((i) => (i < totalAyahs ? i + 1 : 1));
    a.addEventListener("ended", onEnd);
    return () => { a.removeEventListener("ended", onEnd); a.pause(); a.src = ""; };
  }, [audioUrl, playing, totalAyahs]);

  useEffect(() => { if (audioRef.current) audioRef.current.volume = muted ? 0 : 0.6; }, [muted]);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") nav(-1); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [nav]);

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

  const switchSurah = (num: number) => {
    setSurahNum(num);
    setAyahIdx(1);
    if (playing) { audioRef.current?.pause(); setPlaying(true); }
  };

  const prevScene = () => setSceneIdx((i) => (i - 1 + SCENES.length) % SCENES.length);
  const nextScene = () => setSceneIdx((i) => (i + 1) % SCENES.length);

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const isCalmSurah = (n: number) => CALM_SURAH_NUMS.includes(n);
  const isCalmReciter = (r: Reciter) => CALM_RECITER_IDS.includes(r.id);

  return (
    <div className={`sakina sakina-scene-${scene.id}`} onClick={() => { if (settingsOpen) setSettingsOpen(false); else showControls(); }}>
      {/* Scene background layers */}
      <div className="sakina-bg-gradient" />

      {/* Stars (shown on star-based scenes) */}
      <div className="sakina-stars sakina-stars-1" style={{ boxShadow: stars1 }} />
      <div className="sakina-stars sakina-stars-2" style={{ boxShadow: stars2 }} />
      <div className="sakina-stars sakina-stars-3" style={{ boxShadow: stars3 }} />

      {/* Scene-specific overlays */}
      <div className="sakina-overlay-1" />
      <div className="sakina-overlay-2" />
      <div className="sakina-overlay-3" />

      {/* Floating particles */}
      <div className="sakina-dust">
        {particles.map((p, i) => <span key={i} className="sakina-particle" style={p} />)}
      </div>

      {/* Shooting stars */}
      <div className="sakina-shooting sakina-shooting-1" />
      <div className="sakina-shooting sakina-shooting-2" />
      <div className="sakina-shooting sakina-shooting-3" />
      <div className="sakina-shooting sakina-shooting-4" />
      <div className="sakina-shooting sakina-shooting-5" />
      <div className="sakina-shooting sakina-shooting-6" />

      {/* Scene-specific effect layers */}
      <div className="sakina-fx sakina-fx-1" />
      <div className="sakina-fx sakina-fx-2" />

      {/* Scene switcher */}
      <div className={`sakina-scene-nav ${controlsShow ? "" : "sakina-dim"}`}>
        <button className="sakina-scene-btn" onClick={(e) => { e.stopPropagation(); prevScene(); }}>
          <CaretLeft size={16} weight="bold" />
        </button>
        <span className="sakina-scene-label">
          <Sparkle size={14} weight="fill" />
          {lang === "ar" ? scene.nameAr : scene.nameEn}
        </span>
        <button className="sakina-scene-btn" onClick={(e) => { e.stopPropagation(); nextScene(); }}>
          <CaretRight size={16} weight="bold" />
        </button>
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
          <button className="sakina-btn-text" onClick={(e) => { e.stopPropagation(); setSettingsTab("reciter"); setSettingsOpen(!settingsOpen); }}>
            <span>{lang === "ar" ? reciter.ar : reciter.en}</span>
            <CaretDown size={14} />
          </button>
          <span className="sakina-divider" />
          <button className="sakina-btn-text" onClick={(e) => { e.stopPropagation(); setSettingsTab("surah"); setSettingsOpen(!settingsOpen); }}>
            <span>{currentSurah ? (lang === "ar" ? currentSurah.nameAr : currentSurah.nameTranslit) : `#${surahNum}`}</span>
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
            <div className="sakina-settings-tabs">
              <button className={`sakina-tab ${settingsTab === "reciter" ? "active" : ""}`} onClick={() => setSettingsTab("reciter")}>
                {t("sakina.reciter")}
              </button>
              <button className={`sakina-tab ${settingsTab === "surah" ? "active" : ""}`} onClick={() => setSettingsTab("surah")}>
                {t("sakina.surah")}
              </button>
            </div>

            {settingsTab === "reciter" && (
              <div className="sakina-settings-section">
                {CALM_RECITER_IDS.length > 0 && (
                  <p className="sakina-recommend-label">{lang === "ar" ? "موصى بها للسكينة" : "Recommended for Sakina"}</p>
                )}
                <div className="sakina-pill-row">
                  {RECITERS.map((r, i) => (
                    <button
                      key={r.id}
                      className={`sakina-pill ${i === reciterIdx ? "active" : ""} ${isCalmReciter(r) ? "sakina-recommended" : ""}`}
                      onClick={() => switchReciter(i)}
                    >
                      {lang === "ar" ? r.ar : r.en}
                      {isCalmReciter(r) && <Sparkle size={10} weight="fill" className="sakina-star-badge" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {settingsTab === "surah" && allSurahs && (
              <div className="sakina-settings-section">
                <p className="sakina-recommend-label">{lang === "ar" ? "سور السكينة (موصى بها)" : "Sakina Surahs (Recommended)"}</p>
                <div className="sakina-pill-row">
                  {allSurahs.map((s) => (
                    <button
                      key={s.number}
                      className={`sakina-pill ${s.number === surahNum ? "active" : ""} ${isCalmSurah(s.number) ? "sakina-recommended" : ""}`}
                      onClick={() => switchSurah(s.number)}
                    >
                      {lang === "ar" ? s.nameAr : s.nameTranslit}
                      {isCalmSurah(s.number) && <Sparkle size={10} weight="fill" className="sakina-star-badge" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
