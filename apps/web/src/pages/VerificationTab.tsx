import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SealCheck, HourglassMedium, XCircle } from "@phosphor-icons/react";
import { api, uploadWithProgress } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Me } from "../lib/types";
import { ErrorBox, Field, Spinner } from "../components/ui";
import { FilePick } from "../components/FilePick";
import { Select } from "../components/Select";

interface VRequest { id: string; kind: string; status: "PENDING" | "APPROVED" | "REJECTED"; details: string; reviewNote: string | null; createdAt: string; reviewedAt: string | null }

/** Request the "Verified" badge (individual, teacher or institution) and follow its status. */
export function VerificationTab({ me }: { me: Me }) {
  const { t, tx, fmtDate } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-verification"], queryFn: () => api<{ requests: VRequest[] }>("/verification-requests/me") });
  const defaultKind = me.accountType === "INSTITUTION" ? "INSTITUTION" : me.isTeacher ? "TEACHER" : "INDIVIDUAL";
  const [kind, setKind] = useState(defaultKind);
  const [details, setDetails] = useState("");
  const [links, setLinks] = useState("");
  const [doc, setDoc] = useState<{ url: string; name: string } | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const upload = useMutation({
    mutationFn: (f: File) => { setPct(0); return uploadWithProgress(f, f.name, (l, tot) => setPct(Math.round((l / tot) * 100))).promise; },
    onSuccess: (r, f) => setDoc({ url: r.url, name: f.name }),
    onSettled: () => setPct(null),
  });
  const submit = useMutation({
    mutationFn: () => api("/verification-requests", { body: { kind, details, links: links || undefined, documentUrl: doc?.url } }),
    onSuccess: () => { setDetails(""); setLinks(""); setDoc(null); qc.invalidateQueries({ queryKey: ["my-verification"] }); },
  });
  if (q.isLoading) return <Spinner />;
  const requests = q.data?.requests ?? [];
  const pending = requests.find((r) => r.status === "PENDING");
  const kinds = me.accountType === "INSTITUTION" ? ["INSTITUTION"] : me.isTeacher ? ["TEACHER", "INDIVIDUAL"] : ["INDIVIDUAL"];

  return (
    <div className="stack">
      {me.isVerified ? (
        <div className="card verify-state ok"><SealCheck size={36} weight="fill" /><div><strong>{t("vr.verified")}</strong><p className="small muted">{t("vr.verifiedText")}</p></div></div>
      ) : pending ? (
        <div className="card verify-state pending"><HourglassMedium size={36} weight="duotone" /><div><strong>{t("vr.pending")}</strong><p className="small muted">{t("vr.pendingText", { date: fmtDate(pending.createdAt) })}</p></div></div>
      ) : (
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
          <h3>{t("vr.title")}</h3>
          <p className="muted small">{t("vr.intro")}</p>
          {!me.isTeacher && me.accountType === "PERSONAL" && <p className="alert alert-info small">{t("vr.teacherHint")}</p>}
          <Field label={t("vr.kind")}>
            <Select value={kind} onChange={(e) => setKind(e.target.value)}>
              {kinds.map((k) => <option key={k} value={k}>{tx("vr.kind", k)}</option>)}
            </Select>
          </Field>
          <Field label={t("vr.details")} hint={t("vr.detailsHint")}>
            <textarea required minLength={20} maxLength={3000} rows={5} value={details} onChange={(e) => setDetails(e.target.value)} dir="auto" />
          </Field>
          <Field label={`${t("vr.links")} (${t("common.optional")})`}><input dir="ltr" value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://…" /></Field>
          <Field label={`${t("vr.document")} (${t("common.optional")})`} hint={t("vr.documentHint")}>
            <div><FilePick accept="image/jpeg,image/png,image/webp" disabled={upload.isPending} onFile={(f) => upload.mutate(f)}>{t("settings.chooseImage")}</FilePick></div>
            {pct != null && <div className="progress-track mt-sm"><div className="progress-fill uploading" style={{ width: `${pct}%` }} /></div>}
            {doc && <span className="small">✓ {doc.name} <button type="button" className="btn-link small" onClick={() => setDoc(null)}>✕</button></span>}
          </Field>
          <ErrorBox error={upload.error || submit.error} />
          <div><button className="btn btn-primary" disabled={details.trim().length < 20 || submit.isPending || upload.isPending}>{t("vr.submit")}</button></div>
        </form>
      )}
      {!!requests.length && (
        <div className="card">
          <h3>{t("vr.history")}</h3>
          <div className="stack-sm mt">
            {requests.map((r) => (
              <div key={r.id} className="list-row">
                <div className="row between wrap gap-sm">
                  <span>{tx("vr.kind", r.kind)} · <span className="muted small">{fmtDate(r.createdAt)}</span></span>
                  <span className={`tag vr-${r.status.toLowerCase()}`}>
                    {r.status === "REJECTED" && <XCircle size={12} weight="fill" />} {tx("vr.status", r.status)}
                  </span>
                </div>
                {r.reviewNote && <p className="small muted">{t("vr.note")}: {r.reviewNote}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
