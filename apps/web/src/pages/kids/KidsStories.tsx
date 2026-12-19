import { useEffect, useState } from "react";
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
  if (isLoading) return <div className="ks-loading"><span className="tv-spinner" /></div>;
  if (isError || !data) return <div className="ks-loading"><p>{ar ? "تعذّر تحميل القصص" : "Couldn't load the stories"}</p><button className="kids-btn" onClick={() => refetch()}>{ar ? "إعادة المحاولة" : "Try again"}</button></div>;

  const shown = data.stories.filter((s) => cat === "all" || s.cat === cat);
  return (
    <section className="kids-stories">
      <div className="kl-head">
        <span className="kl-ico">📚</span>
        <div>
          <h2>{ar ? "مكتبة القصص" : "The story library"}</h2>
          <p>{ar ? `${data.stories.length} كتابًا مصوّرًا من القرآن والسنّة وأخلاق المسلم الصغير` : `${data.stories.length} illustrated books from the Quran, the Sunnah and good manners`} · {ar ? `قرأتَ ${read.size}` : `${read.size} read`} ⭐</p>
        </div>
      </div>
      <div className="ks-cats" role="tablist">
        <button role="tab" aria-selected={cat === "all"} className={cat === "all" ? "on" : ""} onClick={() => setCat("all")}>{ar ? "الكل" : "All"}</button>
        {data.categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? "on" : ""} onClick={() => setCat(c.id)}>{ar ? c.ar : c.en}</button>
        ))}
      </div>
      <div className="ks-shelf">
        {shown.map((s) => (
          <button key={s.id} className="ks-book" onClick={() => setOpen(s)}>
            <span className="ks-book-cover"><img src={ar ? s.cover : s.coverEn ?? s.cover} alt="" loading="lazy" />{read.has(s.id) && <span className="ks-read">⭐</span>}</span>
            <strong>{ar ? s.titleAr : s.titleEn}</strong>
            <small>{ar ? `${s.pages.length} صفحات` : `${s.pages.length} pages`}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

/** One book: the cover, the pages, then the lesson and questions. */
function StoryBook({ story, ar, cats, onClose, onDone }: { story: Story; ar: boolean; cats: Category[]; onClose: () => void; onDone: () => void }) {
  // 0 = the cover, 1..n = the pages, n + 1 = the lesson.
  const [i, setI] = useState(0);
  const n = story.pages.length;
  const last = n + 1;
  useEffect(() => { if (i === last) onDone(); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d: number) => setI((k) => Math.max(0, Math.min(last, k + d)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(ar ? 1 : -1);
      else if (e.key === "ArrowRight") go(ar ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ar]); // eslint-disable-line react-hooks/exhaustive-deps
  // Preload the next picture so turning the page is instant.
  useEffect(() => { const next = story.pages[i]?.img; if (next) { const im = new Image(); im.src = next; } }, [i, story]);
  const cat = cats.find((c) => c.id === story.cat);
  const p = i >= 1 && i <= n ? story.pages[i - 1] : null;

  return (
    <section className="book" dir={ar ? "rtl" : "ltr"}>
      <div className="book-top">
        <button className="kt-back" onClick={onClose}>{ar ? "→ المكتبة" : "← Library"}</button>
        <span className="book-brand">TilawaSpace · مجتمع تلاوة</span>
      </div>
      <div className="book-spread" key={i}>
        {i === 0 ? (
          <div className="book-cover">
            <img src={ar ? story.cover : story.coverEn ?? story.cover} alt={ar ? story.titleAr : story.titleEn} />
            <div className="book-cover-info">
              <span className="book-cat">{cat ? (ar ? cat.ar : cat.en) : ""}</span>
              <h2>{ar ? story.titleAr : story.titleEn}</h2>
              <p>{ar ? `${n} صفحات · من إعداد مجتمع تلاوة` : `${n} pages · by TilawaSpace`}</p>
              <button className="kids-btn" onClick={() => go(1)} autoFocus>{ar ? "ابدأ القراءة 📖" : "Start reading 📖"}</button>
            </div>
          </div>
        ) : p ? (
          <>
            <figure className="book-picture"><img src={p.img} alt="" /></figure>
            <div className="book-paper">
              <p className="book-text">{ar ? p.ar : p.en}</p>
              <span className="book-pageno">{ar ? `${i} / ${n}` : `${i} / ${n}`}</span>
            </div>
          </>
        ) : (
          <div className="book-paper book-end">
            <h3>{ar ? "💡 العبرة" : "💡 The lesson"}</h3>
            <p className="book-text">{ar ? story.lessonAr : story.lessonEn}</p>
            <h3>{ar ? "🗨️ لنتحاور" : "🗨️ Let's talk"}</h3>
            <ol className="book-questions">{story.questions.map((q, k) => <li key={k}>{ar ? q.ar : q.en}</li>)}</ol>
            <p className="book-source">📖 {ar ? story.sourceAr : story.sourceEn}</p>
            <p className="book-cheer">{ar ? "أحسنت! أتممتَ الكتاب ⭐" : "Well done! You finished the book ⭐"}</p>
          </div>
        )}
      </div>
      {i > 0 && (
        <div className="book-nav">
          <button className="kids-btn secondary" onClick={() => go(-1)}>{ar ? "→ السابق" : "← Back"}</button>
          <div className="story-dots" aria-label={ar ? `صفحة ${i} من ${last}` : `Page ${i} of ${last}`}>
            {Array.from({ length: last }, (_, k) => <span key={k} className={k + 1 === i ? "on" : k + 1 < i ? "past" : ""} />)}
          </div>
          {i === last
            ? <button className="kids-btn" onClick={onClose}>{ar ? "كتاب آخر 📚" : "Another book 📚"}</button>
            : <button className="kids-btn" onClick={() => go(1)} autoFocus>{ar ? "التالي ←" : "Next →"}</button>}
        </div>
      )}
    </section>
  );
}
