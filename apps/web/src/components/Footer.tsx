import { Link } from "react-router-dom";
import { siFacebook, siInstagram, siTelegram, siTiktok, siWhatsapp, siX, siYoutube } from "simple-icons";
import { useI18n } from "../lib/i18n";
import { LogoMark } from "./Logo";

/** Placeholder accounts — replace the hrefs with the real TilawaSpace profiles once created. */
const SOCIAL = [
  { icon: siX, href: "#", label: "X (Twitter)" },
  { icon: siFacebook, href: "#", label: "Facebook" },
  { icon: siInstagram, href: "#", label: "Instagram" },
  { icon: siYoutube, href: "#", label: "YouTube" },
  { icon: siTiktok, href: "#", label: "TikTok" },
  { icon: siTelegram, href: "#", label: "Telegram" },
  { icon: siWhatsapp, href: "#", label: "WhatsApp" },
];

export function SocialLinks() {
  return (
    <div className="social">
      {SOCIAL.map((s) => (
        <a key={s.label} href={s.href} aria-label={s.label} title={s.label} target="_blank" rel="noreferrer noopener" onClick={(e) => s.href === "#" && e.preventDefault()}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d={s.icon.path} fill="currentColor" /></svg>
        </a>
      ))}
    </div>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="logo"><LogoMark size={40} /><span>{t("appName")}</span></Link>
          <p className="footer-tagline">{t("tagline")}</p>
          <p className="footer-free">✨ {t("footer.free")}</p>
          <p className="dua">{t("footer.dua")}</p>
        </div>
        <nav className="footer-col" aria-label={t("footer.platform")}>
          <h4>{t("footer.platform")}</h4>
          <Link to="/explore">{t("nav.explore")}</Link>
          <Link to="/teachers">{t("nav.teachers")}</Link>
          <Link to="/institutions">{t("nav.institutions")}</Link>
          <Link to="/opportunities">{t("nav.opportunities")}</Link>
          <Link to="/utilities">{t("nav.utilities")}</Link>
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
    </footer>
  );
}
