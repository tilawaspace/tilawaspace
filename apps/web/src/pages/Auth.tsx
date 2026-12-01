import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Field } from "../components/ui";
import { CitySelect, CountrySelect } from "../components/Combobox";

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>{title}</h1>
        {children}
      </div>
      <div className="auth-side">
        <h2>{t("auth.welcome")}</h2>
        <p>{t("auth.welcomeText")}</p>
        <p className="muted small">{t("footer.mission")}</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { t } = useI18n();
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ login: "", password: "" });
  const m = useMutation({
    mutationFn: () => api<{ token: string }>("/auth/login", { body: form }),
    onSuccess: async ({ token }) => {
      const u = await login(token);
      nav(u.emailVerified ? "/" : "/verify-email");
    },
  });
  return (
    <AuthShell title={t("auth.login")}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t("auth.loginField")}>
          <input autoComplete="username" required value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} />
        </Field>
        <Field label={t("auth.password")}>
          <input type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <div className="row between small"><span /><Link to="/forgot-password">{t("forgot.link")}</Link></div>
        <ErrorBox error={m.error} />
        <button className="btn btn-primary" disabled={m.isPending}>{t("auth.login")}</button>
        <p className="small">{t("auth.noAccount")} <Link to="/register">{t("auth.register")}</Link></p>
        {import.meta.env.DEV && <p className="small muted">{t("auth.demo")}</p>}
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t, lang } = useI18n();
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({
    displayName: "", username: "", email: "", password: "",
    accountType: "PERSONAL" as "PERSONAL" | "INSTITUTION", gender: "" as "" | "MALE" | "FEMALE", country: "", city: "",
  });
  const [agree, setAgree] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const m = useMutation({
    mutationFn: () =>
      api<{ token: string; verification?: { devCode?: string } }>("/auth/register", {
        body: { ...form, gender: form.gender || undefined, country: form.country || undefined, city: form.city || undefined, locale: lang },
      }),
    onSuccess: async ({ token, verification }) => {
      await login(token);
      nav("/verify-email", { state: { devCode: verification?.devCode } });
    },
  });
  return (
    <AuthShell title={t("auth.register")}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t("auth.accountType")}>
          <select value={form.accountType} onChange={set("accountType")}>
            <option value="PERSONAL">{t("auth.personal")}</option>
            <option value="INSTITUTION">{t("auth.institution")}</option>
          </select>
        </Field>
        <Field label={t("auth.displayName")}><input required maxLength={80} value={form.displayName} onChange={set("displayName")} /></Field>
        <Field label={t("auth.username")}><input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" dir="ltr" value={form.username} onChange={set("username")} /></Field>
        <Field label={t("auth.email")}><input type="email" required dir="ltr" autoComplete="email" value={form.email} onChange={set("email")} /></Field>
        <Field label={t("auth.password")}><input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set("password")} /></Field>
        <div className="row gap-sm wrap">
          {form.accountType === "PERSONAL" && (
            <Field label={t("auth.gender")}>
              <select value={form.gender} onChange={set("gender")}>
                <option value="">—</option>
                <option value="MALE">{t("auth.male")}</option>
                <option value="FEMALE">{t("auth.female")}</option>
              </select>
            </Field>
          )}
        </div>
        <div className="grid-2">
          <Field label={t("common.country")}>
            <CountrySelect value={form.country} onChange={(country) => setForm({ ...form, country, city: "" })} />
          </Field>
          <Field label={t("common.city")}>
            <CitySelect country={form.country} value={form.city} onChange={(city) => setForm({ ...form, city })} />
          </Field>
        </div>
        <label className="row gap-sm small agree">
          <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            {t("legal.agree")} <Link to="/terms" target="_blank">{t("legal.terms")}</Link> {t("legal.and")} <Link to="/privacy" target="_blank">{t("legal.privacy")}</Link>
          </span>
        </label>
        <ErrorBox error={m.error} />
        <button className="btn btn-primary" disabled={m.isPending || !agree}>{t("auth.register")}</button>
        <p className="small">{t("auth.haveAccount")} <Link to="/login">{t("auth.login")}</Link></p>
      </form>
    </AuthShell>
  );
}
