import { PasswordInput } from "../components/PasswordInput";
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { googleIdToken, isPopupBlocked, isPopupCancel, track } from "../lib/firebase";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { ErrorBox, Field } from "../components/ui";
import { CitySelect, CountrySelect } from "../components/Combobox";
import { Select } from "../components/Select";

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>{title}</h1>
        {children}
      </div>
      <div className="auth-side">
        <img className="auth-art" src="/art/welcome.svg" alt="" width={640} height={440} decoding="async" />
        <h2>{t("auth.welcome")}</h2>
        <p>{t("auth.welcomeText")}</p>
        <p className="muted small">{t("footer.mission")}</p>
      </div>
    </div>
  );
}

/** Google's multicolour "G" (brand guidelines: keep the colours, white button). */
const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

interface GoogleResult {
  token?: string;
  needsProfile?: boolean;
  signupToken?: string;
  profile?: { email: string; displayName: string; username: string };
}

/** Where to go after signing in: the page that asked for it (?next=/tv?code=…), only paths on this site. */
function afterLogin(): string {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

/** "Continue with Google": signs in, links by verified email, or leads to a short profile form. */
export function GoogleButton({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const { login } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const m = useMutation({
    mutationFn: async () => api<GoogleResult>("/auth/google", { body: { idToken: await googleIdToken() } }),
    onMutate: () => setError(null),
    onSuccess: async (r) => {
      if (r.token) {
        const u = await login(r.token);
        track("login", { method: "google" });
        nav(u.emailVerified ? afterLogin() : "/verify-email");
      } else if (r.needsProfile) {
        nav("/register/google", { state: { signupToken: r.signupToken, profile: r.profile } });
      }
    },
    onError: (e) => {
      if (isPopupCancel(e)) return;
      setError(isPopupBlocked(e) ? new Error(t("google.popupBlocked")) : e);
    },
  });
  return (
    <div className="stack-sm">
      <button type="button" className="btn btn-google" onClick={() => m.mutate()} disabled={m.isPending}>
        <GoogleG />
        <span>{m.isPending ? t("google.working") : t(mode === "login" ? "google.signIn" : "google.signUp")}</span>
      </button>
      <ErrorBox error={error} />
    </div>
  );
}

const OrDivider = () => {
  const { t } = useI18n();
  return <div className="or-divider"><span>{t("google.or")}</span></div>;
};

export function LoginPage() {
  const { t } = useI18n();
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ login: "", password: "" });
  const m = useMutation({
    mutationFn: () => api<{ token: string }>("/auth/login", { body: form }),
    onSuccess: async ({ token }) => {
      const u = await login(token);
      track("login", { method: "password" });
      nav(u.emailVerified ? afterLogin() : "/verify-email");
    },
  });
  return (
    <AuthShell title={t("auth.login")}>
      <GoogleButton mode="login" />
      <OrDivider />
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t("auth.loginField")}>
          <input autoComplete="username" required value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} />
        </Field>
        <Field label={t("auth.password")}>
          <PasswordInput autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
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
      track("sign_up", { method: "password", account_type: form.accountType });
      nav("/verify-email", { state: { devCode: verification?.devCode } });
    },
  });
  return (
    <AuthShell title={t("auth.register")}>
      <GoogleButton mode="register" />
      <OrDivider />
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t("auth.accountType")}>
          <Select value={form.accountType} onChange={set("accountType")}>
            <option value="PERSONAL">{t("auth.personal")}</option>
            <option value="INSTITUTION">{t("auth.institution")}</option>
          </Select>
        </Field>
        <Field label={t("auth.displayName")}><input required maxLength={80} value={form.displayName} onChange={set("displayName")} /></Field>
        <Field label={t("auth.username")}><input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" dir="ltr" value={form.username} onChange={set("username")} /></Field>
        <Field label={t("auth.email")}><input type="email" required dir="ltr" autoComplete="email" value={form.email} onChange={set("email")} /></Field>
        <Field label={t("auth.password")}><PasswordInput required minLength={8} autoComplete="new-password" value={form.password} onChange={set("password")} /></Field>
        {form.accountType === "PERSONAL" && (
          <Field label={t("auth.gender")}>
            <Select value={form.gender} onChange={set("gender")}>
              <option value="">—</option>
              <option value="MALE">{t("auth.male")}</option>
              <option value="FEMALE">{t("auth.female")}</option>
            </Select>
          </Field>
        )}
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

/** Second step of signing up with Google: choose a username and complete the profile. */
export function GoogleCompletePage() {
  const { t, lang } = useI18n();
  const { login } = useAuth();
  const nav = useNavigate();
  const state = useLocation().state as { signupToken?: string; profile?: GoogleResult["profile"] } | null;
  const [form, setForm] = useState({
    displayName: state?.profile?.displayName ?? "", username: state?.profile?.username ?? "",
    accountType: "PERSONAL" as "PERSONAL" | "INSTITUTION", gender: "" as "" | "MALE" | "FEMALE", country: "", city: "",
  });
  const [agree, setAgree] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  const m = useMutation({
    mutationFn: () =>
      api<{ token: string; verification?: { devCode?: string } }>("/auth/google/complete", {
        body: { ...form, signupToken: state?.signupToken, gender: form.gender || undefined, country: form.country || undefined, city: form.city || undefined, locale: lang },
      }),
    onSuccess: async ({ token, verification }) => {
      const u = await login(token);
      track("sign_up", { method: "google", account_type: form.accountType });
      nav(u.emailVerified ? "/" : "/verify-email", { state: { devCode: verification?.devCode } });
    },
  });
  if (!state?.signupToken) return <Navigate to="/register" replace />;
  return (
    <AuthShell title={t("google.completeTitle")}>
      <div className="google-account">
        <GoogleG />
        <div>
          <div className="small muted">{t("google.signedInAs")}</div>
          <strong dir="ltr">{state.profile?.email}</strong>
        </div>
      </div>
      <p className="muted small">{t("google.completeHint")}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t("auth.accountType")}>
          <Select value={form.accountType} onChange={set("accountType")}>
            <option value="PERSONAL">{t("auth.personal")}</option>
            <option value="INSTITUTION">{t("auth.institution")}</option>
          </Select>
        </Field>
        <Field label={t("auth.displayName")}><input required maxLength={80} value={form.displayName} onChange={set("displayName")} /></Field>
        <Field label={t("auth.username")}><input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" dir="ltr" value={form.username} onChange={set("username")} /></Field>
        {form.accountType === "PERSONAL" && (
          <Field label={t("auth.gender")}>
            <Select value={form.gender} onChange={set("gender")}>
              <option value="">—</option>
              <option value="MALE">{t("auth.male")}</option>
              <option value="FEMALE">{t("auth.female")}</option>
            </Select>
          </Field>
        )}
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
        <button className="btn btn-primary" disabled={m.isPending || !agree}>{t("google.create")}</button>
        <p className="small"><Link to="/register">{t("common.back")}</Link></p>
      </form>
    </AuthShell>
  );
}
