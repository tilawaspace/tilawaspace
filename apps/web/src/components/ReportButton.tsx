import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Field, Modal } from "./ui";

const REASONS = ["SPAM", "FRAUD", "INAPPROPRIATE", "HARASSMENT", "MISINFORMATION", "FAKE_ACCOUNT", "CHILD_SAFETY", "OTHER"] as const;

export function ReportButton({ targetType, targetId, className = "btn-link small", label }: { targetType: string; targetId: string; className?: string; label?: React.ReactNode }) {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("SPAM");
  const [details, setDetails] = useState("");
  const m = useMutation({
    mutationFn: () => api("/reports", { body: { targetType, targetId, reason, details: details || undefined } }),
  });
  if (!user) return null;
  return (
    <>
      <button className={className} onClick={() => setOpen(true)} title={t("common.report")} aria-label={t("common.report")}>
        {label ?? t("common.report")}
      </button>
      <Modal open={open} onClose={() => { setOpen(false); m.reset(); }} title={t("common.report")}>
        {m.isSuccess ? (
          <p className="alert alert-success">{t("common.reported")}</p>
        ) : (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
            <Field label={t("report.reason")}>
              <select value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map((r) => (
                  <option key={r} value={r}>{tx("report", r)}</option>
                ))}
              </select>
            </Field>
            <Field label={t("common.notes")}>
              <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} />
            </Field>
            <ErrorBox error={m.error} />
            <button className="btn btn-primary" disabled={m.isPending}>{t("common.submit")}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
