import { useEffect, useRef, useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useI18n } from "../../lib/i18n";
import { startTv } from "../../lib/tv";
import { Avatar } from "../../components/ui";
import { ChildAvatar, useChildren } from "../kids/shared";
import { KidsListen } from "../kids/KidsListen";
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
  return <button className="tv-pill" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>🌐 {lang === "ar" ? "English" : "العربية"}</button>;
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
    <main className="tv-who">
      <div className="tv-top"><span className="tv-brand">{ar ? "مجتمع تلاوة" : "TilawaSpace"}</span><LangButton /></div>
      <h1>{ar ? "مَن يستخدم مجتمع تلاوة الآن؟" : "Who's using TilawaSpace?"}</h1>
      {!ready ? <div className="tv-spinner" aria-label="…" /> : (
        <div className="tv-profiles">
          {user && (
            <button ref={focusId === "me" ? first : undefined} className="tv-profile" onClick={() => pick("me", "/tv-app/home")}>
              <span className="tv-profile-pic"><Avatar user={user} size={150} /></span>
              <strong>{user.displayName}</strong>
            </button>
          )}
          {children.map((c) => (
            <button key={c.id} ref={focusId === c.id ? first : undefined} className="tv-profile" onClick={() => pick(c.id, `/kids/play/${c.id}`)}>
              <span className="tv-profile-pic"><ChildAvatar child={c} size={150} /></span>
              <strong>{c.name}</strong>
            </button>
          ))}
          <button ref={focusId === "guest" ? first : undefined} className="tv-profile" onClick={() => pick("guest", "/tv-app/home")}>
            <span className="tv-profile-pic tv-pic-guest"><span className="tv-emoji">📖</span></span>
            <strong>{ar ? "ضيف" : "Guest"}</strong>
            <small>{ar ? "المصحف المعلّم والقرآن" : "Teaching mushaf & Quran"}</small>
          </button>
          {!user && (
            <button className="tv-profile" onClick={() => nav("/tv-app/signin")}>
              <span className="tv-profile-pic tv-pic-signin"><span className="tv-emoji">📱</span></span>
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
  return (
    <main className="tv-home">
      <div className="tv-top">
        <span className="tv-brand">{ar ? "مجتمع تلاوة" : "TilawaSpace"}</span>
        <span className="tv-hello">{user ? (ar ? `مرحبًا، ${user.displayName}` : `Hi, ${user.displayName}`) : ""}</span>
        <Link className="tv-pill" to="/tv-app">👥 {user ? (ar ? "تبديل المستخدم" : "Switch user") : (ar ? "المستخدمون" : "Profiles")}</Link>
        <LangButton />
      </div>
      <div className="tv-cards">
        <Link ref={first} to="/tv-app/teacher" className="tv-card tv-card-big" style={{ background: "#0f5f4a" }}>
          <span className="tv-card-ico">📖</span>
          <strong>{ar ? "المصحف المعلّم" : "Teaching mushaf"}</strong>
          <small>{ar ? "الشيخ يقرأ والأطفال يردّدون خلفه — اختر الشيخ والسورة" : "The sheikh reads, children repeat — pick the sheikh and the surah"}</small>
        </Link>
        <div className="tv-cards-side">
          {/* A guest signs in first (kids mode belongs to an account). */}
          <Link to={user ? "/tv-app" : "/tv-app/signin"} className="tv-card" style={{ background: "#e8a33a" }}>
            <span className="tv-card-ico">🎮</span>
            <strong>{ar ? "وضع الأطفال" : "Kids mode"}</strong>
            <small>{user ? (ar ? "اختر طفلك" : "Pick your child") : (ar ? "سجّل الدخول بالـ QR لألعاب أطفالك ونجومهم" : "Sign in with a QR for your children's games and stars")}</small>
          </Link>
          <div className="tv-cards-row">
            <Link to="/prayer-times" className="tv-card" style={{ background: "#3e8e7e" }}><span className="tv-card-ico">🕌</span><strong>{ar ? "مواقيت الصلاة" : "Prayer times"}</strong></Link>
            <Link to="/quran" className="tv-card" style={{ background: "#5b7fd6" }}><span className="tv-card-ico">🎧</span><strong>{ar ? "القرآن الكريم" : "The Quran"}</strong></Link>
          </div>
        </div>
      </div>
      <p className="tv-hint">{ar ? "استخدم أسهم الريموت للتنقل وزر OK للاختيار" : "Use the remote's arrows to move and OK to choose"}</p>
    </main>
  );
}

function TvTeacher() {
  const { data: surahs } = useSurahs();
  return (
    <main className="tv-teacher kids-app">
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
    <main className="tv-signin">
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
