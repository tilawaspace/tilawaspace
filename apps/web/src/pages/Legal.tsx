import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { LAST_UPDATED, PRIVACY, TERMS, type LegalDoc } from "./legal-content";

function LegalDocView({ doc, other }: { doc: LegalDoc; other: { to: string; label: string } }) {
  const { t, fmtDate } = useI18n();
  return (
    <article className="legal card">
      <h1>{doc.title}</h1>
      <p className="muted small">{t("legal.updated")}: {fmtDate(LAST_UPDATED, { dateStyle: "long" })}</p>
      <p className="legal-intro">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.h} className={s.h.includes("٢.") || s.h.startsWith("2.") ? "legal-highlight" : undefined}>
          <h2>{s.h}</h2>
          {s.p.map((p, i) => <p key={i}>{p}</p>)}
        </section>
      ))}
      <p className="muted small mt">
        <Link to={other.to}>{other.label}</Link> · <Link to="/contact">{t("footer.contact")}</Link>
      </p>
    </article>
  );
}

export function TermsPage() {
  const { lang, t } = useI18n();
  return <div className="narrow"><LegalDocView doc={TERMS[lang]} other={{ to: "/privacy", label: t("legal.privacy") }} /></div>;
}

export function PrivacyPage() {
  const { lang, t } = useI18n();
  return <div className="narrow"><LegalDocView doc={PRIVACY[lang]} other={{ to: "/terms", label: t("legal.terms") }} /></div>;
}

/** Short reminder shown wherever prices or paid offers appear. */
export function PaymentDisclaimer() {
  const { t } = useI18n();
  return (
    <p className="disclaimer">
      ⚠️ {t("legal.paymentNotice")} <Link to="/terms">{t("legal.terms")}</Link>
    </p>
  );
}
