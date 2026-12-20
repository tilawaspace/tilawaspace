import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Certificate as Cert, UserSummary } from "../lib/types";
import { ErrorBox, Spinner } from "../components/ui";

const TYPE_CLASS: Record<string, string> = {
  MEMORIZATION: "cert-memorization",
  ACHIEVEMENT: "cert-achievement",
  RECITATION_EXCELLENCE: "cert-recitation",
  COMMITMENT: "cert-commitment",
  STUDENT_OF_MONTH: "cert-student-month",
  LEVEL_COMPLETION: "cert-level",
};

/** Printable certificate + public verification page. */
export function CertificatePage() {
  const { ref } = useParams();
  const { t, tx, fmtDate, lang, setLang, back } = useI18n();
  const q = useQuery({ queryKey: ["cert", ref], queryFn: () => api<{ certificate: Cert & { issuer: UserSummary }; valid: boolean }>(`/certificates/${ref}`) });
  const [editing, setEditing] = useState(false);
  const [nameOverride, setNameOverride] = useState("");
  const [issuerOverride, setIssuerOverride] = useState("");
  const [signature, setSignature] = useState("");
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="narrow"><ErrorBox error={q.error} /></div>;
  const { certificate: c, valid } = q.data!;
  const verifyUrl = `${location.origin}/certificates/${c.refNumber}`;
  const displayName = nameOverride || c.recipientName;
  const displayIssuer = issuerOverride || c.issuer.displayName;
  const typeClass = TYPE_CLASS[c.type] ?? "";
  return (
    <div className="cert-page">
      <div className="cert-toolbar no-print">
        <Link to="/" className="btn btn-ghost btn-sm">{back} {t("appName")}</Link>
        <span className={`badge badge-sm ${valid ? "badge-verified" : "badge-danger"}`}>{valid ? `✓ ${t("cert.valid")}` : t("cert.invalid")}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(!editing)}>✏️ {lang === "ar" ? "تعديل" : "Edit"}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "EN" : "ع"}</button>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>{t("common.print")}</button>
      </div>
      {editing && (
        <div className="cert-edit-bar no-print">
          <label><span>{lang === "ar" ? "اسم المستلم" : "Recipient name"}</span>
            <input placeholder={c.recipientName} value={nameOverride} onChange={(e) => setNameOverride(e.target.value)} />
          </label>
          <label><span>{lang === "ar" ? "مقدمة من" : "Issued by"}</span>
            <input placeholder={c.issuer.displayName} value={issuerOverride} onChange={(e) => setIssuerOverride(e.target.value)} />
          </label>
          <label><span>{lang === "ar" ? "التوقيع" : "Signature"}</span>
            <input placeholder={lang === "ar" ? "اكتب توقيعك..." : "Type your signature..."} value={signature} onChange={(e) => setSignature(e.target.value)} />
          </label>
        </div>
      )}
      <article className={`certificate ${typeClass} ${valid ? "" : "revoked"}`}>
        <div className="cert-border">
          <div className="cert-brand">TilawaSpace - مجتمع تلاوة</div>
          <h1 className="cert-type">{tx("cert", c.type)}</h1>
          <p className="cert-presented">{t("cert.presentedTo")}</p>
          <h2 className="cert-name">{displayName}</h2>
          <h3 className="cert-title">{c.title}</h3>
          <p className="cert-desc">{c.description}</p>
          <div className="cert-meta">
            <div><span>{t("cert.issuedBy")}</span><strong>{displayIssuer}</strong></div>
            <div><span>{t("cert.issuedOn")}</span><strong>{fmtDate(c.issuedAt, { dateStyle: "long" })}</strong></div>
            <div><span>{t("cert.ref")}</span><strong dir="ltr">{c.refNumber}</strong></div>
          </div>
          {signature && <div className="cert-signature"><span className="cert-sig-text">{signature}</span><div className="cert-sig-line" /><span className="cert-sig-label">{lang === "ar" ? "التوقيع" : "Signature"}</span></div>}
          {!signature && <div className="cert-signature"><div className="cert-sig-line" /><span className="cert-sig-label">{lang === "ar" ? "التوقيع" : "Signature"}</span></div>}
          <p className="cert-verify small">{t("cert.verify")}: <span dir="ltr">{verifyUrl}</span></p>
          <p className="cert-disclaimer">{t("cert.disclaimer")}</p>
        </div>
      </article>
    </div>
  );
}
