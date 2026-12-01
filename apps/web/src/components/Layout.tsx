import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n, type TKey } from "../lib/i18n";
import { isTeacherish, useAuth } from "../lib/auth";
import { Avatar } from "./ui";

function Logo() {
  const { t } = useI18n();
  return (
    <Link to="/" className="logo">
      <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden>
        <rect width="64" height="64" rx="14" fill="var(--brand)" />
        <path d="M32 12l5.6 8.4L47 17l-3.4 9.4L52 32l-8.4 5.6L47 47l-9.4-3.4L32 52l-5.6-8.4L17 47l3.4-9.4L12 32l8.4-5.6L17 17l9.4 3.4z" fill="none" stroke="var(--gold)" strokeWidth="2.5" />
        <path d="M22 36c4 4 16 4 20 0M24 30h16" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
      <span className="logo-text">{t("appName")}</span>
    </Link>
  );
}

export function Layout() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const unread = useQuery({
    queryKey: ["unread"],
    queryFn: () => api<{ count: number }>("/notifications/unread-count"),
    enabled: !!user,
    refetchInterval: 30_000,
  });

  const items: Array<{ to: string; icon: string; label: TKey; show?: boolean; end?: boolean }> = [
    { to: "/", icon: "🏠", label: "nav.home", end: true },
    { to: "/explore", icon: "🧭", label: "nav.explore" },
    { to: "/teachers", icon: "👳", label: "nav.teachers" },
    { to: "/institutions", icon: "🕌", label: "nav.institutions" },
    { to: "/opportunities", icon: "📚", label: "nav.opportunities" },
    { to: "/utilities", icon: "🕋", label: "nav.utilities" },
    { to: "/workspace", icon: "🗂", label: "nav.workspace", show: isTeacherish(user) },
    { to: "/learning", icon: "🎓", label: "nav.learning", show: !!user },
    { to: "/saved", icon: "🔖", label: "nav.saved", show: !!user },
    { to: "/admin", icon: "🛡", label: "nav.admin", show: !!user && user.role !== "USER" },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Logo />
          <form className="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`); }}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("nav.search")} aria-label={t("common.search")} />
          </form>
          <div className="topbar-actions">
            <button className="btn-icon lang" onClick={() => setLang(lang === "ar" ? "en" : "ar")} title={t("settings.uiLanguage")}>
              {lang === "ar" ? "EN" : "ع"}
            </button>
            {user ? (
              <>
                <Link to="/notifications" className="btn-icon bell" aria-label={t("nav.notifications")}>
                  🔔{unread.data?.count ? <span className="dot">{unread.data.count > 99 ? "99+" : unread.data.count}</span> : null}
                </Link>
                <div className="menu-wrap">
                  <button className="btn-icon" onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu}>
                    <Avatar user={user} size={34} />
                  </button>
                  {menu && (
                    <div className="menu" role="menu" onClick={() => setMenu(false)}>
                      <Link to={`/u/${user.username}`}>{t("nav.profile")}</Link>
                      {items.filter((i) => i.show !== false).slice(5).map((i) => (
                        <Link key={i.to} to={i.to} className="mobile-only">{i.icon} {t(i.label)}</Link>
                      ))}
                      <Link to="/settings">{t("nav.settings")}</Link>
                      <button onClick={() => { logout(); nav("/"); }}>{t("nav.logout")}</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">{t("nav.login")}</Link>
                <Link to="/register" className="btn btn-primary hide-sm">{t("nav.register")}</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="shell">
        <nav className="sidenav" aria-label="Main">
          {items.filter((i) => i.show !== false).map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className="sidenav-link">
              <span className="ico" aria-hidden>{i.icon}</span>
              <span className="lbl">{t(i.label)}</span>
            </NavLink>
          ))}
          <p className="sidenav-foot muted small">{t("footer.mission")}</p>
        </nav>
        <main className="main">
          <Outlet />
        </main>
      </div>
      <nav className="bottomnav" aria-label="Mobile">
        {items.filter((i) => i.show !== false).slice(0, 5).map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="bottomnav-link">
            <span aria-hidden>{i.icon}</span>
            <span>{t(i.label)}</span>
          </NavLink>
        ))}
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
  if (loading) return null;
  if (!user) {
    setTimeout(() => nav("/login", { replace: true }));
    return null;
  }
  return <>{children}</>;
}
