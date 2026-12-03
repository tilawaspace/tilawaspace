import { useState } from "react";
import { Link } from "react-router-dom";
import { Cookie } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { COOKIE_KEY } from "../lib/firebase";

/** Simple cookie notice: essential storage always; anonymous analytics only after "Accept". */
export function CookieBanner() {
  const { t } = useI18n();
  const [choice, setChoice] = useState<string | null>(() => { try { return localStorage.getItem(COOKIE_KEY); } catch { return "essential"; } });
  if (choice) return null;
  const pick = (v: "all" | "essential") => {
    try { localStorage.setItem(COOKIE_KEY, v); } catch { /* storage blocked */ }
    setChoice(v);
  };
  return (
    <div className="cookie-banner" role="region" aria-label={t("cookies.title")}>
      <Cookie size={26} weight="duotone" className="cookie-ico" aria-hidden />
      <p className="small">
        {t("cookies.text")} <Link to="/privacy">{t("legal.privacy")}</Link>
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick("essential")}>{t("cookies.essential")}</button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => pick("all")}>{t("cookies.accept")}</button>
      </div>
    </div>
  );
}
