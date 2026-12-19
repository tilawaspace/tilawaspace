import { PasswordInput } from "../components/PasswordInput";
import { askConfirm, showNotice } from "../components/ConfirmDialog";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, kindOf, mediaUrl, uploadWithProgress } from "../lib/api";
import { FilePick } from "../components/FilePick";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { Me, NotificationPrefs } from "../lib/types";
import { disablePush, enablePush, pushState, type PushState } from "../lib/push";
import { googleIdToken, isPopupCancel } from "../lib/firebase";
import { BellRinging, Trash, Warning } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";
import { ErrorBox, Field, PageHeader, Tabs } from "../components/ui";
import { CitySelect, CountrySelect } from "../components/Combobox";
import { VerificationTab } from "./VerificationTab";
import { ThemeSegmented } from "../components/ThemeMenu";
import { Select } from "../components/Select";

const list = (s: string) => s.split(/[,،]/).map((x) => x.trim()).filter(Boolean);

function SaveBar({ m }: { m: { isPending: boolean; isSuccess: boolean; error: unknown } }) {
  const { t } = useI18n();
  return (
    <>
      <ErrorBox error={m.error} />
      <div className="row gap-sm">
        <button className="btn btn-primary" disabled={m.isPending}>{t("common.save")}</button>
        {m.isSuccess && <span className="muted small">✓ {t("common.saved")}</span>}
      </div>
    </>
  );
}

function ImageField({ label, value, onChange, shape }: { label: string; value: string | null; onChange: (url: string | null) => void; shape: "round" | "wide" }) {
  const { t } = useI18n();
  const [pct, setPct] = useState<number | null>(null);
  const up = useMutation({
    mutationFn: (f: File) => {
      if (kindOf(f.type) !== "IMAGE") throw new Error(t("upload.badType"));
      if (f.size > 10 * 1024 * 1024) throw new Error(t("upload.tooBig", { max: 10, kind: t("upload.kind.IMAGE") }));
      setPct(0);
      return uploadWithProgress(f, f.name, (l, total) => setPct(Math.round((l / total) * 100))).promise;
    },
    onSuccess: (r) => onChange(r.url),
    onSettled: () => setPct(null),
  });
  return (
    <Field label={label}>
      <div className="image-field">
        <span className={`image-thumb ${shape}`} style={value ? { backgroundImage: `url(${mediaUrl(value)})` } : undefined} aria-hidden />
        <div className="row gap-sm wrap">
          <FilePick accept="image/jpeg,image/png,image/webp,image/gif" disabled={up.isPending} onFile={(f) => up.mutate(f)}>
            {value ? t("settings.changeImage") : t("settings.chooseImage")}
          </FilePick>
          {value && !up.isPending && <button type="button" className="btn-link small danger" onClick={() => onChange(null)}>{t("common.remove")}</button>}
        </div>
      </div>
      {pct != null && (
        <div className="progress-track mt-sm" role="progressbar" aria-valuenow={pct}><div className="progress-fill uploading" style={{ width: `${pct}%` }} /></div>
      )}
      <ErrorBox error={up.error} />
    </Field>
  );
}

function ProfileForm({ me }: { me: Me }) {
  const { t, setLang } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({
    displayName: me.displayName, bio: me.bio ?? "", avatarUrl: me.avatarUrl, coverUrl: me.coverUrl, country: me.country ?? "", city: me.city ?? "",
    gender: me.gender ?? "", languages: me.languages.join(", "), interests: me.interests.join(", "), locale: me.locale,
    isPrivate: me.isPrivate, messagePrivacy: me.messagePrivacy ?? "EVERYONE", contactEmail: me.contactEmail ?? "", contactPhone: me.contactPhone ?? "", showContact: me.showContact,
  });
  const m = useMutation({
    mutationFn: () =>
      api("/users/me", {
        method: "PATCH",
        body: {
          ...f, bio: f.bio || null, country: f.country || null, city: f.city || null, gender: f.gender || null,
          languages: list(f.languages), interests: list(f.interests), contactEmail: f.contactEmail || null, contactPhone: f.contactPhone || null,
        },
      }),
    onSuccess: () => {
      setLang(f.locale);
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["profile", me.username] });
    },
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <div className="grid-2">
        <ImageField shape="round" label={t("settings.avatar")} value={f.avatarUrl} onChange={(v) => setF({ ...f, avatarUrl: v })} />
        <ImageField shape="wide" label={t("settings.cover")} value={f.coverUrl} onChange={(v) => setF({ ...f, coverUrl: v })} />
      </div>
      <Field label={t("auth.displayName")}><input required maxLength={80} value={f.displayName} onChange={set("displayName")} /></Field>
      <Field label={t("settings.bio")}><textarea rows={3} maxLength={1000} value={f.bio} onChange={set("bio")} /></Field>
      <div className="grid-2">
        <Field label={t("common.country")}><CountrySelect value={f.country} onChange={(country) => setF({ ...f, country, city: "" })} /></Field>
        <Field label={t("common.city")}><CitySelect country={f.country} value={f.city} onChange={(city) => setF({ ...f, city })} /></Field>
        {me.accountType === "PERSONAL" && (
          <Field label={t("auth.gender")}>
            <Select value={f.gender} onChange={set("gender")}>
              <option value="">—</option><option value="MALE">{t("auth.male")}</option><option value="FEMALE">{t("auth.female")}</option>
            </Select>
          </Field>
        )}
        <Field label={t("theme.title")}><ThemeSegmented /></Field>
        <Field label={t("settings.uiLanguage")}>
          <Select value={f.locale} onChange={set("locale")}><option value="ar">العربية</option><option value="en">English</option></Select>
        </Field>
      </div>
      <Field label={t("settings.languages")}><input value={f.languages} onChange={set("languages")} /></Field>
      <Field label={t("settings.interests")}><input value={f.interests} onChange={set("interests")} /></Field>
      <div className="grid-2">
        <Field label={t("settings.contactEmail")}><input type="email" dir="ltr" value={f.contactEmail} onChange={set("contactEmail")} /></Field>
        <Field label={t("settings.contactPhone")}><input dir="ltr" value={f.contactPhone} onChange={set("contactPhone")} /></Field>
      </div>
      <label className="row gap-sm"><input type="checkbox" checked={f.showContact} onChange={set("showContact")} /> {t("settings.showContact")}</label>
      <label className="row gap-sm"><input type="checkbox" checked={f.isPrivate} onChange={set("isPrivate")} /> {t("settings.privateAccount")}</label>
      <Field label={t("chat.whoCanMessage")}>
        <Select value={f.messagePrivacy} onChange={set("messagePrivacy")}>
          <option value="EVERYONE">{t("chat.privacy.EVERYONE")}</option>
          <option value="FOLLOWING">{t("chat.privacy.FOLLOWING")}</option>
          <option value="NOBODY">{t("chat.privacy.NOBODY")}</option>
        </Select>
      </Field>
      <SaveBar m={m} />
    </form>
  );
}

const SPECS = ["HIFZ", "TAJWEED", "RECITATION", "BEGINNERS", "CHILDREN", "IJAZAH"];
const MODES = ["ONLINE", "IN_PERSON", "HOME_VISIT", "CENTER"];
const AGES = ["CHILDREN", "TEENS", "ADULTS"];

function MultiCheck({ prefix, options, value, onChange }: { prefix: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const { tx } = useI18n();
  return (
    <div className="row wrap gap-sm">
      {options.map((o) => (
        <button type="button" key={o} className={`pill ${value.includes(o) ? "active" : ""}`} onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>
          {tx(prefix, o)}
        </button>
      ))}
    </div>
  );
}

function TeacherForm({ me }: { me: Me }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const tp = me.teacherProfile;
  const [f, setF] = useState({
    headline: tp?.headline ?? "", specializations: tp?.specializations ?? [], teachingModes: tp?.teachingModes ?? [], ageGroups: tp?.ageGroups ?? [],
    teachingLanguages: (tp?.teachingLanguages ?? []).join(", "), isFree: tp?.isFree ?? true, priceMin: tp?.priceMin?.toString() ?? "", priceMax: tp?.priceMax?.toString() ?? "",
    currency: tp?.currency ?? "", experienceYears: tp?.experienceYears?.toString() ?? "", qualifications: tp?.qualifications ?? "", availability: tp?.availability ?? "",
  });
  const num = (s: string) => (s === "" ? null : Number(s));
  const m = useMutation({
    mutationFn: () =>
      api("/teachers/me", {
        method: "PUT",
        body: {
          ...f, headline: f.headline || null, teachingLanguages: list(f.teachingLanguages), priceMin: f.isFree ? null : num(f.priceMin),
          priceMax: f.isFree ? null : num(f.priceMax), currency: f.currency || null, experienceYears: num(f.experienceYears),
          qualifications: f.qualifications || null, availability: f.availability || null,
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
  const disable = useMutation({ mutationFn: () => api("/teachers/me", { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }) });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      {!me.isTeacher && <p className="alert alert-info">{t("settings.becomeTeacher")}</p>}
      <Field label={t("settings.headline")}><input maxLength={160} value={f.headline} onChange={set("headline")} /></Field>
      <Field label={t("teachers.specialization")}><MultiCheck prefix="spec" options={SPECS} value={f.specializations} onChange={(v) => setF({ ...f, specializations: v })} /></Field>
      <Field label={t("teachers.mode")}><MultiCheck prefix="mode" options={MODES} value={f.teachingModes} onChange={(v) => setF({ ...f, teachingModes: v })} /></Field>
      <Field label={t("teachers.ageGroup")}><MultiCheck prefix="age" options={AGES} value={f.ageGroups} onChange={(v) => setF({ ...f, ageGroups: v })} /></Field>
      <Field label={t("settings.teachingLanguages")}><input value={f.teachingLanguages} onChange={set("teachingLanguages")} /></Field>
      <label className="row gap-sm"><input type="checkbox" checked={f.isFree} onChange={set("isFree")} /> {t("settings.isFree")}</label>
      {!f.isFree && (
        <div className="row gap-sm wrap">
          <Field label={t("settings.priceMin")}><input type="number" min={0} value={f.priceMin} onChange={set("priceMin")} /></Field>
          <Field label={t("settings.priceMax")}><input type="number" min={0} value={f.priceMax} onChange={set("priceMax")} /></Field>
          <Field label={t("settings.currency")}><input maxLength={10} value={f.currency} onChange={set("currency")} placeholder="USD" /></Field>
        </div>
      )}
      <Field label={t("settings.experience")}><input type="number" min={0} max={80} value={f.experienceYears} onChange={set("experienceYears")} /></Field>
      <Field label={t("profile.qualifications")}><textarea rows={3} value={f.qualifications} onChange={set("qualifications")} /></Field>
      <Field label={t("profile.availability")}><textarea rows={2} value={f.availability} onChange={set("availability")} /></Field>
      <SaveBar m={m} />
      {me.isTeacher && <button type="button" className="btn-link small danger" onClick={() => disable.mutate()}>{t("settings.disableTeacher")}</button>}
    </form>
  );
}

function InstitutionForm({ me }: { me: Me }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const ip = me.institutionProfile;
  const [f, setF] = useState({
    address: ip?.address ?? "", website: ip?.website ?? "", programs: ip?.programs ?? "", registrationInfo: ip?.registrationInfo ?? "",
    socialLinks: Object.entries(ip?.socialLinks ?? {}).map(([k, v]) => `${k}=${v}`).join("\n"),
  });
  const m = useMutation({
    mutationFn: () =>
      api("/institutions/me", {
        method: "PUT",
        body: {
          address: f.address || null, website: f.website || null, programs: f.programs || null, registrationInfo: f.registrationInfo || null,
          socialLinks: Object.fromEntries(f.socialLinks.split("\n").map((l) => l.split("=")).filter((p) => p.length >= 2).map(([k, ...v]) => [k.trim(), v.join("=").trim()])),
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t("profile.address")}><input value={f.address} onChange={set("address")} /></Field>
      <Field label={t("profile.website")}><input dir="ltr" value={f.website} onChange={set("website")} /></Field>
      <Field label={t("profile.programs")}><textarea rows={4} value={f.programs} onChange={set("programs")} /></Field>
      <Field label={t("profile.registration")}><textarea rows={3} value={f.registrationInfo} onChange={set("registrationInfo")} /></Field>
      <Field label={t("settings.socialLinks")}><textarea rows={3} dir="ltr" value={f.socialLinks} onChange={set("socialLinks")} /></Field>
      <SaveBar m={m} />
    </form>
  );
}

/** Enable/disable web push for this particular browser. */
function PushDeviceCard() {
  const { t, lang } = useI18n();
  const [state, setState] = useState<PushState | "loading">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => { pushState().then(setState); }, []);
  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      if (state === "on") { await disablePush(); setState("off"); }
      else setState(await enablePush(lang));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const hint: Record<PushState | "loading", string> = {
    loading: "…",
    on: t("push.deviceOn"),
    off: t("push.deviceOff"),
    denied: t("push.denied"),
    unsupported: t("push.unsupported"),
    unavailable: t("push.unavailable"),
  };
  const can = state === "on" || state === "off";
  return (
    <div className="card push-device">
      <div className="push-device-ico"><BellRinging size={26} weight="duotone" /></div>
      <div className="grow">
        <strong>{t("push.thisDevice")}</strong>
        <p className="small muted">{hint[state]}</p>
        <ErrorBox error={error} />
      </div>
      {can && (
        <button type="button" role="switch" aria-checked={state === "on"} aria-label={t("push.thisDevice")} className={`switch ${state === "on" ? "on" : ""}`} onClick={toggle} disabled={busy}><span /></button>
      )}
    </div>
  );
}

function PrefRow({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className={`pref-row ${disabled ? "disabled" : ""}`}>
      <div className="grow">
        <div>{label}</div>
        {hint && <div className="small muted">{hint}</div>}
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)} disabled={disabled}><span /></button>
    </div>
  );
}

function NotificationsForm({ me }: { me: Me }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState<NotificationPrefs>({
    social: true, reviews: true, teaching: true, email: false, push: true, messages: true, announcements: true,
    ...(me.notificationPrefs ?? {}),
  });
  const m = useMutation({ mutationFn: () => api("/users/me/notification-preferences", { method: "PUT", body: f }), onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }) });
  const set = (k: keyof NotificationPrefs) => (v: boolean) => setF({ ...f, [k]: v });
  return (
    <div className="stack">
      <PushDeviceCard />
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <PrefRow label={t("push.master")} hint={t("push.masterHint")} on={f.push} onChange={set("push")} />
        <div className="pref-group">
          <div className="small muted pref-group-title">{t("push.categories")}</div>
          <PrefRow label={t("push.catMessages")} on={f.messages} onChange={set("messages")} disabled={!f.push} />
          <PrefRow label={t("settings.notifSocial")} on={f.social} onChange={set("social")} />
          <PrefRow label={t("settings.notifReviews")} on={f.reviews} onChange={set("reviews")} />
          <PrefRow label={t("settings.notifTeaching")} on={f.teaching} onChange={set("teaching")} />
          <PrefRow label={t("push.catAnnouncements")} on={f.announcements} onChange={set("announcements")} disabled={!f.push} />
          <PrefRow label={t("settings.notifEmail")} on={f.email} onChange={set("email")} />
        </div>
        <SaveBar m={m} />
      </form>
    </div>
  );
}

function SecurityForm({ me }: { me: Me }) {
  const { t } = useI18n();
  const [f, setF] = useState({ currentPassword: "", newPassword: "" });
  const [gProof, setGProof] = useState<string | null>(null);
  const { setTokenAndRefresh, refresh } = useAuth();
  const m = useMutation({
    mutationFn: () => api<{ token: string }>("/auth/change-password", { body: { ...f, googleIdToken: gProof ?? undefined } }),
    onSuccess: (r) => { setTokenAndRefresh(r.token); setF({ currentPassword: "", newPassword: "" }); setGProof(null); },
  });
  const link = useMutation({
    mutationFn: async () => api("/auth/google/link", { body: { idToken: await googleIdToken() } }),
    onSuccess: () => refresh(),
  });
  const unlink = useMutation({ mutationFn: () => api("/auth/google/unlink", { body: {} }), onSuccess: () => refresh() });
  const linkError = link.error && !isPopupCancel(link.error) ? link.error : unlink.error;
  return (
    <div className="stack">
      <div className="card google-link">
        <div className="grow">
          <strong>{t("google.account")}</strong>
          <p className="small muted">{me.googleLinked ? t("google.linked") : t("google.notLinked")}</p>
          <ErrorBox error={linkError} />
        </div>
        {me.googleLinked ? (
          <button type="button" className="btn btn-ghost" disabled={unlink.isPending || !me.hasPassword} title={!me.hasPassword ? t("google.setPasswordFirst") : undefined} onClick={() => unlink.mutate()}>{t("google.unlink")}</button>
        ) : (
          <button type="button" className="btn btn-google" disabled={link.isPending} onClick={() => link.mutate()}>{t("google.link")}</button>
        )}
      </div>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <strong>{me.hasPassword ? t("settings.changePassword") : t("settings.setPassword")}</strong>
        {!me.hasPassword && <p className="small muted">{t("settings.setPasswordHint")}</p>}
        {me.hasPassword && !gProof && (
          <Field label={t("settings.currentPassword")}><PasswordInput required autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
        )}
        {me.hasPassword && !gProof && (
          <div className="row gap-sm wrap">
            {me.googleLinked && <button type="button" className="btn-link small" onClick={async () => { try { setGProof(await googleIdToken()); } catch { /* cancelled */ } }}>{t("account.confirmWithGoogle")}</button>}
            <Link className="btn-link small" to="/forgot-password">{t("forgot.link")}</Link>
          </div>
        )}
        {gProof && <p className="small ok-text">✓ {t("account.googleConfirmed")}</p>}
        <Field label={t("settings.newPassword")}><PasswordInput required minLength={8} autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
        <SaveBar m={m} />
      </form>
      <DeleteAccount me={me} />
    </div>
  );
}

/** Danger zone: delete the account for good (password, or username for Google-only accounts). */
function DeleteAccount({ me }: { me: Me }) {
  const { t } = useI18n();
  const { logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const del = useMutation({
    mutationFn: (googleToken?: string) => api("/users/me", { method: "DELETE", body: googleToken ? { googleIdToken: googleToken } : me.hasPassword ? { password: value } : { confirm: value } }),
    onSuccess: () => {
      // Leave the (signed-in only) settings page first, then sign out.
      nav("/", { replace: true });
      setTimeout(() => {
        logout();
        try { localStorage.removeItem("tilawa.me"); } catch { /* ignore */ }
        void showNotice(t("account.deleted"));
      }, 0);
    },
  });
  return (
    <section className="card stack danger-zone">
      <strong className="row gap-sm"><Warning size={20} weight="fill" /> {t("account.deleteTitle")}</strong>
      <p className="small muted">{t("account.deleteText")}</p>
      {!open ? (
        <button type="button" className="btn btn-danger-outline" onClick={() => setOpen(true)}><Trash size={17} /> {t("account.deleteButton")}</button>
      ) : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void askConfirm({ message: t("account.deleteFinal"), danger: true, confirmLabel: t("account.deleteTitle") }).then((ok) => ok && del.mutate(undefined)); }}>
          <Field label={me.hasPassword ? t("account.confirmPassword") : t("account.confirmUsername", { username: me.username })}>
            {me.hasPassword
              ? <PasswordInput required autoComplete="current-password" value={value} onChange={(e) => setValue(e.target.value)} />
              : <input required dir="ltr" autoCapitalize="none" value={value} onChange={(e) => setValue(e.target.value)} />}
          </Field>
          {me.googleLinked && (
            <button type="button" className="btn-link small danger-text" onClick={async () => {
              try {
                const tok = await googleIdToken();
                if (await askConfirm({ message: t("account.deleteFinal"), danger: true, confirmLabel: t("account.deleteTitle") })) del.mutate(tok);
              } catch (e) { if (!isPopupCancel(e)) throw e; }
            }}>{t("account.confirmWithGoogle")}</button>
          )}
          <ErrorBox error={del.error} />
          <div className="row gap-sm wrap">
            <button className="btn btn-danger" disabled={del.isPending || !value}><Trash size={17} /> {t("account.deleteButton")}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setOpen(false); setValue(""); }}>{t("common.cancel")}</button>
          </div>
        </form>
      )}
    </section>
  );
}

type Tab = "profile" | "teacher" | "institution" | "verification" | "notifications" | "security";

export function SettingsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "profile");
  useEffect(() => setParams(tab === "profile" ? {} : { tab }, { replace: true }), [tab, setParams]);
  if (!user) return null;
  return (
    <div className="narrow">
      <PageHeader title={t("settings.title")} />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "profile", label: t("settings.profile") },
          user.accountType === "INSTITUTION" ? { value: "institution", label: t("settings.institution") } : { value: "teacher", label: t("settings.teacher") },
          { value: "verification", label: t("vr.tab") },
          { value: "notifications", label: t("settings.notifications") },
          { value: "security", label: t("settings.security") },
        ]}
      />
      {tab === "profile" && <ProfileForm me={user} key={user.id} />}
      {tab === "teacher" && <TeacherForm me={user} key={user.id} />}
      {tab === "institution" && <InstitutionForm me={user} key={user.id} />}
      {tab === "notifications" && <NotificationsForm me={user} key={user.id} />}
      {tab === "verification" && <VerificationTab me={user} />}
      {tab === "security" && <SecurityForm me={user} key={user.id} />}
      {/* Always at hand, whichever tab is open: deleting the account lives under Security. */}
      {tab !== "security" && (
        <p className="center small mt">
          <button type="button" className="btn-link danger-text" onClick={() => { setTab("security"); setTimeout(() => document.querySelector(".danger-zone")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80); }}>{t("account.deleteTitle")}</button>
        </p>
      )}
    </div>
  );
}
