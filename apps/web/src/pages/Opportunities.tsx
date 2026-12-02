import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { isTeacherish, useAuth } from "../lib/auth";
import type { Opportunity } from "../lib/types";
import { EnumSelect, ErrorBox, Field, InfiniteList, Modal, PageHeader, Spinner, UserLink } from "../components/ui";
import { ReportButton } from "../components/ReportButton";
import { CitySelect, CountrySelect } from "../components/Combobox";
import { useCountryName } from "../lib/geo";
import { PaymentDisclaimer } from "../components/PaymentDisclaimer";
import { Select } from "../components/Select";

export const OPP_TYPES = ["FREE_CLASS", "PAID_LESSONS", "VOLUNTEER", "ONLINE_COURSE", "HOME_TEACHING", "REGISTRATION", "MEMORIZATION_GROUP"] as const;

function OpportunityForm({ onDone }: { onDone: () => void }) {
  const { t, tx } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState({ type: "FREE_CLASS", title: "", description: "", isFree: true, isOnline: false, country: "", city: "", language: "", ageGroup: "", contactInfo: "", startsAt: "" });
  const m = useMutation({
    mutationFn: () => api("/opportunities", { body: { ...f, startsAt: f.startsAt || undefined, country: f.country || undefined, city: f.city || undefined, language: f.language || undefined, ageGroup: f.ageGroup || undefined, contactInfo: f.contactInfo || undefined } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["opps"] });
      onDone();
    },
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t("opps.type")}>
        <Select value={f.type} onChange={set("type")}>{OPP_TYPES.map((o) => <option key={o} value={o}>{tx("oppType", o)}</option>)}</Select>
      </Field>
      <Field label={t("opps.titleField")}><input required minLength={3} maxLength={160} value={f.title} onChange={set("title")} /></Field>
      <Field label={t("opps.description")}><textarea required rows={4} value={f.description} onChange={set("description")} /></Field>
      <div className="row gap-sm wrap">
        <label className="row gap-sm"><input type="checkbox" checked={f.isFree} onChange={set("isFree")} /> {t("opps.isFree")}</label>
        <label className="row gap-sm"><input type="checkbox" checked={f.isOnline} onChange={set("isOnline")} /> {t("opps.isOnline")}</label>
      </div>
      <div className="grid-2">
        <Field label={t("common.country")}><CountrySelect value={f.country} onChange={(country) => setF({ ...f, country, city: "" })} /></Field>
        <Field label={t("common.city")}><CitySelect country={f.country} value={f.city} onChange={(city) => setF({ ...f, city })} /></Field>
      </div>
      <div className="row gap-sm wrap">
        <Field label={t("common.language")}><input value={f.language} onChange={set("language")} /></Field>
        <Field label={t("opps.ageGroup")}><input value={f.ageGroup} onChange={set("ageGroup")} /></Field>
        <Field label={t("opps.startsAt")}><input type="date" value={f.startsAt} onChange={set("startsAt")} /></Field>
      </div>
      <Field label={t("opps.contact")}><input value={f.contactInfo} onChange={set("contactInfo")} /></Field>
      <ErrorBox error={m.error} />
      <button className="btn btn-primary" disabled={m.isPending}>{t("composer.publish")}</button>
    </form>
  );
}

function OppCard({ o }: { o: Opportunity }) {
  const { t, tx } = useI18n();
  const countryName = useCountryName();
  return (
    <Link to={`/opportunities/${o.id}`} className="card dir-card">
      <span className="type-tag">{tx("oppType", o.type)}</span>
      <strong className="mt-sm">{o.title}</strong>
      <p className="small muted clamp-3">{o.description}</p>
      <div className="row gap-sm wrap small">
        <span className={`tag ${o.isFree ? "tag-free" : ""}`}>{o.isFree ? t("common.free") : t("common.paid")}</span>
        {o.isOnline && <span className="tag">{t("common.online")}</span>}
        {(o.city || o.country) && <span className="tag">📍 {[o.city, countryName(o.country)].filter(Boolean).join("، ")}</span>}
      </div>
      <div className="muted small mt-sm">{o.author.displayName}</div>
    </Link>
  );
}

export function OpportunitiesPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? "";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };
  const f = { type: get("type"), free: get("free"), online: get("online"), country: get("country"), q: get("q") };
  return (
    <div>
      <PageHeader
        title={t("opps.title")}
        subtitle={t("opps.subtitle")}
        actions={isTeacherish(user) && <button className="btn btn-primary" onClick={() => setOpen(true)}>{t("opps.new")}</button>}
      />
      <div className="card filters">
        <input type="search" placeholder={t("common.search")} defaultValue={f.q} onKeyDown={(e) => e.key === "Enter" && set("q", (e.target as HTMLInputElement).value.trim())} onBlur={(e) => set("q", e.target.value.trim())} />
        <EnumSelect prefix="oppType" values={OPP_TYPES} value={f.type} onChange={(v) => set("type", v)} allLabel={`${t("opps.type")}: ${t("common.all")}`} />
        <Select value={f.free} onChange={(e) => set("free", e.target.value)}>
          <option value="">{t("teachers.price")}: {t("common.all")}</option>
          <option value="true">{t("common.free")}</option>
          <option value="false">{t("common.paid")}</option>
        </Select>
        <label className="row gap-sm small"><input type="checkbox" checked={f.online === "true"} onChange={(e) => set("online", e.target.checked ? "true" : "")} /> {t("common.online")}</label>
        <div className="filter-combo"><CountrySelect value={f.country} onChange={(v) => set("country", v)} placeholder={`${t("common.country")}: ${t("common.all")}`} /></div>
      </div>
      <PaymentDisclaimer />
      <InfiniteList<Opportunity> queryKey={["opps", f]} path={`/opportunities${qs(f)}`} className="grid-cards" render={(o) => <OppCard o={o} />} />
      <Modal open={open} onClose={() => setOpen(false)} title={t("opps.new")}>
        <OpportunityForm onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}

export function OpportunityPage() {
  const { id } = useParams();
  const { t, tx, fmtDate, back } = useI18n();
  const countryName = useCountryName();
  const timeAgo = useTimeAgo();
  const q = useQuery({ queryKey: ["opp", id], queryFn: () => api<{ opportunity: Opportunity }>(`/opportunities/${id}`) });
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const o = q.data!.opportunity;
  return (
    <div className="narrow">
      <Link to="/opportunities" className="btn-link small">{back} {t("opps.title")}</Link>
      <article className="card mt">
        <span className="type-tag">{tx("oppType", o.type)}</span>
        <h1>{o.title}</h1>
        <UserLink user={o.author} sub={timeAgo(o.createdAt)} />
        <p className="pre mt">{o.description}</p>
        <dl className="dl mt">
          <dt>{t("teachers.price")}</dt><dd>{o.isFree ? t("common.free") : t("common.paid")}</dd>
          {o.isOnline && <><dt>{t("teachers.mode")}</dt><dd>{t("common.online")}</dd></>}
          {(o.city || o.country) && <><dt>{t("common.city")}</dt><dd>{[o.city, countryName(o.country)].filter(Boolean).join("، ")}</dd></>}
          {o.language && <><dt>{t("common.language")}</dt><dd>{o.language}</dd></>}
          {o.ageGroup && <><dt>{t("opps.ageGroup")}</dt><dd>{o.ageGroup}</dd></>}
          {o.startsAt && <><dt>{t("opps.startsAt")}</dt><dd>{fmtDate(o.startsAt)}</dd></>}
          {o.contactInfo && <><dt>{t("opps.contact")}</dt><dd>{o.contactInfo}</dd></>}
        </dl>
        <PaymentDisclaimer />
        <div className="row gap-sm mt">
          <Link to={`/u/${o.author.username}`} className="btn btn-primary">{t("profile.contact")}</Link>
          <ReportButton targetType="OPPORTUNITY" targetId={o.id} />
        </div>
      </article>
    </div>
  );
}
