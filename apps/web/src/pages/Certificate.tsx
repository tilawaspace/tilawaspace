import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Certificate as Cert, UserSummary } from "../lib/types";
import { ErrorBox, Spinner } from "../components/ui";

export function CertificatePage() {
  const { ref } = useParams();
  const { t, lang, setLang, back } = useI18n();
  const q = useQuery({ queryKey: ["cert", ref], queryFn: () => api<{ certificate: Cert & { issuer: UserSummary }; valid: boolean }>(`/certificates/${ref}`) });
  const [imgLoaded, setImgLoaded] = useState(false);
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="narrow"><ErrorBox error={q.error} /></div>;
  const { certificate: c, valid } = q.data!;
  const imgUrl = `/api/v1/certificates/${c.refNumber}/image.png?lang=${lang}`;
  return (
    <div className="cert-page">
      <div className="cert-toolbar no-print">
        <Link to="/" className="btn btn-ghost btn-sm">{back} {t("appName")}</Link>
        <span className={`badge badge-sm ${valid ? "badge-verified" : "badge-danger"}`}>{valid ? `✓ ${t("cert.valid")}` : t("cert.invalid")}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "EN" : "ع"}</button>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>{t("common.print")}</button>
      </div>
      <div className="cert-img-wrap">
        {!imgLoaded && <div className="cert-loading"><Spinner /><p>{lang === "ar" ? "جارٍ إنشاء الشهادة..." : "Generating certificate..."}</p></div>}
        <img
          key={lang}
          className={`cert-img ${imgLoaded ? "" : "cert-img-hidden"}`}
          src={imgUrl}
          alt={c.title}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgLoaded(true)}
        />
      </div>
    </div>
  );
}
