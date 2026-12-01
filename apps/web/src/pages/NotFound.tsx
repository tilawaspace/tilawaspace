import { Link } from "react-router-dom";
import { Compass } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="notfound">
      <Compass size={64} weight="duotone" />
      <h1>404</h1>
      <p className="muted">{t("notFound.text")}</p>
      <div className="row wrap gap-sm" style={{ justifyContent: "center" }}>
        <Link to="/" className="btn btn-primary">{t("nav.home")}</Link>
        <Link to="/explore" className="btn btn-ghost">{t("nav.explore")}</Link>
      </div>
    </div>
  );
}
