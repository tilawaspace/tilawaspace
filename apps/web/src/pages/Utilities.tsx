import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { magvar } from "magvar";
import { Compass, BookOpenText, Headphones, CheckCircle } from "@phosphor-icons/react";
import { api, qs } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { LAST_READ_KEY, quranUrl, useSurahs } from "../lib/quran";
import { DailyCard } from "./Home";
import { PageHeader, Spinner } from "../components/ui";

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

/**
 * Qibla: the great-circle bearing to the Kaaba from true north. On phones the live compass
 * converts the magnetic heading to true north using the World Magnetic Model (WMM2025).
 */
function QiblaCompass({ bearing, lat, lng, precise }: { bearing: number; lat: number; lng: number; precise: boolean }) {
  const { t, fmtNum } = useI18n();
  const [mode, setMode] = useState<"off" | "waiting" | "live" | "unsupported" | "denied">("off");
  const [heading, setHeading] = useState<number | null>(null);
  const [lowAccuracy, setLowAccuracy] = useState(false);
  const declination = useMemo(() => magvar(lat, lng), [lat, lng]);
  const smooth = useRef<number | null>(null);
  const permissionRefused = useRef(false);
  // Distance to the Kaaba (haversine): inside the Haram the bearing is meaningless — face the Kaaba.
  const kaabaKm = useMemo(() => {
    const r = (d: number) => (d * Math.PI) / 180;
    const dφ = r(21.4225241 - lat), dλ = r(39.8261818 - lng);
    const h = Math.sin(dφ / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(21.4225241)) * Math.sin(dλ / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }, [lat, lng]);
  const buzzed = useRef(false);
  const canSense = typeof window !== "undefined" && "DeviceOrientationEvent" in window;

  useEffect(() => {
    if (mode !== "waiting" && mode !== "live") return;
    const screenAngle = () => (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0);
    const update = (magnetic: number) => {
      const trueHeading = (magnetic + declination + screenAngle() + 360) % 360;
      // Circular low-pass filter so the dial doesn't jitter.
      const prev = smooth.current;
      const next = prev === null ? trueHeading : prev + ((((trueHeading - prev) % 360) + 540) % 360 - 180) * 0.25;
      smooth.current = (next + 360) % 360;
      setHeading(smooth.current);
      setMode("live");
    };
    const onIOS = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
      if (typeof ev.webkitCompassHeading === "number") {
        setLowAccuracy((ev.webkitCompassAccuracy ?? 0) < 0 || (ev.webkitCompassAccuracy ?? 0) > 20);
        update(ev.webkitCompassHeading);
      }
    };
    const onAbsolute = (e: DeviceOrientationEvent) => { if (e.absolute && e.alpha !== null) update(360 - e.alpha); };
    window.addEventListener("deviceorientationabsolute", onAbsolute as EventListener);
    window.addEventListener("deviceorientation", onIOS);
    const timer = setTimeout(() => setMode((m) => (m === "waiting" ? (permissionRefused.current ? "denied" : "unsupported") : m)), 3000);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onAbsolute as EventListener);
      window.removeEventListener("deviceorientation", onIOS);
      clearTimeout(timer);
    };
  }, [mode === "off" || mode === "unsupported" || mode === "denied" ? "idle" : "on", declination]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<"granted" | "denied"> };
    permissionRefused.current = false;
    // iOS asks for motion access; other browsers may expose the same call yet still deliver readings,
    // so keep listening and only report "denied" if nothing arrives.
    if (typeof DOE.requestPermission === "function") {
      try { permissionRefused.current = (await DOE.requestPermission()) !== "granted"; } catch { permissionRefused.current = true; }
    }
    smooth.current = null;
    buzzed.current = false;
    setMode("waiting");
  };

  const live = mode === "live" && heading !== null;
  const diff = live ? ((((bearing - heading!) % 360) + 540) % 360) - 180 : 0;
  const aligned = live && Math.abs(diff) <= 3;
  useEffect(() => {
    if (aligned && !buzzed.current) { buzzed.current = true; navigator.vibrate?.(60); }
    if (!aligned && Math.abs(diff) > 10) buzzed.current = false;
  }, [aligned, diff]);

  if (kaabaKm < 3)
    return (
      <div className="qibla mt">
        <div className="grow stack-sm">
          <h3>{t("util.qibla")}</h3>
          <p>🕋 {t("util.inHaram")}</p>
        </div>
      </div>
    );

  return (
    <div className={`qibla mt ${aligned ? "aligned" : ""}`}>
      <div className="compass2" aria-hidden>
        <div className="c-dial" style={{ transform: `rotate(${live ? -heading! : 0}deg)` }}>
          {["N", "E", "S", "W"].map((d, i) => <span key={d} className={`c-cardinal c-${d}`} style={{ transform: `rotate(${i * 90}deg)` }}><b style={{ transform: `rotate(${live ? heading! - i * 90 : -i * 90}deg)` }}>{d}</b></span>)}
          {Array.from({ length: 36 }, (_, i) => <span key={i} className={`c-tick ${i % 9 === 0 ? "major" : ""}`} style={{ transform: `rotate(${i * 10}deg)` }} />)}
          <div className="c-qibla" style={{ transform: `rotate(${bearing}deg)` }}>
            <span className="c-line" />
            <span className="c-kaaba">🕋</span>
          </div>
        </div>
        <span className="c-phone" />
      </div>
      <div className="grow stack-sm">
        <h3>{t("util.qibla")}</h3>
        <p><strong dir="ltr">{fmtNum(bearing)}°</strong> {t("util.fromTrueNorth")}</p>
        {live ? (
          <p className={`small ${aligned ? "ok-text" : ""}`}>
            {aligned ? `✓ ${t("util.facingQibla")}` : t(diff > 0 ? "util.turnRight" : "util.turnLeft", { deg: fmtNum(Math.round(Math.abs(diff))) })}
          </p>
        ) : (
          <p className="small muted">{t("util.qiblaHow")}</p>
        )}
        {canSense && mode !== "live" && (
          <button className="btn btn-ghost btn-sm" onClick={start} disabled={mode === "waiting"}><Compass size={16} /> {mode === "waiting" ? t("util.compassWaiting") : t("util.useCompass")}</button>
        )}
        {mode === "unsupported" && <p className="small muted">{t("util.compassUnsupported")}</p>}
        {mode === "denied" && <p className="small danger-text">{t("util.compassDenied")}</p>}
        {live && (
          <p className="small muted">
            {lowAccuracy ? `⚠️ ${t("util.calibrate")}` : t("util.compassTips")} · {t("util.declination", { deg: fmtNum(Math.round(declination * 10) / 10) })}
          </p>
        )}
        {!precise && <p className="small muted">{t("util.qiblaCityNote")}</p>}
      </div>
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
        <input placeholder={t("common.search")} value={filter} onChange={(e) => setFilter(e.target.value)} />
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
              <Link to={quranUrl(s.number)} title={t("reader.read")} aria-label={t("reader.read")}>📖</Link>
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
