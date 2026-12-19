import { useEffect, useRef, useState } from "react";
import { KidIcon } from "./KidIcon";
import { useBackClose } from "../../lib/useBackClose";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../lib/i18n";

/**
 * Stories for children, as illustrated books: the prophets (from the Quran), the Prophet's life ﷺ, authentic
 * hadith, and a young Muslim's manners. Every book: a cover, a picture and a few lines per page, then the
 * lesson and questions to talk about. In the pictures, prophets and companions are light — never a face.
 * Shared with the app (public/kids/books.json, drawn by scripts/stories).
 */
interface StoryPage { ar: string; en: string; img: string }
export interface Story {
  id: string; cat: string; colors: [string, string]; cover: string; coverEn?: string;
  titleAr: string; titleEn: string; pages: StoryPage[];
  lessonAr: string; lessonEn: string; sourceAr: string; sourceEn: string;
  questions: Array<{ ar: string; en: string }>;
}
interface Category { id: string; ar: string; en: string; icon: string }
interface StoriesFile { categories: Category[]; stories: Story[] }

/** "٣ صفحات" for 3–10, "١٣ صفحة" from 11 (Arabic counting). */
const pagesAr = (k: number) => `${k} ${k >= 3 && k <= 10 ? "صفحات" : "صفحة"}`;

const READ_KEY = (child: string) => `tilawa.kids.storiesRead.${child}`;
const readSet = (child: string): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY(child)) ?? "[]") as string[]); } catch { return new Set(); }
};

export function useStories() {
  return useQuery({ queryKey: ["kids-stories", 2], queryFn: async () => (await (await fetch("/kids/books.json")).json()) as StoriesFile, staleTime: Infinity });
}

export function KidsStories({ childId }: { childId: string }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { data, isLoading, isError, refetch } = useStories();
  const [open, setOpen] = useState<Story | null>(null);
  const [cat, setCat] = useState<string>("all");
  const [read, setRead] = useState(() => readSet(childId));
  // Back closes the open book and returns to the library.
  useBackClose(open != null, () => setOpen(null));
  const done = (id: string) => {
    const next = new Set(read).add(id);
    setRead(next);
    try { localStorage.setItem(READ_KEY(childId), JSON.stringify([...next])); } catch { /* ignore */ }
  };
  useEffect(() => { window.scrollTo({ top: 0 }); }, [open]);

  if (open) return <StoryBook story={open} ar={ar} cats={data?.categories ?? []} onClose={() => setOpen(null)} onDone={() => done(open.id)} />;
  if (isLoading) return <StoriesSkeleton />;
  if (isError || !data) return <div className="ks-loading"><p>{ar ? "تعذّر تحميل القصص" : "Couldn't load the stories"}</p><button className="kids-btn" onClick={() => refetch()}>{ar ? "إعادة المحاولة" : "Try again"}</button></div>;

  const shown = data.stories.filter((s) => cat === "all" || s.cat === cat);
  return (
    <section className="kids-stories">
      <div className="kl-head">
        <KidIcon name="stories" size={54} className="kl-ico" />
        <div>
          <h2>{ar ? "مكتبة القصص" : "The story library"}</h2>
          <p>{ar ? `${data.stories.length} كتابًا مصوّرًا من القرآن والسنّة وأخلاق المسلم الصغير` : `${data.stories.length} illustrated books from the Quran, the Sunnah and good manners`} · {ar ? `قرأتَ ${read.size}` : `${read.size} read`} ⭐</p>
        </div>
      </div>
      <div className="ks-cats" role="tablist">
        <button role="tab" aria-selected={cat === "all"} className={cat === "all" ? "on" : ""} onClick={() => setCat("all")}>{ar ? "الكل" : "All"}</button>
        {data.categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? "on" : ""} onClick={() => setCat(c.id)}><KidIcon name={c.id} size={22} /> {ar ? c.ar : c.en}</button>
        ))}
      </div>
      <div className="ks-shelf">
        {shown.map((s) => (
          <button key={s.id} className="ks-book" onClick={() => setOpen(s)}>
            <span className="ks-book-cover"><img src={ar ? s.cover : s.coverEn ?? s.cover} alt="" loading="lazy" />{read.has(s.id) && <span className="ks-read">⭐</span>}</span>
            <strong>{ar ? s.titleAr : s.titleEn}</strong>
            <small>{ar ? pagesAr(s.pages.length) : `${s.pages.length} pages`}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

/** One book: the cover, the pages, then the lesson and questions — turned like a real book. */
function StoryBook({ story, ar, cats, onClose, onDone }: { story: Story; ar: boolean; cats: Category[]; onClose: () => void; onDone: () => void }) {
  // 0 = the cover, 1..n = the pages, n + 1 = the lesson.
  const [i, setI] = useState(0);
  // The page being turned: on a wide screen the old page lifts around the spine and the new one lands
  // (in the reading direction); on a phone the new page slides in with a slight tilt.
  const [turn, setTurn] = useState<{ from: number; dir: 1 | -1; wide: boolean; id: number } | null>(null);
  const n = story.pages.length;
  const last = n + 1;
  useEffect(() => { if (i === last) onDone(); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const iRef = useRef(i);
  iRef.current = i;
  const go = (d: 1 | -1) => {
    const from = iRef.current, to = Math.max(0, Math.min(last, from + d));
    if (to === from) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTurn(still ? null : { from, dir: d, wide: window.matchMedia?.("(min-width: 900px)").matches ?? false, id: Date.now() });
    setI(to);
  };
  useEffect(() => { if (!turn) return; const t = window.setTimeout(() => setTurn(null), turn.wide ? 760 : 420); return () => window.clearTimeout(t); }, [turn]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(ar ? 1 : -1);
      else if (e.key === "ArrowRight") go(ar ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ar]); // eslint-disable-line react-hooks/exhaustive-deps
  // A swipe turns the page: toward the reading direction is "next".
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s0 = touch.current; touch.current = null;
    if (!s0) return;
    const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    go((dx < 0) !== ar ? 1 : -1);
  };
  // Preload the next two pictures so turning the page is instant.
  useEffect(() => { for (const k of [i, i + 1]) { const src = story.pages[k]?.img; if (src) { const im = new Image(); im.src = src; } } }, [i, story]);
  const cat = cats.find((c) => c.id === story.cat);

  const spread = (k: number, extra = "", style?: React.CSSProperties) => {
    const p = k >= 1 && k <= n ? story.pages[k - 1] : null;
    return (
      <div className={`book-spread ${extra}`} style={style} aria-hidden={extra ? true : undefined}>
        {k === 0 ? (
          <div className="book-cover">
            <img src={ar ? story.cover : story.coverEn ?? story.cover} alt={ar ? story.titleAr : story.titleEn} />
            <div className="book-cover-info">
              <span className="book-cat">{cat ? (ar ? cat.ar : cat.en) : ""}</span>
              <h2>{ar ? story.titleAr : story.titleEn}</h2>
              <p>{ar ? `${pagesAr(n)} · من إعداد مجتمع تلاوة` : `${n} pages · by TilawaSpace`}</p>
              {!extra && <button className="kids-btn" onClick={() => go(1)} autoFocus>{ar ? "ابدأ القراءة" : "Start reading"}</button>}
            </div>
          </div>
        ) : p ? (
          <>
            <figure className="book-picture"><img src={p.img} alt="" /></figure>
            <div className="book-paper">
              <p className="book-text">{ar ? p.ar : p.en}</p>
              <span className="book-pageno">{ar ? `${k} من ${n}` : `${k} / ${n}`}</span>
            </div>
          </>
        ) : (
          <div className="book-paper book-end">
            <h3>{ar ? "العبرة" : "The lesson"}</h3>
            <p className="book-text">{ar ? story.lessonAr : story.lessonEn}</p>
            <h3>{ar ? "لنتحاور" : "Let's talk"}</h3>
            <ol className="book-questions">{story.questions.map((q, j) => <li key={j}>{ar ? q.ar : q.en}</li>)}</ol>
            <p className="book-source">{ar ? "المصدر: " : "Source: "}{ar ? story.sourceAr : story.sourceEn}</p>
            <p className="book-cheer">{ar ? "أحسنت! أتممتَ الكتاب ⭐" : "Well done! You finished the book ⭐"}</p>
          </div>
        )}
      </div>
    );
  };
  // Which half turns: going forward, the half at the end of the reading direction lifts toward its start.
  // Halves are clipped copies of the whole spread, so every layout (cover, page, lesson) turns the same way.
  // The spine sits between the text (1 part) and the picture (1.35 parts): 42.55% from the start side.
  const T = 42.55, P = 100 - T;
  const spine = ar ? `${P}%` : `${T}%`;
  const startHalf = ar ? `inset(0 0 0 ${P}%)` : `inset(0 ${P}% 0 0)`;
  const endHalf = ar ? `inset(0 ${T}% 0 0)` : `inset(0 0 0 ${T}%)`;
  const fwd = turn?.dir === 1;
  const sign = (ar ? -1 : 1) * (fwd ? 1 : -1);

  return (
    <section className="book" dir={ar ? "rtl" : "ltr"} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="book-top">
        <button className="kt-back" onClick={onClose}>{ar ? "→ المكتبة" : "← Library"}</button>
        <span className="book-brand">TilawaSpace · مجتمع تلاوة</span>
      </div>
      <div className={`book-stage ${turn && !turn.wide ? (fwd ? "slide-fwd" : "slide-back") : ""}`} key={turn && !turn.wide ? turn.id : "stage"}>
        {spread(i)}
        {turn?.wide && (
          <div className="book-turn" key={turn.id} style={{ ["--sgn" as string]: sign, ["--spine" as string]: spine }}>
            {/* the old page that stays (until the new one lands on it) */}
            {spread(turn.from, "turn-stay", { clipPath: fwd ? startHalf : endHalf })}
            {/* the old page lifting away around the spine */}
            {spread(turn.from, "turn-lift", { clipPath: fwd ? endHalf : startHalf })}
            {/* the new page landing on the other side */}
            {spread(i, "turn-land", { clipPath: fwd ? startHalf : endHalf })}
          </div>
        )}
      </div>
      {i > 0 && (
        <div className="book-nav">
          <button className="kids-btn secondary" onClick={() => go(-1)}>{ar ? "→ السابق" : "← Back"}</button>
          {/* Dots for short books; a page counter for long ones (they would not fit on a phone). */}
          {last > 8
            ? <span className="book-count">{ar ? `${i} من ${last}` : `${i} / ${last}`}</span>
            : <div className="story-dots" aria-label={ar ? `صفحة ${i} من ${last}` : `Page ${i} of ${last}`}>
                {Array.from({ length: last }, (_, k) => <span key={k} className={k + 1 === i ? "on" : k + 1 < i ? "past" : ""} />)}
              </div>}
          {i === last
            ? <button className="kids-btn" onClick={onClose}>{ar ? "كتاب آخر" : "Another book"}</button>
            : <button className="kids-btn" onClick={() => go(1)} autoFocus>{ar ? "التالي ←" : "Next →"}</button>}
        </div>
      )}
    </section>
  );
}

/** While the library loads: the shelf's own shape (header, categories, covers with titles), shimmering. */
function StoriesSkeleton() {
  return (
    <section className="kids-stories ks-skel" aria-busy="true">
      <div className="kl-head"><span className="sk" style={{ width: 54, height: 54, borderRadius: 16 }} /><div className="ks-skel-lines"><span className="sk" style={{ width: "40%", height: 22 }} /><span className="sk" style={{ width: "70%", height: 14 }} /></div></div>
      <div className="ks-cats">{[70, 120, 130, 140, 170, 150].map((w, i) => <span key={i} className="sk" style={{ width: w, height: 44, borderRadius: 999 }} />)}</div>
      <div className="ks-shelf">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="ks-book">
            <span className="sk ks-skel-cover" />
            <span className="sk" style={{ width: "80%", height: 16 }} />
            <span className="sk" style={{ width: "35%", height: 12 }} />
          </div>
        ))}
      </div>
    </section>
  );
}
