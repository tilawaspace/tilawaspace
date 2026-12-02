import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell, BellRinging, CheckCircle, WarningCircle, PaperPlaneTilt, Flask, Clock, ImageSquare, X, Browser, AndroidLogo, AppleLogo, DeviceMobile, ArrowSquareOut,
} from "@phosphor-icons/react";
import { api, mediaUrl, uploadFile } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useCountryName } from "../../lib/geo";
import { CountrySelect } from "../../components/Combobox";
import { ErrorBox, Field, Modal, Spinner } from "../../components/ui";
import { LogoMark } from "../../components/Logo";
import { firebaseConfig } from "../../lib/firebase";
import { Select } from "../../components/Select";

type Platform = "WEB" | "ANDROID" | "IOS" | "HUAWEI";
interface Audience {
  kind: "all" | "filtered" | "users";
  roles?: Array<"USER" | "MODERATOR" | "ADMIN">;
  accountTypes?: Array<"PERSONAL" | "INSTITUTION">;
  genders?: Array<"MALE" | "FEMALE">;
  countries?: string[];
  locales?: Array<"ar" | "en">;
  platforms?: Platform[];
  teachersOnly?: boolean;
  reviewersOnly?: boolean;
  parentsOnly?: boolean;
  verifiedOnly?: boolean;
  activeWithinDays?: number;
  usernames?: string[];
}
interface Overview {
  providers: { fcm: boolean; hms: boolean; webVapid: boolean };
  devices: Partial<Record<Platform, number>>;
  membersWithDevices: number;
  optedOut: number;
}
interface AudienceCount { users: number; devices: number; platforms: Partial<Record<Platform, number>>; unknownUsernames: string[] }
interface Campaign {
  id: string; titleAr: string; bodyAr: string; titleEn: string | null; bodyEn: string | null; link: string | null; imageUrl: string | null;
  audience: Audience; inApp: boolean; status: "SCHEDULED" | "SENDING" | "SENT" | "FAILED" | "CANCELLED";
  scheduledAt: string; sentAt: string | null; targetUsers: number; targetDevices: number; successCount: number; failureCount: number; error: string | null;
  createdBy: { username: string; displayName: string } | null;
}

const PLATFORMS: Platform[] = ["WEB", "ANDROID", "IOS", "HUAWEI"];
const PLATFORM_ICON = { WEB: Browser, ANDROID: AndroidLogo, IOS: AppleLogo, HUAWEI: DeviceMobile } as const;

function toggle<T>(list: T[] | undefined, v: T): T[] {
  const l = list ?? [];
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
}

function Chips<T extends string>({ values, selected, label, onChange }: { values: readonly T[]; selected?: T[]; label: (v: T) => string; onChange: (v: T[]) => void }) {
  return (
    <div className="row wrap gap-xs">
      {values.map((v) => (
        <button key={v} type="button" className={`chip ${selected?.includes(v) ? "active" : ""}`} aria-pressed={!!selected?.includes(v)} onClick={() => onChange(toggle(selected, v))}>
          {label(v)}
        </button>
      ))}
    </div>
  );
}

/** Strip empty filters so the request is minimal and the summary readable. */
function cleanAudience(a: Audience): Audience {
  if (a.kind === "all") return { kind: "all" };
  if (a.kind === "users") return { kind: "users", usernames: a.usernames ?? [] };
  const out: Audience = { kind: "filtered" };
  for (const [k, v] of Object.entries(a) as Array<[keyof Audience, unknown]>) {
    if (k === "kind" || k === "usernames") continue;
    if (Array.isArray(v) ? v.length : v) (out as unknown as Record<string, unknown>)[k] = v;
  }
  return out;
}

const parseUsernames = (s: string) => [...new Set(s.split(/[\s,،]+/).map((u) => u.replace(/^@/, "").trim().toLowerCase()).filter(Boolean))];

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

function StatusCard() {
  const { t, fmtNum } = useI18n();
  const q = useQuery({ queryKey: ["admin", "push", "overview"], queryFn: () => api<Overview>("/admin/push/overview") });
  if (!q.data) return q.isError ? <ErrorBox error={q.error} /> : <Spinner />;
  const o = q.data;
  const Prov = ({ ok, label }: { ok: boolean; label: string }) => (
    <span className={`prov ${ok ? "ok" : "off"}`}>{ok ? <CheckCircle size={16} weight="fill" /> : <WarningCircle size={16} weight="fill" />} {label}</span>
  );
  const total = PLATFORMS.reduce((n, p) => n + (o.devices[p] ?? 0), 0);
  return (
    <div className="card stack push-status">
      <div className="row between wrap gap-sm">
        <div className="row wrap gap-sm">
          <Prov ok={o.providers.fcm} label={t("pc.provFcm")} />
          <Prov ok={o.providers.webVapid} label={t("pc.provWeb")} />
          <Prov ok={o.providers.hms} label={t("pc.provHms")} />
        </div>
        <a className="btn btn-ghost btn-sm" href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/analytics`} target="_blank" rel="noopener noreferrer">
          {t("pc.analytics")} <ArrowSquareOut size={14} />
        </a>
      </div>
      {!o.providers.fcm && <p className="alert alert-info small">{t("pc.notConfigured")}</p>}
      <div className="kpi-grid">
        <div className="mini-kpi"><span className="kpi-value">{fmtNum(total)}</span><span className="kpi-label">{t("pc.devices")}</span></div>
        <div className="mini-kpi"><span className="kpi-value">{fmtNum(o.membersWithDevices)}</span><span className="kpi-label">{t("pc.membersWithDevices")}</span></div>
        <div className="mini-kpi"><span className="kpi-value">{fmtNum(o.optedOut)}</span><span className="kpi-label">{t("pc.optedOut")}</span></div>
      </div>
      <div className="row wrap gap-sm">
        {PLATFORMS.map((p) => {
          const I = PLATFORM_ICON[p];
          return <span key={p} className="platform-pill"><I size={16} /> {t(`pc.platform.${p}` as TKey)} · {fmtNum(o.devices[p] ?? 0)}</span>;
        })}
      </div>
    </div>
  );
}

function NotificationPreview({ title, body, image, lang }: { title: string; body: string; image: string; lang: "ar" | "en" }) {
  const { t } = useI18n();
  return (
    <div className="notif-preview" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="notif-preview-head">
        <LogoMark size={20} />
        <span className="small">{lang === "ar" ? "مجتمع تلاوة" : "TilawaSpace"}</span>
        <span className="small muted">· {lang === "ar" ? "الآن" : "now"}</span>
      </div>
      <strong>{title || t("pc.titlePlaceholder")}</strong>
      <p className="small">{body || t("pc.bodyPlaceholder")}</p>
      {image && <img src={mediaUrl(image)} alt="" />}
    </div>
  );
}

function Composer({ onSent }: { onSent: () => void }) {
  const { t, tx, fmtNum, lang } = useI18n();
  const countryName = useCountryName();
  const [f, setF] = useState({ titleAr: "", bodyAr: "", titleEn: "", bodyEn: "", link: "", imageUrl: "" });
  const [audience, setAudience] = useState<Audience>({ kind: "all" });
  const [usernamesText, setUsernamesText] = useState("");
  const [inApp, setInApp] = useState(true);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [previewLang, setPreviewLang] = useState<"ar" | "en">(lang);
  const [confirm, setConfirm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>(null);

  const effective = useMemo(() => cleanAudience({ ...audience, usernames: parseUsernames(usernamesText) }), [audience, usernamesText]);
  const debounced = useDebounced(effective, 400);
  const ready = debounced.kind !== "users" || (debounced.usernames?.length ?? 0) > 0;
  const count = useQuery({
    queryKey: ["admin", "push", "audience", debounced],
    queryFn: () => api<AudienceCount>("/admin/push/audience", { body: debounced }),
    enabled: ready,
  });

  const payload = () => ({
    ...f,
    audience: effective,
    inApp,
    scheduledAt: when === "later" && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
  });
  const send = useMutation({
    mutationFn: () => api<{ campaign: Campaign }>("/admin/push/campaigns", { body: payload() }),
    onSuccess: () => {
      setConfirm(false);
      setF({ titleAr: "", bodyAr: "", titleEn: "", bodyEn: "", link: "", imageUrl: "" });
      onSent();
    },
  });
  const test = useMutation({ mutationFn: () => api<{ devices: number; success: number; failure: number }>("/admin/push/test", { body: payload() }) });

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const setA = (patch: Partial<Audience>) => setAudience({ ...audience, ...patch });
  const minLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000 + 60_000).toISOString().slice(0, 16);
  const canSend = f.titleAr.trim() && f.bodyAr.trim() && (when === "now" || scheduledAt) && (count.data?.users ?? 0) > 0;

  const onImage = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const r = await uploadFile(file, file.name);
      setF((x) => ({ ...x, imageUrl: r.url }));
    } catch (e) {
      setUploadError(e);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form className="push-composer" onSubmit={(e) => { e.preventDefault(); setConfirm(true); }}>
      <div className="stack">
        <div className="card stack">
          <h3>{t("pc.message")}</h3>
          <div className="grid-2">
            <div className="stack-sm">
              <Field label={t("pc.titleAr")}><input dir="rtl" required maxLength={80} value={f.titleAr} onChange={set("titleAr")} /></Field>
              <Field label={t("pc.bodyAr")}><textarea dir="rtl" required rows={3} maxLength={300} value={f.bodyAr} onChange={set("bodyAr")} /></Field>
            </div>
            <div className="stack-sm">
              <Field label={t("pc.titleEn")}><input dir="ltr" maxLength={80} value={f.titleEn} onChange={set("titleEn")} /></Field>
              <Field label={t("pc.bodyEn")}><textarea dir="ltr" rows={3} maxLength={300} value={f.bodyEn} onChange={set("bodyEn")} /></Field>
            </div>
          </div>
          <p className="small muted">{t("pc.langHint")}</p>
          <Field label={t("pc.link")}>
            <input dir="ltr" placeholder="/opportunities  ·  https://…" value={f.link} onChange={set("link")} />
          </Field>
          <Field label={t("pc.image")}>
            <div className="row gap-sm wrap">
              {f.imageUrl ? (
                <span className="image-chip">
                  <img src={mediaUrl(f.imageUrl)} alt="" />
                  <button type="button" className="icon-btn" aria-label={t("common.remove")} onClick={() => setF({ ...f, imageUrl: "" })}><X size={14} /></button>
                </span>
              ) : (
                <label className="btn btn-ghost btn-sm">
                  <ImageSquare size={16} /> {uploading ? t("pc.uploading") : t("pc.addImage")}
                  <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading} onChange={(e) => onImage(e.target.files?.[0])} />
                </label>
              )}
              <span className="small muted">{t("pc.imageHint")}</span>
            </div>
            <ErrorBox error={uploadError} />
          </Field>
        </div>

        <div className="card stack">
          <h3>{t("pc.audience")}</h3>
          <div className="seg" role="radiogroup">
            {(["all", "filtered", "users"] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={audience.kind === k} className={audience.kind === k ? "active" : ""} onClick={() => setA({ kind: k })}>
                {t(`pc.kind.${k}` as TKey)}
              </button>
            ))}
          </div>
          {audience.kind === "filtered" && (
            <div className="stack-sm audience-filters">
              <Field label={t("pc.f.platforms")}><Chips values={PLATFORMS} selected={audience.platforms} label={(v) => t(`pc.platform.${v}` as TKey)} onChange={(v) => setA({ platforms: v })} /></Field>
              <Field label={t("pc.f.accountTypes")}><Chips values={["PERSONAL", "INSTITUTION"] as const} selected={audience.accountTypes} label={(v) => t(v === "PERSONAL" ? "auth.personal" : "auth.institution")} onChange={(v) => setA({ accountTypes: v })} /></Field>
              <Field label={t("pc.f.roles")}><Chips values={["USER", "MODERATOR", "ADMIN"] as const} selected={audience.roles} label={(v) => tx("adm.role", v)} onChange={(v) => setA({ roles: v })} /></Field>
              <Field label={t("pc.f.genders")}><Chips values={["MALE", "FEMALE"] as const} selected={audience.genders} label={(v) => t(v === "MALE" ? "auth.male" : "auth.female")} onChange={(v) => setA({ genders: v })} /></Field>
              <Field label={t("pc.f.locales")}><Chips values={["ar", "en"] as const} selected={audience.locales} label={(v) => (v === "ar" ? "العربية" : "English")} onChange={(v) => setA({ locales: v })} /></Field>
              <Field label={t("pc.f.groups")}>
                <div className="row wrap gap-xs">
                  {(["teachersOnly", "reviewersOnly", "parentsOnly", "verifiedOnly"] as const).map((k) => (
                    <button key={k} type="button" className={`chip ${audience[k] ? "active" : ""}`} aria-pressed={!!audience[k]} onClick={() => setA({ [k]: !audience[k] })}>
                      {t(`pc.f.${k}` as TKey)}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t("pc.f.active")}>
                <Select value={audience.activeWithinDays ?? ""} onChange={(e) => setA({ activeWithinDays: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">{t("pc.f.anyTime")}</option>
                  {[1, 7, 30, 90].map((d) => <option key={d} value={d}>{t("pc.f.days", { n: d })}</option>)}
                </Select>
              </Field>
              <Field label={t("pc.f.countries")}>
                <div className="stack-sm">
                  <CountrySelect value="" placeholder={t("pc.f.addCountry")} onChange={(name) => name && setA({ countries: [...new Set([...(audience.countries ?? []), name])] })} />
                  {!!audience.countries?.length && (
                    <div className="row wrap gap-xs">
                      {audience.countries.map((c) => (
                        <button key={c} type="button" className="chip active" onClick={() => setA({ countries: audience.countries!.filter((x) => x !== c) })}>
                          {countryName(c)} <X size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>
            </div>
          )}
          {audience.kind === "users" && (
            <Field label={t("pc.usernames")}>
              <textarea dir="ltr" rows={3} placeholder="omar, fatima, @yusuf" value={usernamesText} onChange={(e) => setUsernamesText(e.target.value)} />
            </Field>
          )}
          <div className={`audience-count ${count.data && !count.data.users ? "empty" : ""}`} aria-live="polite">
            {!ready ? (
              <span className="muted small">{t("pc.addUsernames")}</span>
            ) : count.isFetching && !count.data ? (
              <Spinner />
            ) : count.data ? (
              <>
                <strong>{t("pc.reach", { users: fmtNum(count.data.users), devices: fmtNum(count.data.devices) })}</strong>
                <span className="row wrap gap-xs">
                  {PLATFORMS.filter((p) => count.data!.platforms[p]).map((p) => {
                    const I = PLATFORM_ICON[p];
                    return <span key={p} className="platform-pill"><I size={14} /> {fmtNum(count.data!.platforms[p] ?? 0)}</span>;
                  })}
                </span>
                {!!count.data.unknownUsernames.length && <span className="small danger-text">{t("pc.unknown")}: {count.data.unknownUsernames.join(", ")}</span>}
              </>
            ) : (
              <ErrorBox error={count.error} />
            )}
          </div>
        </div>

        <div className="card stack">
          <h3>{t("pc.options")}</h3>
          <label className="row gap-sm"><input type="checkbox" checked={inApp} onChange={(e) => setInApp(e.target.checked)} /> {t("pc.inApp")}</label>
          <div className="seg" role="radiogroup">
            <button type="button" role="radio" aria-checked={when === "now"} className={when === "now" ? "active" : ""} onClick={() => setWhen("now")}><PaperPlaneTilt size={16} /> {t("pc.sendNow")}</button>
            <button type="button" role="radio" aria-checked={when === "later"} className={when === "later" ? "active" : ""} onClick={() => setWhen("later")}><Clock size={16} /> {t("pc.schedule")}</button>
          </div>
          {when === "later" && (
            <Field label={t("pc.scheduledAt")}><input type="datetime-local" required min={minLocal} value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></Field>
          )}
        </div>
      </div>

      <aside className="stack push-side">
        <div className="card stack">
          <div className="row between">
            <h3>{t("pc.preview")}</h3>
            <div className="seg seg-sm">
              <button type="button" className={previewLang === "ar" ? "active" : ""} onClick={() => setPreviewLang("ar")}>ع</button>
              <button type="button" className={previewLang === "en" ? "active" : ""} onClick={() => setPreviewLang("en")}>EN</button>
            </div>
          </div>
          <NotificationPreview
            lang={previewLang}
            title={(previewLang === "en" && f.titleEn) || f.titleAr}
            body={(previewLang === "en" && f.bodyEn) || f.bodyAr}
            image={f.imageUrl}
          />
          <ErrorBox error={send.error ?? test.error} />
          {test.data && (
            <p className={`small ${test.data.devices ? "" : "muted"}`}>
              {test.data.devices ? t("pc.testResult", { ok: fmtNum(test.data.success), n: fmtNum(test.data.devices) }) : t("pc.testNoDevice")}
            </p>
          )}
          <button type="button" className="btn btn-ghost" disabled={!f.titleAr || !f.bodyAr || test.isPending} onClick={() => test.mutate()}>
            <Flask size={18} /> {t("pc.test")}
          </button>
          <button className="btn btn-primary" disabled={!canSend || send.isPending}>
            {when === "now" ? <PaperPlaneTilt size={18} /> : <Clock size={18} />} {when === "now" ? t("pc.sendNow") : t("pc.schedule")}
          </button>
        </div>
      </aside>

      <Modal open={confirm} onClose={() => setConfirm(false)} title={t("pc.confirmTitle")}>
        <div className="stack">
          <p>{t("pc.confirmText", { users: fmtNum(count.data?.users ?? 0), devices: fmtNum(count.data?.devices ?? 0) })}</p>
          {when === "later" && scheduledAt && <p className="muted small">{t("pc.scheduledAt")}: {new Date(scheduledAt).toLocaleString()}</p>}
          <ErrorBox error={send.error} />
          <div className="row gap-sm">
            <button type="button" className="btn btn-primary" disabled={send.isPending} onClick={() => send.mutate()}>{send.isPending ? t("pc.sending") : t("common.confirm")}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>{t("common.cancel")}</button>
          </div>
        </div>
      </Modal>
    </form>
  );
}

function audienceSummary(a: Audience, t: (k: TKey, v?: Record<string, string | number>) => string) {
  if (a.kind === "all") return t("pc.kind.all");
  if (a.kind === "users") return `${t("pc.kind.users")} (${a.usernames?.length ?? 0})`;
  const parts: string[] = [];
  if (a.platforms?.length) parts.push(a.platforms.map((p) => t(`pc.platform.${p}` as TKey)).join("/"));
  if (a.countries?.length) parts.push(a.countries.join(", "));
  if (a.teachersOnly) parts.push(t("pc.f.teachersOnly"));
  if (a.parentsOnly) parts.push(t("pc.f.parentsOnly"));
  if (a.reviewersOnly) parts.push(t("pc.f.reviewersOnly"));
  if (a.verifiedOnly) parts.push(t("pc.f.verifiedOnly"));
  if (a.locales?.length) parts.push(a.locales.join("/"));
  if (a.activeWithinDays) parts.push(t("pc.f.days", { n: a.activeWithinDays }));
  return parts.length ? parts.join(" · ") : t("pc.kind.filtered");
}

function History() {
  const { t, fmtNum, fmtDate, lang } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "push", "campaigns"],
    queryFn: () => api<{ campaigns: Campaign[] }>("/admin/push/campaigns"),
    refetchInterval: (query) => (query.state.data?.campaigns.some((c) => c.status === "SENDING" || c.status === "SCHEDULED") ? 15_000 : false),
  });
  const cancel = useMutation({
    mutationFn: (id: string) => api(`/admin/push/campaigns/${id}/cancel`, { body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "push", "campaigns"] }),
  });
  if (q.isLoading) return <Spinner />;
  const list = q.data?.campaigns ?? [];
  return (
    <div className="card stack">
      <h3>{t("pc.history")}</h3>
      {!list.length && <p className="muted">{t("pc.noHistory")}</p>}
      <div className="campaigns">
        {list.map((c) => (
          <div key={c.id} className="campaign-row">
            <div className="grow">
              <div className="row gap-sm wrap">
                <span className={`status-pill st-${c.status.toLowerCase()}`}>{t(`pc.status.${c.status}` as TKey)}</span>
                <strong>{(lang === "en" && c.titleEn) || c.titleAr}</strong>
              </div>
              <div className="small muted">{(lang === "en" && c.bodyEn) || c.bodyAr}</div>
              <div className="small muted">
                {audienceSummary(c.audience, t)} · {fmtDate(c.sentAt ?? c.scheduledAt, { dateStyle: "medium", timeStyle: "short" })}
                {c.createdBy && <> · <bdi dir="ltr">@{c.createdBy.username}</bdi></>}
              </div>
              {c.error && <div className="small danger-text">{c.error}</div>}
            </div>
            <div className="campaign-stats">
              {c.status === "SENT" ? (
                <>
                  <span title={t("pc.members")}><Bell size={14} /> {fmtNum(c.targetUsers)}</span>
                  <span title={t("pc.delivered")} className="ok-text"><CheckCircle size={14} /> {fmtNum(c.successCount)}</span>
                  {c.failureCount > 0 && <span title={t("pc.failed")} className="danger-text"><WarningCircle size={14} /> {fmtNum(c.failureCount)}</span>}
                </>
              ) : c.status === "SCHEDULED" ? (
                <button className="btn btn-ghost btn-sm" disabled={cancel.isPending} onClick={() => cancel.mutate(c.id)}>{t("common.cancel")}</button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PushConsole() {
  const { t } = useI18n();
  const qc = useQueryClient();
  return (
    <div className="stack">
      <div className="row gap-sm"><BellRinging size={22} weight="duotone" /><p className="muted small">{t("pc.intro")}</p></div>
      <StatusCard />
      <Composer onSent={() => qc.invalidateQueries({ queryKey: ["admin", "push"] })} />
      <History />
    </div>
  );
}
