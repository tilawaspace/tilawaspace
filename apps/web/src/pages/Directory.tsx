import { Link, useSearchParams } from "react-router-dom";
import { qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { InstitutionProfile, TeacherProfile, UserSummary } from "../lib/types";
import { Avatar, Badges, Chips, EnumSelect, InfiniteList, PageHeader, Stars } from "../components/ui";
import { CitySelect, CountrySelect } from "../components/Combobox";
import { useCountryName } from "../lib/geo";
import { PaymentDisclaimer } from "../components/PaymentDisclaimer";
import { Select } from "../components/Select";

type Rated = UserSummary & { city: string | null; bio: string | null; rating: { average: number | null; count: number } };

function useFilters() {
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? "";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };
  const setMany = (vals: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(vals)) v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
  };
  return { params, get, set, setMany };
}

function TextFilter({ value, onCommit, placeholder }: { value: string; onCommit: (v: string) => void; placeholder: string }) {
  return (
    <input
      type="search"
      placeholder={placeholder}
      defaultValue={value}
      onBlur={(e) => onCommit(e.target.value.trim())}
      onKeyDown={(e) => e.key === "Enter" && onCommit((e.target as HTMLInputElement).value.trim())}
    />
  );
}

export function TeachersPage() {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const { get, set, setMany } = useFilters();
  const countryName = useCountryName();
  const f = {
    q: get("q"), country: get("country"), city: get("city"), specialization: get("specialization"), mode: get("mode"),
    gender: get("gender"), ageGroup: get("ageGroup"), free: get("free"), verified: get("verified"), language: get("language"),
  };
  return (
    <div>
      <PageHeader
        title={t("teachers.title")}
        subtitle={t("teachers.subtitle")}
        actions={user && !user.isTeacher && <Link to="/settings?tab=teacher" className="btn btn-ghost">{t("teachers.becomeTeacher")}</Link>}
      />
      <div className="card filters">
        <TextFilter value={f.q} onCommit={(v) => set("q", v)} placeholder={t("common.search")} />
        <div className="filter-combo"><CountrySelect value={f.country} onChange={(v) => setMany({ country: v, city: "" })} placeholder={`${t("common.country")}: ${t("common.all")}`} /></div>
        {f.country && <div className="filter-combo"><CitySelect country={f.country} value={f.city} onChange={(v) => set("city", v)} /></div>}
        <EnumSelect prefix="spec" values={["HIFZ", "TAJWEED", "RECITATION", "BEGINNERS", "CHILDREN", "IJAZAH"]} value={f.specialization} onChange={(v) => set("specialization", v)} allLabel={`${t("teachers.specialization")}: ${t("common.all")}`} />
        <EnumSelect prefix="mode" values={["ONLINE", "IN_PERSON", "HOME_VISIT", "CENTER"]} value={f.mode} onChange={(v) => set("mode", v)} allLabel={`${t("teachers.mode")}: ${t("common.all")}`} />
        <EnumSelect prefix="age" values={["CHILDREN", "TEENS", "ADULTS"]} value={f.ageGroup} onChange={(v) => set("ageGroup", v)} allLabel={`${t("teachers.ageGroup")}: ${t("common.all")}`} />
        <Select value={f.gender} onChange={(e) => set("gender", e.target.value)}>
          <option value="">{t("teachers.gender")}: {t("common.all")}</option>
          <option value="MALE">{t("auth.male")}</option>
          <option value="FEMALE">{t("auth.female")}</option>
        </Select>
        <Select value={f.free} onChange={(e) => set("free", e.target.value)}>
          <option value="">{t("teachers.price")}: {t("common.all")}</option>
          <option value="true">{t("common.free")}</option>
          <option value="false">{t("common.paid")}</option>
        </Select>
        <label className="row gap-sm small">
          <input type="checkbox" checked={f.verified === "true"} onChange={(e) => set("verified", e.target.checked ? "true" : "")} />
          {t("teachers.verifiedOnly")}
        </label>
      </div>
      <PaymentDisclaimer />
      <InfiniteList<Rated & { teacherProfile: TeacherProfile }>
        queryKey={["teachers", f]}
        path={`/teachers${qs(f)}`}
        className="grid-cards"
        empty={t("teachers.none")}
        render={(u) => (
          <Link to={`/u/${u.username}`} className="card dir-card">
            <div className="row gap">
              <Avatar user={u} size={56} />
              <div className="grow">
                <strong>{u.displayName} <Badges user={u} /></strong>
                <div className="muted small">{[u.city, countryName(u.country)].filter(Boolean).join("، ")}</div>
                <Stars value={u.rating.average} count={u.rating.count} />
              </div>
            </div>
            {u.teacherProfile.headline && <p className="small">{u.teacherProfile.headline}</p>}
            <Chips prefix="spec" values={u.teacherProfile.specializations} />
            <div className="row gap-sm wrap small mt-sm">
              {u.teacherProfile.teachingModes.map((m) => <span key={m} className="tag">{tx("mode", m)}</span>)}
              <span className={`tag ${u.teacherProfile.isFree ? "tag-free" : ""}`}>
                {u.teacherProfile.isFree ? t("common.free") : `${u.teacherProfile.priceMin ?? ""}${u.teacherProfile.priceMax ? `–${u.teacherProfile.priceMax}` : ""} ${u.teacherProfile.currency ?? ""}`}
              </span>
            </div>
          </Link>
        )}
      />
    </div>
  );
}

export function InstitutionsPage() {
  const { t } = useI18n();
  const { get, set, setMany } = useFilters();
  const countryName = useCountryName();
  const f = { q: get("q"), country: get("country"), city: get("city") };
  return (
    <div>
      <PageHeader title={t("institutions.title")} subtitle={t("institutions.subtitle")} />
      <div className="card filters">
        <TextFilter value={f.q} onCommit={(v) => set("q", v)} placeholder={t("common.search")} />
        <div className="filter-combo"><CountrySelect value={f.country} onChange={(v) => setMany({ country: v, city: "" })} placeholder={`${t("common.country")}: ${t("common.all")}`} /></div>
        {f.country && <div className="filter-combo"><CitySelect country={f.country} value={f.city} onChange={(v) => set("city", v)} /></div>}
      </div>
      <InfiniteList<Rated & { institutionProfile: InstitutionProfile | null }>
        queryKey={["institutions", f]}
        path={`/institutions${qs(f)}`}
        className="grid-cards"
        render={(u) => (
          <Link to={`/u/${u.username}`} className="card dir-card">
            <div className="row gap">
              <Avatar user={u} size={56} />
              <div className="grow">
                <strong>{u.displayName} <Badges user={u} /></strong>
                <div className="muted small">{[u.city, countryName(u.country)].filter(Boolean).join("، ")}</div>
                <Stars value={u.rating.average} count={u.rating.count} />
              </div>
            </div>
            {u.bio && <p className="small clamp-3">{u.bio}</p>}
            {u.institutionProfile?.programs && <p className="small muted clamp-3">{u.institutionProfile.programs}</p>}
          </Link>
        )}
      />
    </div>
  );
}
