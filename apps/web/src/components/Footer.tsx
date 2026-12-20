import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { siFacebook, siInstagram, siTelegram, siTiktok, siWhatsapp, siX, siYoutube } from "simple-icons";
import { useI18n } from "../lib/i18n";
import { LogoMark } from "./Logo";
import { AppBadges } from "./AppBadges";
import { useSiteSettings } from "../lib/site";

const SOCIAL = [
  { key: "x", icon: siX, label: "X (Twitter)" },
  { key: "facebook", icon: siFacebook, label: "Facebook" },
  { key: "instagram", icon: siInstagram, label: "Instagram" },
  { key: "youtube", icon: siYoutube, label: "YouTube" },
  { key: "tiktok", icon: siTiktok, label: "TikTok" },
  { key: "telegram", icon: siTelegram, label: "Telegram" },
  { key: "whatsapp", icon: siWhatsapp, label: "WhatsApp" },
] as const;

/** Social links managed from the admin dashboard; accounts without a link are hidden. */
export function SocialLinks() {
  const { links } = useSiteSettings();
  if (!links) return null;
  const available = SOCIAL.filter((s) => links.social[s.key]);
  if (!available.length) return null;
  return (
    <div className="social">
      {available.map((s) => (
        <a key={s.key} href={links.social[s.key]} aria-label={s.label} title={s.label} target="_blank" rel="noreferrer noopener">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d={s.icon.path} fill="currentColor" /></svg>
        </a>
      ))}
    </div>
  );
}

export function Footer() {
  const { t, lang } = useI18n();
  const L = (a: string, e: string) => (lang === "ar" ? a : e);
  const [open, setOpen] = useState(false);
  const footerRef = useRef<HTMLElement>(null);
  return (
    <footer className="footer" ref={footerRef}>
      <button className="footer-toggle" onClick={() => setOpen((v) => { if (!v) setTimeout(() => footerRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 80); return !v; })} aria-expanded={open}>
        <LogoMark size={24} />
        <span>{t("appName")}</span>
        <svg className={`footer-chevron ${open ? "open" : ""}`} width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className={`footer-body ${open ? "footer-open" : ""}`}>
        <div>
          <div className="footer-inner">
            <div className="footer-brand">
              <Link to="/" className="logo"><LogoMark size={40} /><span>{t("appName")}</span></Link>
              <p className="footer-tagline">{t("tagline")}</p>
              <AppBadges variant="links" />
            </div>
            <nav className="footer-col" aria-label={t("footer.platform")}>
              <h4>{t("footer.platform")}</h4>
              <Link to="/explore">{t("nav.explore")}</Link>
              <Link to="/teachers">{t("nav.teachers")}</Link>
              <Link to="/institutions">{t("nav.institutions")}</Link>
              <Link to="/opportunities">{t("nav.opportunities")}</Link>
              <Link to="/utilities">{t("nav.utilities")}</Link>
            </nav>
            <nav className="footer-col" aria-label={L("أدوات إسلامية", "Islamic tools")}>
              <h4>{L("أدوات إسلامية", "Islamic tools")}</h4>
              <Link to="/quran/1">{L("المصحف الكريم", "The Holy Quran")}</Link>
              <Link to="/utilities">{L("مواقيت الصلاة", "Prayer times")}</Link>
              <Link to="/prayer-times">{L("مواقيت الصلاة في المدن", "Prayer times by city")}</Link>
              <Link to="/qibla">{L("اتجاه القبلة", "Qibla direction")}</Link>
              <Link to="/azkar">{L("الأذكار", "Adhkar")}</Link>
              <Link to="/tasbih">{L("السبحة الإلكترونية", "Tasbih counter")}</Link>
              <Link to="/zakat">{L("حاسبة الزكاة", "Zakat calculator")}</Link>
              <Link to="/tasks">{L("مهامي اليومية", "Daily tasks")}</Link>
            </nav>
            <nav className="footer-col" aria-label={t("footer.support")}>
              <h4>{t("footer.support")}</h4>
              <Link to="/contact">{t("footer.contact")}</Link>
              <Link to="/contact?subject=REPORT">{t("common.report")}</Link>
              <Link to="/register">{t("nav.register")}</Link>
              <Link to="/terms">{t("legal.terms")}</Link>
              <Link to="/privacy">{t("legal.privacy")}</Link>
            </nav>
            <div className="footer-col footer-follow">
              <h4>{t("footer.follow")}</h4>
              <SocialLinks />
              <p className="muted small footer-guidelines"><strong>{t("footer.guidelines")}:</strong> {t("footer.guidelinesText")}</p>
            </div>
          </div>
          <div className="footer-bottom">
            <p className="footer-notice">⚠️ {t("legal.paymentNotice")}</p>
            <p>{t("footer.rights", { year: new Date().getFullYear() })} · <Link to="/terms">{t("legal.terms")}</Link> · <Link to="/privacy">{t("legal.privacy")}</Link></p>
          </div>
        </div>
      </div>
    </footer>
  );
}
