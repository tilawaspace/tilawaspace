import { useEffect, useRef, useState } from "react";
import { KidIcon } from "../kids/KidIcon";
import { DeviceMobile, Globe, Users } from "@phosphor-icons/react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useI18n } from "../../lib/i18n";
import { startTv } from "../../lib/tv";
import { Avatar } from "../../components/ui";
import { ChildAvatar, kidsMode, useChildren } from "../kids/shared";
import { KidsListen } from "../kids/KidsListen";
import { KidsStories } from "../kids/KidsStories";
import { useSurahs } from "../../lib/quran";

/**
 * TilawaSpace on a TV (LG webOS, Samsung Tizen, a TV browser): the same choices as the Android TV app —
 * "Who's using?", the teaching mushaf, kids mode, sign in with a QR from the phone — made for a remote.
 */
export function TvApp() {
  useEffect(() => { startTv(); }, []);
  return (
    <div className="tvapp">
      <Routes>
        <Route index element={<WhoIsUsing />} />
        <Route path="home" element={<TvHome />} />
        <Route path="teacher" element={<TvTeacher />} />
        <Route path="stories" element={<TvStories />} />
        <Route path="signin" element={<TvSignIn />} />
      </Routes>
    </div>
  );
}

const LAST = "tilawa.tv.lastProfile";
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

/** Focus the element once it exists (the remote needs a starting point). */
function useAutoFocus<T extends HTMLElement>(ready = true) {
  const ref = useRef<T>(null);
  useEffect(() => { if (ready) setTimeout(() => ref.current?.focus(), 60); }, [ready]);
  return ref;
}

function LangButton() {
  const { lang, setLang } = useI18n();
  return <button className="tv-pill" onClick={() => setLang(lang === "ar" ? "en" : "ar")}><Globe size={22} weight="bold" /> {lang === "ar" ? "English" : "العربية"}</button>;
}

function WhoIsUsing() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { user, loading } = useAuth();
  const kids = useChildren();
  const nav = useNavigate();
  const last = store.get(LAST);
  const ready = !loading && (!user || !kids.isLoading);
  const first = useAutoFocus<HTMLButtonElement>(ready);
  const pick = (id: string, to: string) => { store.set(LAST, id); nav(to); };
  const children = user ? kids.data?.children ?? [] : [];
  const focusId = last && (last === "me" || last === "guest" || children.some((c) => c.id === last)) ? last : user ? "me" : "guest";

  return (
    <main className="tv-screen tv-who">
      <TvTop><LangButton /></TvTop>
      <h1>{ar ? "مَن يستخدم مجتمع تلاوة الآن؟" : "Who's using TilawaSpace?"}</h1>
      {!ready ? (
        // While the profiles load: the same row of profile circles and names, shimmering.
        <div className="tv-profiles tv-who-skel" aria-busy="true">
          {[0, 1, 2].map((k) => (
            <span key={k} className="tv-profile"><span className="tv-profile-pic sk" /><span className="sk tv-skel-name" style={{ borderRadius: 999 }} /></span>
          ))}
        </div>
      ) : (
        <div className="tv-profiles">
          {user && (
            <button ref={focusId === "me" ? first : undefined} className="tv-profile" onClick={() => pick("me", "/tv-app/home")}>
              <span className="tv-profile-pic"><Avatar user={user} size={150} /></span>
              <strong>{user.displayName}</strong>
            </button>
          )}
          {children.map((c) => (
            <button key={c.id} ref={focusId === c.id ? first : undefined} className="tv-profile" onClick={() => { kidsMode.setFromTv(); pick(c.id, `/kids/play/${c.id}`); }}>
              <span className="tv-profile-pic"><ChildAvatar child={c} size={150} /></span>
              <strong>{c.name}</strong>
            </button>
          ))}
          <button ref={focusId === "guest" ? first : undefined} className="tv-profile" onClick={() => pick("guest", "/tv-app/home")}>
            <span className="tv-profile-pic tv-pic-guest"><GuestAvatar /></span>
            <strong>{ar ? "ضيف" : "Guest"}</strong>
            <small>{ar ? "المصحف المعلّم والقرآن" : "Teaching mushaf & Quran"}</small>
          </button>
          {!user && (
            <button className="tv-profile" onClick={() => nav("/tv-app/signin")}>
              <span className="tv-profile-pic tv-pic-signin"><DeviceMobile size={72} weight="fill" /></span>
              <strong>{ar ? "تسجيل الدخول" : "Sign in"}</strong>
              <small>{ar ? "بالـ QR من هاتفك" : "With a QR from your phone"}</small>
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function TvHome() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { user } = useAuth();
  const first = useAutoFocus<HTMLAnchorElement>();
  const greet = ar ? "السلام عليكم" : "Assalamu alaikum";
  const cards = [
    { to: "/tv-app/teacher", cls: "tv-c-teacher", ico: "mushaf", t: ar ? "المصحف المعلّم" : "Teaching mushaf", s: ar ? "الشيخ يقرأ والأطفال يردّدون خلفه" : "The sheikh reads, children repeat after him" },
    { to: "/tv-app/stories", cls: "tv-c-stories", ico: "stories", t: ar ? "قصص وعِبَر" : "Stories", s: ar ? "قصص الأنبياء والسيرة للأطفال" : "Prophets and the Prophet's life for children" },
    // A guest signs in first (kids mode belongs to an account).
    { to: user ? "/tv-app" : "/tv-app/signin", cls: "tv-c-kids", ico: "kid", t: ar ? "وضع الأطفال" : "Kids mode", s: user ? (ar ? "ألعاب وقصص ونجوم لطفلك" : "Games, stories and stars") : (ar ? "سجّل الدخول بالـ QR أولًا" : "Sign in with a QR first") },
    { to: "/quran", cls: "tv-c-quran", ico: "listen", t: ar ? "القرآن الكريم" : "The Quran", s: ar ? "المصحف بأصوات كبار القرّاء" : "The mushaf with renowned reciters" },
    { to: "/prayer-times", cls: "tv-c-prayer", ico: "seerah", t: ar ? "مواقيت الصلاة" : "Prayer times", s: ar ? "الصلاة القادمة والأذان" : "The next prayer and the adhan" },
    { to: "/sakina", cls: "tv-c-sakina", ico: "sakina", t: ar ? "السكينة" : "Sakina", s: ar ? "آيات وتلاوة هادئة مع مشاهد طبيعة" : "Calm Quran with nature scenes" },
  ];
  return (
    <main className="tv-screen tv-home">
      <TvTop>
        <Link className="tv-pill" to="/tv-app"><Users size={22} weight="bold" /> {user ? (ar ? "تبديل المستخدم" : "Switch user") : (ar ? "المستخدمون" : "Profiles")}</Link>
        <LangButton />
      </TvTop>
      <header className="tv-hero">
        <p>{greet}{user ? (ar ? `، ${user.displayName}` : `, ${user.displayName}`) : ""}</p>
        <h1>{ar ? "ماذا تريد أن تفعل اليوم؟" : "What would you like to do today?"}</h1>
      </header>
      <nav className="tv-tiles">
        {cards.map((c, i) => (
          <Link key={c.to + i} ref={i === 0 ? first : undefined} to={c.to} className={`tv-tile ${c.cls}`}>
            <KidIcon name={c.ico} size={96} className="tv-tile-ico" />
            <strong>{c.t}</strong>
            <small>{c.s}</small>
          </Link>
        ))}
      </nav>
      <TvHint />
    </main>
  );
}

/** The top bar every TV page shares: the app's mark and name, then the page's buttons. */
function TvTop({ children }: { children?: React.ReactNode }) {
  const { lang } = useI18n();
  return (
    <div className="tv-top">
      <span className="tv-brand"><img src="/icons/icon-192.png" alt="" /><span className="tv-brand-text">{lang === "ar" ? "مجتمع تلاوة" : "TilawaSpace"}</span></span>
      {children}
    </div>
  );
}

function TvHint() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  return (
    <p className="tv-hint">
      <span className="tv-key">◀ ▶ ▲ ▼</span> {ar ? "للتنقل" : "to move"}
      <span className="tv-key">OK</span> {ar ? "للاختيار" : "to choose"}
      <span className="tv-key">↩</span> {ar ? "للرجوع" : "to go back"}
    </p>
  );
}

function TvStories() {
  const { lang } = useI18n();
  return (
    <main className="tv-screen tv-teacher tv-stories kids-app">
      <TvTop><Link className="tv-pill" to="/tv-app/home">{lang === "ar" ? "→ الرئيسية" : "← Home"}</Link></TvTop>
      <div className="kids-listen"><KidsStories childId="tv-guest" /></div>
    </main>
  );
}

function TvTeacher() {
  const { data: surahs } = useSurahs();
  const { lang } = useI18n();
  return (
    <main className="tv-screen tv-teacher kids-app">
      <TvTop><Link className="tv-pill" to="/tv-app/home">{lang === "ar" ? "→ الرئيسية" : "← Home"}</Link></TvTop>
      {surahs ? <KidsListen surahs={surahs} mine={new Set()} childId="tv-guest" /> : <div className="tv-spinner" />}
    </main>
  );
}

interface Pairing { code: string; deviceToken: string; expiresIn: number; interval: number; link?: string; qr?: string[] | null }

/** Signing in on the TV with the phone: scan the QR (or type the code at tilawaspace.com/tv). */
function TvSignIn() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { login } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState<Pairing | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const retry = useAutoFocus<HTMLButtonElement>(failed);

  useEffect(() => {
    let stop = false;
    (async () => {
      setFailed(false);
      let pairing: Pairing;
      try { pairing = await api<Pairing>("/auth/tv/start", { method: "POST" }); } catch { setFailed(true); return; }
      if (stop) return;
      setP(pairing);
      const until = Date.now() + pairing.expiresIn * 1000;
      while (!stop && Date.now() < until) {
        await new Promise((r) => setTimeout(r, Math.max(2, pairing.interval) * 1000));
        if (stop) return;
        try {
          const r = await api<{ status: string; token?: string }>("/auth/tv/poll", { body: { deviceToken: pairing.deviceToken } });
          if (r.status === "approved" && r.token) { await login(r.token); nav("/tv-app", { replace: true }); return; }
          if (r.status === "expired") break;
        } catch { /* keep asking */ }
      }
      if (!stop) setRound((n) => n + 1);
    })();
    return () => { stop = true; };
  }, [round, login, nav]);

  return (
    <main className="tv-screen tv-signin">
      <TvTop><Link className="tv-pill" to="/tv-app">{ar ? "→ رجوع" : "← Back"}</Link></TvTop>
      <div className="tv-signin-body">
      <div className="tv-signin-text">
        <h1>{ar ? "سجّل الدخول من هاتفك" : "Sign in with your phone"}</h1>
        <ol>
          <li>{ar ? "وجّه كاميرا هاتفك إلى الرمز" : "Point your phone's camera at the code"}</li>
          <li>{ar ? "اضغط «تسجيل الدخول على التلفزيون»" : "Tap “Sign in the TV”"}</li>
        </ol>
        <p>{ar ? <>أو افتح <b dir="ltr">tilawaspace.com/tv</b> واكتب الرمز</> : <>Or open <b>tilawaspace.com/tv</b> and type the code</>}</p>
        <div className="tv-signin-actions">
          {/* Typing on the TV's on-screen keyboard also works (and suits store reviewers without a phone at hand). */}
          <Link className="tv-pill" to="/login?next=%2Ftv-app">{ar ? "أو بالبريد الإلكتروني وكلمة المرور" : "Or with email and password"}</Link>
          {failed && <button ref={retry} className="tv-pill tv-pill-gold" onClick={() => setRound((n) => n + 1)}>{ar ? "إعادة المحاولة" : "Try again"}</button>}
        </div>
      </div>
      <div className="tv-qr-card">
        {p?.qr ? <QrSvg rows={p.qr} /> : <div className="tv-qr-empty">{failed ? "—" : <span className="tv-spinner" />}</div>}
        <div className="tv-code" dir="ltr">{p?.code ?? " "}</div>
        <small className={failed ? "tv-err" : undefined}>
          {failed ? (ar ? "تعذّر الاتصال — تأكد من الإنترنت" : "Couldn't connect — check the internet") : (ar ? "يتجدّد الرمز وحده كل ١٠ دقائق" : "The code renews itself every 10 minutes")}
        </small>
      </div>
      </div>
    </main>
  );
}

function QrSvg({ rows }: { rows: string[] }) {
  const n = rows.length;
  const q = 2;
  let d = "";
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === "1") d += `M${x + q} ${y + q}h1v1h-1z`; });
  return (
    <svg className="tv-qr" viewBox={`0 0 ${n + q * 2} ${n + q * 2}`} shapeRendering="crispEdges" role="img" aria-label="QR">
      <rect width="100%" height="100%" fill="#fff" />
      <path d={d} fill="#10231c" />
    </svg>
  );
}

/** The guest profile: a faceless figure (anyone in the family) with an open mushaf — no account needed. */
function GuestAvatar() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden>
      <defs>
        <linearGradient id="ga-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3c65a" /><stop offset="1" stopColor="#d9962e" /></linearGradient>
        <linearGradient id="ga-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#f1e3c4" /></linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#ga-bg)" />
      <path d="M8 34C20 14 40 6 60 6s40 8 52 28C96 24 78 20 60 20S24 24 8 34z" fill="#fff" opacity=".22" />
      <circle cx="60" cy="46" r="19" fill="url(#ga-body)" />
      <path d="M22 120c0-26 17-44 38-44s38 18 38 44z" fill="url(#ga-body)" />
      <g transform="translate(60 98)">
        <path d="M0-12C-8-18-18-19-28-17v20C-18 1-8 2 0 8z" fill="#0f6f52" />
        <path d="M0-12C8-18 18-19 28-17v20C18 1 8 2 0 8z" fill="#11805e" />
        <path d="M0-12V8" stroke="#e2b54e" strokeWidth="2.5" />
        <path d="M-22-10c5-1 11 0 16 2M-22-4c5-1 11 0 16 2M6-8c5-2 11-3 16-2M6-2c5-2 11-3 16-2" stroke="#bfe8d4" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
