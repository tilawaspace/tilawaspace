import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpenText, Headphones, CheckCircle, ArrowSquareOut } from "@phosphor-icons/react";
import { QiblaCompass } from "../components/Qibla";
import { api } from "../lib/api";
import { CITY_KEY, COORDS_KEY, MADHAB_KEY, nextPrayer, prayerParams, savedCity, savedCoords, savedMadhab, useNow, usePrayerTimes, type Next, type Times } from "../lib/prayer";
import { AdhanToggle } from "../components/Adhan";
import { useI18n } from "../lib/i18n";
import { LAST_READ_KEY, quranUrl, useSurahs } from "../lib/quran";
import { DailyCard } from "./Home";
import { PageHeader } from "../components/ui";
import { Select } from "../components/Select";

interface City { id: string; nameAr: string; nameEn: string; tz: string }

function PrayerTimes() {
  const { t, tx, lang } = useI18n();
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => api<{ cities: City[]; methods: string[] }>("/utilities/cities"), staleTime: Infinity });
  const [city, setCity] = useState(savedCity);
  const [coords, setCoordsState] = useState(savedCoords);
  const [madhab, setMadhabState] = useState(savedMadhab);
  // Choices are remembered so the home banner and the automatic adhan use the same place.
  const setCoords = (c: { lat: number; lng: number } | null) => {
    setCoordsState(c);
    try { if (c) localStorage.setItem(COORDS_KEY, JSON.stringify(c)); else localStorage.removeItem(COORDS_KEY); } catch { /* ignore */ }
  };
  const setMadhab = (m: "shafi" | "hanafi") => { setMadhabState(m); try { localStorage.setItem(MADHAB_KEY, m); } catch { /* ignore */ } };
  const params = prayerParams({ city, coords, madhab, lang });
  const times = usePrayerTimes(params);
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
        <div className="prayer-skeleton">
          <div className="skel-line w60" /><div className="skel-line w40" />
          <div className="skel-card next-prayer" style={{ minHeight: 160 }}><div className="skel-line w50" /><div className="skel-line w30" /></div>
          <div className="prayer-grid">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="prayer"><span className="skel-circle" /><span className="skel-line w60" /><span className="skel-line w40" /></div>)}
          </div>
        </div>
      ) : times.data ? (
        <>
          <p className="muted">{times.data.hijri.formatted} · <span dir="ltr">{times.data.date}</span> · {tx("method", times.data.method)}</p>
          {next && <NextPrayerCard next={next} now={now} />}
          <div className="prayer-grid">
            {(Object.keys(times.data.times) as Array<keyof Times["times"]>).map((k) => (
              <div key={k} className={`prayer ${next && !next.tomorrow && next.key === k ? "next" : ""} ${next?.current === k ? "current" : ""}`} data-prayer={k}>
                <span className="prayer-icon" aria-hidden />
                <span>{tx("prayer", k)}</span>
                <strong dir="ltr">{times.data!.times[k].local}</strong>
                {next && !next.tomorrow && next.key === k && <span className="small">{t("util.next")}</span>}
              </div>
            ))}
          </div>
          <AdhanToggle />
          <QiblaCompass bearing={times.data.qibla} lat={times.data.location.lat} lng={times.data.location.lng} precise={!!coords} />
          <Link to="/qibla" className="btn btn-ghost btn-sm mt-sm"><ArrowSquareOut size={16} /> {t("qibla.openPage")}</Link>
        </>
      ) : null}
    </section>
  );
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
    <div className="next-prayer" data-sky={next.key} role="timer" aria-live="off">
      {/* The sky of the coming prayer: dawn, midday sun, golden afternoon, sunset, night with a crescent. */}
      <span className="np-sun" aria-hidden />
      <svg className="np-city" viewBox="0 0 390 120" preserveAspectRatio="none" aria-hidden>
        <path fill="rgba(10,70,60,.5)" d="M0 120V86h18v-8h10v8h20V70h6v-6h4v6h6v16h26V58c0-10 12-18 22-22 10 4 22 12 22 22v28h22V74h8v-8h4v8h8v12h30V40l3-8 3 8v46h20V64c0-14 16-24 30-30 14 6 30 16 30 30v22h18V78h10v8h28v34z" />
        <path fill="#0f5f4a" d="M0 120v-18h30v-6h12v6h40V88c0-8 10-14 18-17 8 3 18 9 18 17v14h34V60l4-10 4 10v42h40V82c0-12 14-21 26-26 12 5 26 14 26 26v20h28V92h10v10h32V76l3-7 3 7v26h62v18z" />
      </svg>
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
