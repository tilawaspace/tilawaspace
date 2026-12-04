import { askConfirm } from "../../components/ConfirmDialog";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import type { Certificate, Enrollment } from "../../lib/types";
import { Empty, ErrorBox, Field, Modal, Spinner } from "../../components/ui";
import { Select } from "../../components/Select";

const TYPES = ["MEMORIZATION", "ACHIEVEMENT", "RECITATION_EXCELLENCE", "COMMITMENT", "STUDENT_OF_MONTH", "LEVEL_COMPLETION"] as const;

export function CertificateForm({ enrollmentId, onDone }: { enrollmentId?: string; onDone: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const students = useQuery({
    queryKey: ["ws", "students", "ACTIVE"],
    queryFn: () => api<{ students: Enrollment[] }>("/workspace/students?status=ACTIVE"),
    enabled: !enrollmentId,
  });
  const [f, setF] = useState({ enrollmentId: enrollmentId ?? "", type: "MEMORIZATION", title: tx("cert", "MEMORIZATION"), description: "" });
  const m = useMutation({
    mutationFn: () => api<{ certificate: Certificate }>("/workspace/certificates", { body: f }),
    onSuccess: ({ certificate }) => {
      qc.invalidateQueries({ queryKey: ["ws"] });
      onDone();
      window.open(`/certificates/${certificate.refNumber}`, "_blank");
    },
  });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      {!enrollmentId && (
        <Field label={t("ws.studentName")}>
          <Select required value={f.enrollmentId} onChange={(e) => setF({ ...f, enrollmentId: e.target.value })}>
            <option value="">—</option>
            {students.data?.students.map((s) => <option key={s.id} value={s.id}>{s.studentName}</option>)}
          </Select>
        </Field>
      )}
      <Field label={t("ws.certType")}>
        <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, title: tx("cert", e.target.value) })}>
          {TYPES.map((x) => <option key={x} value={x}>{tx("cert", x)}</option>)}
        </Select>
      </Field>
      <Field label={t("ws.certTitle")}><input required maxLength={160} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label={t("ws.certDescription")}><textarea required rows={3} maxLength={1000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <p className="muted small">{t("cert.disclaimer")}</p>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("ws.issueCertificate")}</button>
    </form>
  );
}

export function CertificatesPage() {
  const { t, tx, fmtDate } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: ["ws", "certs"], queryFn: () => api<{ certificates: Certificate[] }>("/workspace/certificates") });
  const revoke = useMutation({
    mutationFn: (id: string) => api(`/workspace/certificates/${id}/revoke`, { body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ws", "certs"] }),
  });
  return (
    <div className="stack">
      <div className="row between"><span /><button className="btn btn-primary" onClick={() => setOpen(true)}>🏅 {t("ws.issueCertificate")}</button></div>
      {q.isLoading ? <Spinner /> : !q.data?.certificates.length ? <Empty /> : (
        <div className="card list">
          {q.data.certificates.map((c) => (
            <div key={c.id} className="list-row row between wrap gap-sm">
              <Link to={`/certificates/${c.refNumber}`}>
                <strong>{c.recipientName}</strong> — {c.title}
                <span className="muted small d-block">{tx("cert", c.type)} · {fmtDate(c.issuedAt)} · <span dir="ltr">{c.refNumber}</span></span>
              </Link>
              {c.revoked ? <span className="tag">{t("ws.revoked")}</span> : (
                <button className="btn-link small danger" onClick={() => void askConfirm({ message: `${t("ws.revoke")}?`, danger: true }).then((ok) => ok && revoke.mutate(c.id))}>{t("ws.revoke")}</button>
              )}
            </div>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t("ws.issueCertificate")}><CertificateForm onDone={() => setOpen(false)} /></Modal>
      <ErrorBox error={revoke.error} />
    </div>
  );
}
