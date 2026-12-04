import { PasswordInput } from "../components/PasswordInput";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { ErrorBox, Field } from "../components/ui";
import { LogoMark } from "../components/Logo";

/** Two steps: request a code by email, then set a new password with that code. */
export function ForgotPasswordPage() {
  const { t } = useI18n();
  const nav = useNavigate();
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [devCode, setDevCode] = useState<string>();
  const request = useMutation({
    mutationFn: () => api<{ devCode?: string }>("/auth/forgot-password", { body: { email } }),
    onSuccess: (r) => { setDevCode(r.devCode); setStep("reset"); },
  });
  const reset = useMutation({
    mutationFn: () => api("/auth/reset-password", { body: { email, code, newPassword: pw } }),
    onSuccess: () => setStep("done"),
  });
  return (
    <div className="verify-wrap">
      <div className="card verify-card stack">
        <div className="center"><LogoMark size={52} /></div>
        <h1 className="center">{t("forgot.title")}</h1>
        {step === "email" && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); request.mutate(); }}>
            <p className="muted center">{t("forgot.text")}</p>
            <Field label={t("auth.email")}><input type="email" required dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <ErrorBox error={request.error} />
            <button className="btn btn-primary" disabled={request.isPending}>{t("forgot.send")}</button>
          </form>
        )}
        {step === "reset" && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); reset.mutate(); }}>
            <p className="muted center">{t("forgot.sent", { email })}</p>
            {devCode && <div className="alert alert-info small center">{t("verify.devNotice")} <strong dir="ltr" className="code-hint">{devCode}</strong></div>}
            <Field label={t("verify.code")}>
              <input className="code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="••••••" />
            </Field>
            <Field label={t("settings.newPassword")}><PasswordInput required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <ErrorBox error={reset.error} />
            <button className="btn btn-primary" disabled={code.length !== 6 || pw.length < 8 || reset.isPending}>{t("forgot.reset")}</button>
            <button type="button" className="btn-link small" onClick={() => { setStep("email"); setCode(""); }}>{t("forgot.again")}</button>
          </form>
        )}
        {step === "done" && (
          <div className="stack center">
            <p className="alert alert-success">✓ {t("forgot.done")}</p>
            <button className="btn btn-primary" onClick={() => nav("/login")}>{t("auth.login")}</button>
          </div>
        )}
        <p className="small center"><Link to="/login">{t("auth.login")}</Link></p>
      </div>
    </div>
  );
}
