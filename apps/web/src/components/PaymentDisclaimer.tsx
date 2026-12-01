import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";

/** Short reminder shown wherever prices or paid offers appear. */
export function PaymentDisclaimer() {
  const { t } = useI18n();
  return (
    <p className="disclaimer">
      ⚠️ {t("legal.paymentNotice")} <Link to="/terms">{t("legal.terms")}</Link>
    </p>
  );
}
