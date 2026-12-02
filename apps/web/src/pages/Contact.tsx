import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Field, PageHeader } from "../components/ui";
import { SocialLinks } from "../components/Footer";
import { Select } from "../components/Select";

const SUBJECTS = ["GENERAL", "SUPPORT", "REPORT", "TEACHERS", "PARTNERSHIP", "SUGGESTION"] as const;

export function ContactPage() {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const initialSubject = SUBJECTS.find((s) => s === params.get("subject")) ?? "GENERAL";
  const isAppeal = params.get("appeal") === "1";
  const blank = { name: user?.displayName ?? "", email: user?.email ?? "", subject: initialSubject as string, message: isAppeal ? t("contact.appealTemplate") : "" };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const m = useMutation({ mutationFn: () => api("/contact", { body: f }) });

  return (
    <div className="contact-page">
      <PageHeader title={t("contact.title")} subtitle={t("contact.subtitle")} />
      <div className="contact-grid">
        <div className="card">
          {m.isSuccess ? (
            <div className="stack center">
              <p className="contact-done">✉️</p>
              <p className="alert alert-success">{t("contact.sent")}</p>
              <div><button className="btn btn-ghost" onClick={() => { m.reset(); setF({ ...blank, message: "" }); }}>{t("contact.another")}</button></div>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
              <div className="grid-2">
                <Field label={t("contact.name")}><input required maxLength={120} value={f.name} onChange={set("name")} autoComplete="name" /></Field>
                <Field label={t("contact.email")}><input required type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" /></Field>
              </div>
              <Field label={t("contact.subject")}>
                <Select value={f.subject} onChange={set("subject")}>
                  {SUBJECTS.map((s) => <option key={s} value={s}>{tx("contact.subj", s)}</option>)}
                </Select>
              </Field>
              <Field label={t("contact.message")}><textarea required minLength={10} maxLength={5000} rows={7} value={f.message} onChange={set("message")} /></Field>
              <ErrorBox error={m.error} />
              <div><button className="btn btn-primary" disabled={m.isPending}>{t("contact.send")}</button></div>
            </form>
          )}
        </div>
        <aside className="card contact-aside stack">
          <h3>{t("appName")}</h3>
          <p className="muted">{t("contact.why")}</p>
          <p className="muted">{t("contact.response")}</p>
          <h3>{t("footer.follow")}</h3>
          <SocialLinks />
          <p className="dua">{t("footer.dua")}</p>
        </aside>
      </div>
    </div>
  );
}
