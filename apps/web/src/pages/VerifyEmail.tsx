import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox } from "../components/ui";
import { LogoMark } from "../components/Logo";

export function VerifyEmailPage() {
  const { t } = useI18n();
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { devCode?: string } };
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>(loc.state?.devCode);
  const [cooldown, setCooldown] = useState(60);
  const [sentMsg, setSentMsg] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const verify = useMutation({
    mutationFn: () => api("/auth/verify-email", { body: { code } }),
    onSuccess: async () => {
      await refresh();
      nav("/");
    },
  });
  const resend = useMutation({
    mutationFn: () => api<{ devCode?: string }>("/auth/resend-verification", { body: {} }),
    onSuccess: (r) => {
      setDevCode(r.devCode);
      setCooldown(60);
      setSentMsg(true);
    },
  });

  if (!user) return null;
  if (user.emailVerified)
    return (
      <div className="narrow">
        <div className="card center stack">
          <p className="alert alert-success">✓ {t("verify.done")}</p>
          <Link to="/" className="btn btn-primary">{t("nav.home")}</Link>
        </div>
      </div>
    );

  return (
    <div className="verify-wrap">
      <form className="card verify-card stack" onSubmit={(e) => { e.preventDefault(); verify.mutate(); }}>
        <div className="center"><LogoMark size={56} /></div>
        <h1 className="center">{t("verify.title")}</h1>
        <p className="muted center">{t("verify.text", { email: user.email })}</p>
        {devCode && (
          <div className="alert alert-info small center">
            {t("verify.devNotice")} <strong dir="ltr" className="code-hint">{devCode}</strong>
          </div>
        )}
        <label className="field">
          <span className="field-label">{t("verify.code")}</span>
          <input
            className="code-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            dir="ltr"
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
          />
        </label>
        <ErrorBox error={verify.error || resend.error} />
        {sentMsg && !resend.error && <p className="alert alert-success small">{t("verify.sent")}</p>}
        <button className="btn btn-primary" disabled={code.length !== 6 || verify.isPending}>{t("verify.submit")}</button>
        <div className="row between wrap gap-sm small">
          <button type="button" className="btn-link" disabled={cooldown > 0 || resend.isPending} onClick={() => resend.mutate()}>
            {cooldown > 0 ? t("verify.resendIn", { s: cooldown }) : t("verify.resend")}
          </button>
          <Link to="/">{t("verify.later")}</Link>
        </div>
        <p className="muted small center">{t("verify.spam")}</p>
      </form>
    </div>
  );
}
