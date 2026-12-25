import { askConfirm } from "./ConfirmDialog";
import { Suspense, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n, type TKey } from "../lib/i18n";
import { isTeacherish, useAuth } from "../lib/auth";
import { Avatar, Spinner } from "./ui";
import { LogoMark } from "./Logo";
import { CookieBanner } from "./CookieBanner";
import { AdhanWatcher } from "./Adhan";
import { NotificationsMenu } from "./NotificationsMenu";
import { Sebha } from "./SebhaIcon";
import { Footer } from "./Footer";
import { Navigate } from "react-router-dom";
import { kidsMode } from "../pages/kids/shared";
import { SuspendedScreen } from "../pages/Suspended";
import { AppBadges } from "./AppBadges";
import { BottomSheet } from "./BottomSheet";
import { ThemeMenu, ThemeSegmented } from "./ThemeMenu";
import { trackPage } from "../lib/firebase";
import { usePushMessages } from "./PushPrompt";
import { useCallback } from "react";
import { Television, Coins, Bed,
  Bell, BookmarkSimple, Briefcase, Buildings, ChalkboardTeacher, Compass, DotsNine, Envelope, Gear,
  GraduationCap, House, Lightbulb, Mosque, ListChecks, HandsPraying, Microphone, ShieldCheck, UserPlus, ChatsCircle, Headphones, Baby, MagnifyingGlass, X, Translate, type Icon,
} from "@phosphor-icons/react";

function Logo() {
  const { t } = useI18n();
  return (
    <Link to="/" className="logo" aria-label={t("appName")}>
      <LogoMark size={36} />
      <span className="logo-text">{t("appName")}</span>
    </Link>
  );
}

type Item = { to: string; icon: Icon; label: TKey; short?: TKey; show?: boolean; end?: boolean; soon?: boolean };

/** Outline icon normally, filled icon when the destination is active (like native apps). */
const NavIcon = ({ icon: I, active, size = 24 }: { icon: Icon; active: boolean; size?: number }) => (
  <I size={size} weight={active ? "fill" : "regular"} aria-hidden className="nav-icon" />
);

export function Layout() {
  const { t, lang, setLang } = useI18n();
  const { user, logout, suspended } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const showSuspended = !!suspended && !["/terms", "/privacy", "/contact"].includes(loc.pathname);
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const chatCounts = useQuery({
    queryKey: ["messages", "unread"],
    queryFn: () => api<{ inbox: number; requests: number }>("/conversations/unread-count"),
    enabled: !!user,
    refetchInterval: 10_000,
  });
  const chatUnread = (chatCounts.data?.inbox ?? 0) + (chatCounts.data?.requests ?? 0);
  const unread = useQuery({
    queryKey: ["unread"],
    queryFn: () => api<{ count: number }>("/notifications/unread-count"),
    enabled: !!user,
    refetchInterval: 15_000,
  });

  // Back/forward returns to where the member was (the feed is still cached); new pages start at the top.
  const navType = useNavigationType();
  useScrollMemory(loc.key, navType === "POP");

  useEffect(() => {
    setMore(false);
    setMenu(false);
    setSearchOpen(false);
    // Anonymous, cookie-less visit counting (staff pages excluded).
    if (!loc.pathname.startsWith("/admin")) api("/analytics/visit", { body: { path: loc.pathname } }).catch(() => {});
    // Firebase Analytics page view (after the page has set its title).
    const id = setTimeout(() => trackPage(loc.pathname), 300);
    return () => clearTimeout(id);
  }, [loc.pathname]);

  // A push that arrives while the site is open is shown as an in-page toast.
  const [pushToast, setPushToast] = useState<{ title: string; body: string; link: string } | null>(null);
  usePushMessages(useCallback((title: string, body: string, link: string) => setPushToast({ title, body, link }), []));
  useEffect(() => {
    if (!pushToast) return;
    const id = setTimeout(() => setPushToast(null), 6000);
    return () => clearTimeout(id);
  }, [pushToast]);

  const items: Item[] = [
    { to: "/", icon: House, label: "nav.home", end: true },
    { to: "/explore", icon: Compass, label: "nav.explore" },
    { to: "/teachers", icon: ChalkboardTeacher, label: "nav.teachers" },
    { to: "/utilities", icon: Mosque, label: "nav.utilities", short: "nav.prayerShort" },
    { to: "/tasks", icon: ListChecks, label: "nav.tasks" },
    { to: "/azkar", icon: HandsPraying, label: "nav.azkar" },
    { to: "/tasbih", icon: Sebha, label: "nav.tasbih" },
    { to: "/sakina", icon: Bed, label: "nav.sakina" },
    { to: "/my-adhan", icon: Microphone, label: "nav.myAdhan", show: !!user },
    { to: "/institutions", icon: Buildings, label: "nav.institutions" },
    { to: "/zakat", icon: Coins, label: "nav.zakat" },
    // The TV version (also to try it on a computer): website menu only.
    { to: "/tv-app", icon: Television, label: "nav.tv" },
    { to: "/opportunities", icon: Lightbulb, label: "nav.opportunities" },
    { to: "/review", icon: Headphones, label: "nav.review", show: !!user },
    { to: "/messages", icon: ChatsCircle, label: "nav.messages", show: !!user },
    { to: "/kids", icon: Baby, label: "nav.kids", show: !!user && user.accountType === "PERSONAL" },
    { to: "/workspace", icon: Briefcase, label: "nav.workspace", show: isTeacherish(user) },
    { to: "/learning", icon: GraduationCap, label: "nav.learning", show: !!user },
    { to: "/saved", icon: BookmarkSimple, label: "nav.saved", show: !!user },
    { to: "/admin", icon: ShieldCheck, label: "nav.admin", show: !!user && user.role !== "USER" },
  ];
  const visible = items.filter((i) => i.show !== false);
  // Page titles for search results and tabs (pages like profiles and posts set their own).
  useEffect(() => {
    const it = items.find((i) => i.to === loc.pathname);
    const extraTitles: Record<string, TKey> = { "/contact": "nav.contact", "/app": "store.title", "/download-apk": "apk.title" };
    const key = it && it.to !== "/" ? it.label : extraTitles[loc.pathname];
    document.title = key ? `${t(key)} · ${t("appName")}` : loc.pathname === "/" ? `${t("appName")} · TilawaSpace — ${t("seo.tagline")}` : document.title;
  }, [loc.pathname, t]); // eslint-disable-line react-hooks/exhaustive-deps
  // Mobile: four primary destinations + a "More" sheet with everything else.
  const primary = visible.slice(0, 4);
  const extra: Item[] = [
    ...visible.slice(4),
    ...(user ? [{ to: "/notifications", icon: Bell, label: "nav.notifications" as TKey }, { to: "/settings", icon: Gear, label: "nav.settings" as TKey }] : []),
    { to: "/contact", icon: Envelope, label: "nav.contact" },
  ];

  // Kids mode lock: while a child is using the device, keep them inside the kids area.
  const lockedChild = user ? kidsMode.get() : null;
  if (lockedChild) return <Navigate to={`/kids/play/${lockedChild}`} replace />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Logo />
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`); }}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("nav.search")} aria-label={t("common.search")} />
          </form>
          <div className="topbar-actions">
            {/* Mobile: search opens a full-width bar; theme & language live in the "More" sheet. */}
            <button className="btn-icon topbar-search-btn" onClick={() => setSearchOpen(!searchOpen)} aria-label={t("common.search")} aria-expanded={searchOpen}>
              {searchOpen ? <X size={22} /> : <MagnifyingGlass size={22} weight="bold" />}
            </button>
            <span className="desktop-only"><ThemeMenu /></span>
            <button className="btn-icon lang desktop-only" onClick={() => setLang(lang === "ar" ? "en" : "ar")} title={t("settings.uiLanguage")}>
              {lang === "ar" ? "EN" : "ع"}
            </button>
            {user ? (
              <>
                <Link to="/messages" className="btn-icon bell" aria-label={t("nav.messages")} title={t("nav.messages")}>
                  <ChatsCircle size={22} weight={loc.pathname.startsWith("/messages") ? "fill" : "regular"} aria-hidden />
                  {chatUnread ? <span className="dot">{chatUnread > 99 ? "99+" : chatUnread}</span> : null}
                </Link>
                <NotificationsMenu unread={unread.data?.count ?? 0} />
                <div className="menu-wrap">
                  <button className="btn-icon" onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu}>
                    <Avatar user={user} size={34} />
                  </button>
                  {menu && (
                    <div className="menu" role="menu">
                      <Link to={`/u/${user.username}`}>{t("nav.profile")}</Link>
                      <Link to="/settings">{t("nav.settings")}</Link>
                      <button onClick={() => void askConfirm({ title: t("nav.logout"), message: t("nav.logoutConfirm"), danger: true, confirmLabel: t("nav.logout") }).then((ok) => { if (ok) { logout(); nav("/"); } })}>{t("nav.logout")}</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">{t("nav.login")}</Link>
                <Link to="/register" className="btn btn-primary btn-sm hide-sm">{t("nav.register")}</Link>
              </>
            )}
          </div>
        </div>
        {searchOpen && (
          <form className="mobile-search" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q.trim())}`); setSearchOpen(false); } }}>
            <MagnifyingGlass size={18} weight="bold" className="muted" aria-hidden />
            <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("nav.search")} aria-label={t("common.search")} />
            <button className="btn btn-primary btn-sm" disabled={!q.trim()}>{t("common.search")}</button>
          </form>
        )}
      </header>
      <div className="topbar-spacer" aria-hidden />
      {user && !user.emailVerified && loc.pathname !== "/verify-email" && (
        <div className="verify-banner">
          <span>✉️ {t("verify.banner")}</span>
          <Link to="/verify-email" className="btn btn-primary btn-sm">{t("verify.bannerCta")}</Link>
        </div>
      )}
      <div className="shell">
        <nav className="sidenav" aria-label="Main">
          {visible.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className="sidenav-link">
              {({ isActive }) => (
                <>
                  <span className="ico"><NavIcon icon={i.icon} active={isActive} size={22} /></span>
                  <span className="lbl">{t(i.label)}{i.soon && <span className="soon-chip">{t("store.soonBadge")}</span>}</span>
                </>
              )}
            </NavLink>
          ))}
          <NavLink to="/contact" className="sidenav-link">
            {({ isActive }) => (
              <>
                <span className="ico"><NavIcon icon={Envelope} active={isActive} size={22} /></span>
                <span className="lbl">{t("nav.contact")}</span>
              </>
            )}
          </NavLink>
          <p className="sidenav-foot muted small">{t("footer.mission")}</p>
        </nav>
        <main className="main">
          {showSuspended ? <SuspendedScreen info={suspended!} /> : <Suspense fallback={<Spinner kind={/^\/(app|download-apk)\/?$/.test(loc.pathname) ? "download" : "page"} />}><Outlet /></Suspense>}
        </main>
      </div>
      {!loc.pathname.startsWith("/messages") && <Footer />}
      <CookieBanner />
      <AdhanWatcher />
      {pushToast && (
        <Link to={pushToast.link.startsWith("/") ? pushToast.link : "/notifications"} className="push-toast" role="status" onClick={() => setPushToast(null)}>
          <Bell size={20} weight="fill" aria-hidden />
          <span><strong>{pushToast.title}</strong><span className="small">{pushToast.body}</span></span>
        </Link>
      )}
      {more && (
        <BottomSheet onClose={() => setMore(false)} label={t("nav.more")}>
            <div className="sheet-grid">
              {extra.map((i) => (
                <NavLink key={i.to} to={i.to} className="sheet-link">
                  {({ isActive }) => (
                    <>
                      <span className="sheet-ico"><NavIcon icon={i.icon} active={isActive} size={26} /></span>
                      <span>{t(i.label)}{i.soon && <span className="soon-chip">{t("store.soonBadge")}</span>}</span>
                    </>
                  )}
                </NavLink>
              ))}
              {!user && (
                <NavLink to="/register" className="sheet-link">
                  <span className="sheet-ico"><UserPlus size={26} aria-hidden /></span>
                  <span>{t("nav.register")}</span>
                </NavLink>
              )}
            </div>
            <div className="sheet-prefs">
              <ThemeSegmented />
              <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
                <Translate size={16} /> {lang === "ar" ? "English" : "العربية"}
              </button>
            </div>
            <div className="sheet-apps"><AppBadges variant="compact" /></div>
        </BottomSheet>
      )}
      <nav className="bottomnav" aria-label="Mobile">
        {primary.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="bottomnav-link">
            {({ isActive }) => (
              <>
                <NavIcon icon={i.icon} active={isActive} />
                <span>{t(i.short ?? i.label)}</span>
              </>
            )}
          </NavLink>
        ))}
        {(() => {
          const moreActive = more || extra.some((i) => loc.pathname.startsWith(i.to));
          return (
            <button className={`bottomnav-link ${moreActive ? "active" : ""}`} onClick={() => setMore(!more)} aria-expanded={more}>
              <NavIcon icon={DotsNine} active={moreActive} />
              <span>{t("nav.more")}</span>
            </button>
          );
        })()}
      </nav>
    </div>
  );
}

export function TwoCol({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="twocol">
      <div className="twocol-main">{children}</div>
      <aside className="twocol-aside">{aside}</aside>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    // Back to this page after signing in (e.g. tilawaspace.com/tv?code=… scanned from a TV).
    if (!loading && !user) nav(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`, { replace: true });
  }, [loading, user, nav]);
  if (loading || !user) return null;
  return <>{children}</>;
}

/** Remember the scroll position of each history entry and restore it on back/forward. */
const scrollMemory = new Map<string, number>();
function useScrollMemory(key: string, restore: boolean) {
  useLayoutEffect(() => {
    const target = restore ? scrollMemory.get(key) ?? 0 : 0;
    window.scrollTo(0, target);
    // Content may still be rendering: retry briefly until the page is tall enough.
    let tries = 0;
    const id = target > 0 ? window.setInterval(() => {
      if (Math.abs(window.scrollY - target) < 4 || ++tries > 20) return window.clearInterval(id);
      if (document.documentElement.scrollHeight >= target + window.innerHeight) window.scrollTo(0, target);
    }, 50) : 0;
    const save = () => scrollMemory.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    // No save on cleanup: by then the next page is on screen and the position may be clamped.
    return () => { window.clearInterval(id); window.removeEventListener("scroll", save); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
