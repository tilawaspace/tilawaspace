import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpenText, Headphones, CheckCircle, ArrowSquareOut } from "@phosphor-icons/react";
import { QiblaCompass } from "../components/Qibla";
import { api, qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { LAST_READ_KEY, quranUrl, useSurahs } from "../lib/quran";
import { DailyCard } from "./Home";
import { PageHeader, Spinner } from "../components/ui";
import { Select } from "../components/Select";

interface City { id: string; nameAr: string; nameEn: string; tz: string }
interface Times {
  date: string;
  hijri: { formatted: string };
  location: { tz: string; lat: number; lng: number };
  tomorrowFajr: { iso: string; local: string };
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
  // Refreshed regularly so the day rolls over at midnight in the chosen city.
  const times = useQuery({ queryKey: ["prayer", params], queryFn: () => api<Times>(`/utilities/prayer-times${qs(params)}`), refetchInterval: 10 * 60_000 });
  const now = useNow();
  const next = useMemo(() => (times.data ? nextPrayer(times.data, now) : null), [times.data, now]);

  const locate = () =>
    navigator.geolocation?.getCurrentPosition((p) => setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {});

  return (
    <section className="card">
      <div className="row between wrap gap-sm prayer-head">
        <h2>{t("util.prayerTimes")}</h2>
        <div className="row gap-sm wrap prayer-controls">
          <Select
            value={coords ? "" : city}
            onChange={(e) => {
              setCoords(null);
              setCity(e.target.value);
              try { localStorage.setItem(CITY_KEY, e.target.value); } catch { /* ignore */ }
            }}
          >
            {coords && <option value="">📍</option>}
            {cities.data?.cities.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.nameAr : c.nameEn}</option>)}
          </Select>
          <Select value={madhab} onChange={(e) => setMadhab(e.target.value as "shafi" | "hanafi")}>
            <option value="shafi">{t("util.asrStandard")}</option>
            <option value="hanafi">{t("util.asrHanafi")}</option>
          </Select>
          <button className="btn btn-ghost" onClick={locate}>📍 {t("util.useLocation")}</button>
        </div>
      </div>
      {times.isLoading ? (
        <div className="mt"><Spinner /></div>
      ) : times.data ? (
        <>
          <p className="muted">{times.data.hijri.formatted} · <span dir="ltr">{times.data.date}</span> · {tx("method", times.data.method)}</p>
          {next && <NextPrayerCard next={next} now={now} />}
          <div className="prayer-grid">
            {(Object.keys(times.data.times) as Array<keyof Times["times"]>).map((k) => (
              <div key={k} className={`prayer ${next && !next.tomorrow && next.key === k ? "next" : ""} ${next?.current === k ? "current" : ""}`}>
                <span>{tx("prayer", k)}</span>
                <strong dir="ltr">{times.data!.times[k].local}</strong>
                {next && !next.tomorrow && next.key === k && <span className="small">{t("util.next")}</span>}
              </div>
            ))}
          </div>
          <QiblaCompass bearing={times.data.qibla} lat={times.data.location.lat} lng={times.data.location.lng} precise={!!coords} />
          <Link to="/qibla" className="btn btn-ghost btn-sm mt-sm"><ArrowSquareOut size={16} /> {t("qibla.openPage")}</Link>
        </>
      ) : null}
    </section>
  );
}

const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
type PrayerKey = (typeof PRAYERS)[number];
interface Next { key: PrayerKey; at: number; local: string; prevAt: number; tomorrow: boolean; current: PrayerKey | null; currentSince: number }

/** The next prayer, the one before it (for the progress bar) and the prayer whose time just began. */
function nextPrayer(d: Times, now: number): Next {
  const at = (k: PrayerKey) => new Date(d.times[k].iso).getTime();
  const idx = PRAYERS.findIndex((k) => at(k) > now);
  const passed = idx === -1 ? PRAYERS.length - 1 : idx - 1;
  const current = passed >= 0 ? PRAYERS[passed] : null;
  const currentSince = current ? now - at(current) : Infinity;
  if (idx === -1) {
    // After Isha → tomorrow's Fajr.
    return { key: "fajr", at: new Date(d.tomorrowFajr.iso).getTime(), local: d.tomorrowFajr.local, prevAt: at("isha"), tomorrow: true, current, currentSince };
  }
  const k = PRAYERS[idx];
  // Before Fajr: the previous prayer was yesterday's Isha (≈ today's Isha − 24 h).
  const prevAt = idx === 0 ? at("isha") - 86_400_000 : at(PRAYERS[idx - 1]);
  return { key: k, at: at(k), local: d.times[k].local, prevAt, tomorrow: false, current, currentSince };
}

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const onVis = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return now;
}

const hms = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
};

function NextPrayerCard({ next, now }: { next: Next; now: number }) {
  const { t, tx } = useI18n();
  const left = next.at - now;
  const pct = Math.min(100, Math.max(0, ((now - next.prevAt) / (next.at - next.prevAt)) * 100));
  const justStarted = next.current && next.currentSince < 20 * 60_000;
  return (
    <div className="next-prayer" role="timer" aria-live="off">
      <div className="np-main">
        <span className="np-label">{t("util.nextPrayer")}</span>
        <strong className="np-name">{tx("prayer", next.key)}{next.tomorrow && <small> · {t("util.tomorrow")}</small>}</strong>
        <span className="np-time" dir="ltr">{next.local}</span>
      </div>
      <div className="np-count">
        <span className="np-in">{t("util.startsIn")}</span>
        <strong className="np-clock" dir="ltr">{hms(left)}</strong>
      </div>
      <div className="np-bar" aria-hidden><span style={{ width: `${pct}%` }} /></div>
      {justStarted && (
        <p className="np-now"><CheckCircle size={16} weight="fill" /> {t("util.prayerTimeNow", { name: tx("prayer", next.current!), min: Math.floor(next.currentSince / 60_000) })}</p>
      )}
    </div>
  );
}

function ContinueReading() {
  const { t, lang } = useI18n();
  const { data } = useSurahs();
  const last = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(LAST_READ_KEY) ?? "null") as { s: number; a: number } | null; } catch { return null; }
  }, []);
  return (
    <div className="row wrap gap-sm mt">
      {last && data?.[last.s - 1] && (
        <Link className="btn btn-primary btn-sm" to={quranUrl(last.s, last.a)}>
          <BookOpenText size={16} /> {t("reader.continue")}: {lang === "ar" ? data[last.s - 1].nameAr : data[last.s - 1].nameTranslit} · {t("reader.ayahN", { n: last.a })}
        </Link>
      )}
      <Link className="btn btn-ghost btn-sm" to="/quran/1"><Headphones size={16} /> {t("reader.openMushaf")}</Link>
    </div>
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
        <input type="search" placeholder={t("common.search")} value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <ContinueReading />
      <div className="surah-grid mt">
        {list.map((s) => (
          <div key={s.number} className="surah">
            <span className="surah-num">{s.number}</span>
            <span className="grow">
              <strong className="arabic">{s.nameAr}</strong>
              <span className="muted small d-block">{s.nameTranslit} · {t("util.ayahs", { n: s.ayahs })}</span>
            </span>
            <span className="row gap-sm small">
              {/* Covers the whole card: tapping anywhere opens reading & listening. */}
              <Link to={quranUrl(s.number)} className="surah-open" title={t("reader.read")} aria-label={`${s.nameAr} — ${t("reader.read")}`}>📖</Link>
              <Link to={`/explore?surah=${s.number}&type=RECITATION`} className="surah-rec" title={t("postType.RECITATION")} aria-label={t("postType.RECITATION")}>🎙</Link>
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
