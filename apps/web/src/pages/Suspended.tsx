import { Link } from "react-router-dom";
import { ShieldWarning, EnvelopeSimple, BookOpenText, SignOut } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { useAuth, type Suspension } from "../lib/auth";

/** Shown instead of the app when the account is suspended. */
export function SuspendedScreen({ info }: { info: Suspension }) {
  const { t, fmtDate } = useI18n();
  const { logout } = useAuth();
  return (
    <div className="suspended-wrap">
      <div className="suspended card">
        <div className="suspended-icon"><ShieldWarning size={44} weight="duotone" /></div>
        <h1>{t("ban.title")}</h1>
        <p className="muted">{t("ban.subtitle")}</p>
        <dl className="suspended-facts">
          <div>
            <dt>{t("ban.reason")}</dt>
            <dd>{info.reason || t("ban.noReason")}</dd>
          </div>
          {info.bannedAt && (
            <div>
              <dt>{t("ban.date")}</dt>
              <dd>{fmtDate(info.bannedAt, { dateStyle: "long" })}</dd>
            </div>
          )}
        </dl>
        <div className="suspended-meaning">
          <h3>{t("ban.meansTitle")}</h3>
          <ul>
            <li>{t("ban.means1")}</li>
            <li>{t("ban.means2")}</li>
            <li>{t("ban.means3")}</li>
          </ul>
        </div>
        <div className="suspended-appeal">
          <h3>{t("ban.appealTitle")}</h3>
          <p className="muted small">{t("ban.appealText")}</p>
          <div className="row wrap gap-sm">
            <Link to="/contact?subject=SUPPORT&appeal=1" className="btn btn-primary"><EnvelopeSimple size={18} /> {t("ban.appeal")}</Link>
            <Link to="/terms" className="btn btn-ghost"><BookOpenText size={18} /> {t("legal.terms")}</Link>
            <button className="btn btn-ghost" onClick={logout}><SignOut size={18} /> {t("ban.leave")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
