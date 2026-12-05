import { useSearchParams } from "react-router-dom";
import { qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useSurahs } from "../lib/quran";
import type { Post } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { EnumSelect, InfiniteList, PageHeader, Tabs } from "../components/ui";
import { CountrySelect } from "../components/Combobox";
import { Select } from "../components/Select";

const TYPES = ["RECITATION", "COMPETITION", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD", "VIDEO", "IMAGE", "AUDIO", "TEXT"] as const;

export function ExplorePage() {
  const { t, lang } = useI18n();
  const { data: surahs } = useSurahs();
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? "";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };
  const filters = {
    sort: get("sort") || "recent",
    type: get("type"),
    surah: get("surah"),
    country: get("country"),
    teachersOnly: get("teachersOnly"),
  };
  return (
    <div className="narrow">
      <PageHeader title={t("explore.title")} />
      <Tabs value={filters.sort} onChange={(v) => set("sort", v === "recent" ? "" : v)} items={[{ value: "recent", label: t("explore.recent") }, { value: "popular", label: t("explore.popular") }]} />
      <div className="card filters">
        <EnumSelect prefix="postType" values={TYPES} value={filters.type} onChange={(v) => set("type", v)} allLabel={t("common.all")} />
        <Select value={filters.surah} onChange={(e) => set("surah", e.target.value)}>
          <option value="">{t("composer.surah")}: {t("common.all")}</option>
          {surahs?.map((s) => <option key={s.number} value={s.number}>{s.number}. {lang === "ar" ? s.nameAr : s.nameTranslit}</option>)}
        </Select>
        <div className="filter-combo"><CountrySelect value={filters.country} onChange={(v) => set("country", v)} placeholder={`${t("common.country")}: ${t("common.all")}`} /></div>
        <label className="row gap-sm small">
          <input type="checkbox" checked={filters.teachersOnly === "true"} onChange={(e) => set("teachersOnly", e.target.checked ? "true" : "")} />
          {t("explore.teachersOnly")}
        </label>
      </div>
      <InfiniteList<Post> queryKey={["posts", "explore", filters]} path={`/posts${qs(filters)}`} render={(p) => <PostCard post={p} />} />
    </div>
  );
}
