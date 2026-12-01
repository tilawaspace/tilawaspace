import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { quranComUrl, useSurahs } from "../lib/quran";
import { DailyCard } from "./Home";
import { PageHeader, Spinner } from "../components/ui";

interface City { id: string; nameAr: string; nameEn: string; tz: string }
interface Times {
  date: string;
  hijri: { formatted: string };
  location: { tz: string };
  method: string;
  times: Record<"fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha", { iso: string; local: string }>;
  qibla: number;
}

const CITY_KEY = "tilawa.city";

function PrayerTimes() {
  const { t, tx, lang } = useI18n();
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => api<{ cities: City[]; methods: string[] }>("/utilities/cities"), staleTime: Infinity });
  const [city, setCity] = useState(() => {
    try { return localStorage.getItem(CITY_KEY) ?? "makkah"; } catch { return "makkah"; }
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [madhab, setMadhab] = useState<"shafi" | "hanafi">("shafi");
  const params = coords
    ? { lat: coords.lat, lng: coords.lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, madhab, locale: lang }
    : { city, madhab, locale: lang };
  const times = useQuery({ queryKey: ["prayer", params], queryFn: () => api<Times>(`/utilities/prayer-times${qs(params)}`) });

  const next = useMemo(() => {
    if (!times.data) return null;
    const now = Date.now();
    return (["fajr", "dhuhr", "asr", "maghrib", "isha"] as const).find((k) => new Date(times.data!.times[k].iso).getTime() > now) ?? null;
  }, [times.data]);

  const locate = () =>
    navigator.geolocation?.getCurrentPosition((p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {});

  return (
    <section className="card">
      <div className="row between wrap gap-sm">
        <h2>{t("util.prayerTimes")}</h2>
        <div className="row gap-sm wrap">
          <select
            value={coords ? "" : city}
            onChange={(e) => {
              setCoords(null);
              setCity(e.target.value);
              try { localStorage.setItem(CITY_KEY, e.target.value); } catch { /* ignore */ }
            }}
          >
            {coords && <option value="">📍</option>}
            {cities.data?.cities.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.nameAr : c.nameEn}</option>)}
          </select>
          <select value={madhab} onChange={(e) => setMadhab(e.target.value as "shafi" | "hanafi")}>
            <option value="shafi">{t("util.asrStandard")}</option>
            <option value="hanafi">{t("util.asrHanafi")}</option>
          </select>
          <button className="btn btn-ghost" onClick={locate}>📍 {t("util.useLocation")}</button>
        </div>
      </div>
      {times.isLoading ? (
        <Spinner />
      ) : times.data ? (
        <>
          <p className="muted">{times.data.hijri.formatted} · {times.data.date} · {times.data.method}</p>
          <div className="prayer-grid">
            {(Object.keys(times.data.times) as Array<keyof Times["times"]>).map((k) => (
              <div key={k} className={`prayer ${next === k ? "next" : ""}`}>
                <span>{tx("prayer", k)}</span>
                <strong dir="ltr">{times.data!.times[k].local}</strong>
                {next === k && <span className="small">{t("util.next")}</span>}
              </div>
            ))}
          </div>
          <div className="qibla mt">
            <div className="compass" aria-hidden>
              <span className="needle" style={{ transform: `rotate(${times.data.qibla}deg)` }}>🕋</span>
              <span className="north">N</span>
            </div>
            <div>
              <h3>{t("util.qibla")}</h3>
              <p>{t("util.qiblaHelp", { deg: times.data.qibla })}</p>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}

function SurahIndex() {
  const { t } = useI18n();
  const { data } = useSurahs();
  const [filter, setFilter] = useState("");
  const list = (data ?? []).filter((s) => !filter || s.nameAr.includes(filter) || s.nameTranslit.toLowerCase().includes(filter.toLowerCase()) || String(s.number) === filter);
  return (
    <section className="card">
      <div className="row between wrap gap-sm">
        <h2>{t("util.surahs")}</h2>
        <input placeholder={t("common.search")} value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <div className="surah-grid mt">
        {list.map((s) => (
          <div key={s.number} className="surah">
            <span className="surah-num">{s.number}</span>
            <span className="grow">
              <strong className="arabic">{s.nameAr}</strong>
              <span className="muted small d-block">{s.nameTranslit} · {t("util.ayahs", { n: s.ayahs })}</span>
            </span>
            <span className="row gap-sm small">
              <a href={quranComUrl(s.number)} target="_blank" rel="noreferrer" title={t("util.readOn")}>📖</a>
              <Link to={`/explore?surah=${s.number}&type=RECITATION`} title={t("postType.RECITATION")}>🎙</Link>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function UtilitiesPage() {
  const { t } = useI18n();
  return (
    <div className="stack">
      <PageHeader title={t("util.title")} />
      <div className="twocol">
        <div className="twocol-main stack"><PrayerTimes /><SurahIndex /></div>
        <aside className="twocol-aside"><DailyCard /></aside>
      </div>
    </div>
  );
}
