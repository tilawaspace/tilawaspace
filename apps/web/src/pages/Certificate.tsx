import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Certificate as Cert, UserSummary } from "../lib/types";
import { ErrorBox, Spinner } from "../components/ui";

/** Printable certificate + public verification page. */
export function CertificatePage() {
  const { ref } = useParams();
  const { t, tx, fmtDate, lang, setLang, back } = useI18n();
  const q = useQuery({ queryKey: ["cert", ref], queryFn: () => api<{ certificate: Cert & { issuer: UserSummary }; valid: boolean }>(`/certificates/${ref}`) });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="narrow"><ErrorBox error={q.error} /></div>;
  const { certificate: c, valid } = q.data!;
  const verifyUrl = `${location.origin}/certificates/${c.refNumber}`;
  return (
    <div className="cert-page">
      <div className="cert-toolbar no-print">
        <Link to="/" className="btn btn-ghost">{back} {t("appName")}</Link>
        <span className={`badge ${valid ? "badge-verified" : "badge-danger"}`}>{valid ? `✓ ${t("cert.valid")}` : t("cert.invalid")}</span>
        <button className="btn btn-ghost" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "EN" : "ع"}</button>
        <button className="btn btn-primary" onClick={() => window.print()}>{t("common.print")}</button>
      </div>
      <article className={`certificate ${valid ? "" : "revoked"}`}>
        <div className="cert-border">
          <div className="cert-brand">{t("appName")} · TilawaSpace</div>
          <h1 className="cert-type">{tx("cert", c.type)}</h1>
          <p className="cert-presented">{t("cert.presentedTo")}</p>
          <h2 className="cert-name">{c.recipientName}</h2>
          <h3 className="cert-title">{c.title}</h3>
          <p className="cert-desc">{c.description}</p>
          <div className="cert-meta">
            <div><span>{t("cert.issuedBy")}</span><strong>{c.issuer.displayName}</strong></div>
            <div><span>{t("cert.issuedOn")}</span><strong>{fmtDate(c.issuedAt, { dateStyle: "long" })}</strong></div>
            <div><span>{t("cert.ref")}</span><strong dir="ltr">{c.refNumber}</strong></div>
          </div>
          <p className="cert-verify small">{t("cert.verify")}: <span dir="ltr">{verifyUrl}</span></p>
          <p className="cert-disclaimer">{t("cert.disclaimer")}</p>
        </div>
      </article>
    </div>
  );
}
