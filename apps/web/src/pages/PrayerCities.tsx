import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { PageHeader, Spinner } from "../components/ui";

type Name = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";
const NAMES: Name[] = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
const LABEL: Record<Name, [string, string]> = {
  fajr: ["الفجر", "Fajr"], sunrise: ["الشروق", "Sunrise"], dhuhr: ["الظهر", "Dhuhr"], asr: ["العصر", "Asr"], maghrib: ["المغرب", "Maghrib"], isha: ["العشاء", "Isha"],
};
const METHOD: Record<string, [string, string]> = {
  Egyptian: ["الهيئة المصرية العامة للمساحة", "Egyptian General Authority of Survey"],
  UmmAlQura: ["تقويم أم القرى", "Umm al-Qura"],
  Dubai: ["دائرة الشؤون الإسلامية بدبي", "Dubai"],
  Qatar: ["وزارة الأوقاف القطرية", "Qatar"],
  Kuwait: ["وزارة الأوقاف الكويتية", "Kuwait"],
  Karachi: ["جامعة العلوم الإسلامية بكراتشي", "University of Islamic Sciences, Karachi"],
  Turkey: ["رئاسة الشؤون الدينية التركية", "Diyanet (Turkey)"],
  Tehran: ["معهد الجيوفيزياء بطهران", "Institute of Geophysics, Tehran"],
  Singapore: ["مجلس الشؤون الإسلامية بسنغافورة (ماليزيا وإندونيسيا)", "MUIS Singapore (Malaysia, Indonesia)"],
  NorthAmerica: ["الجمعية الإسلامية لأمريكا الشمالية ISNA", "ISNA (North America)"],
  MoonsightingCommittee: ["لجنة رؤية الهلال", "Moonsighting Committee"],
  Maghreb: ["وزارات الأوقاف في المغرب العربي (١٨° / ١٧°)", "Maghreb ministries (18° / 17°)"],
  MuslimWorldLeague: ["رابطة العالم الإسلامي", "Muslim World League"],
};

interface Brief { slug: string; country: string; nameAr: string; nameEn: string }
interface Day { date: string; hijri: string; hijriEn: string; method: string; madhab: string; times: Record<Name, { iso: string; local: string }> }
interface CityData {
  city: Brief & { lat: number; lng: number; tz: string; countryAr: string; countryEn: string };
  today: Day; tomorrowFajr: { iso: string; local: string }; week: Day[]; qibla: number; kaabaKm: number; nearby: Brief[];
}

const cityLink = (c: Brief) => `/prayer-times/${c.country.toLowerCase()}/${c.slug}`;

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
}

/** Prayer times of one city: today (with the next prayer and a countdown), the week, the qibla. */
export function PrayerCityPage() {
  const { country = "", slug = "" } = useParams();
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const d = (s: string) => (ar ? s.replace(/\d/g, (x) => "٠١٢٣٤٥٦٧٨٩"[Number(x)]) : s);
  const q = useQuery({ queryKey: ["prayer-city", country, slug], queryFn: () => api<CityData>(`/prayer-cities/${country}/${slug}`) });
  const now = useNow();

  const next = useMemo(() => {
    if (!q.data) return null;
    const list = NAMES.filter((n) => n !== "sunrise").map((n) => ({ n, at: Date.parse(q.data.today.times[n].iso) }));
    return list.find((x) => x.at > now) ?? { n: "fajr" as Name, at: Date.parse(q.data.tomorrowFajr.iso) };
  }, [q.data, now]);

  if (q.isLoading) return <div className="center" style={{ padding: 40 }}><Spinner /></div>;
  if (!q.data) return <div className="card"><p>{L("لم نجد هذه المدينة.", "City not found.")} <Link to="/prayer-times">{L("كل المدن", "All cities")}</Link></p></div>;

  const { city, today, week } = q.data;
  const name = ar ? city.nameAr : city.nameEn;
  const left = next ? Math.max(0, next.at - now) : 0;
  const hh = Math.floor(left / 3_600_000), mm = Math.floor((left % 3_600_000) / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(ar ? "ar" : "en", { weekday: "long", day: "numeric", month: "long" });
  const shortDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(ar ? "ar" : "en", { weekday: "short", day: "numeric", month: "short" });

  return (
    <div className="pc-page">
      <nav className="pc-crumbs small muted">
        <Link to="/prayer-times">{L("مواقيت الصلاة في المدن", "Prayer times by city")}</Link> › <Link to={`/prayer-times#${city.country.toLowerCase()}`}>{ar ? city.countryAr : city.countryEn}</Link> › <span>{name}</span>
      </nav>
      <PageHeader
        title={L(`مواقيت الصلاة في ${name} اليوم`, `Prayer times in ${name} today`)}
        subtitle={`${weekday(today.date)} · ${ar ? today.hijri : today.hijriEn}`}
      />

      {next && (
        <section className="pc-next card">
          <span className="muted">{L("الصلاة القادمة", "Next prayer")}</span>
          <b>{ar ? LABEL[next.n][0] : LABEL[next.n][1]}</b>
          <span className="pc-count" dir="ltr">{d(`${pad(hh)}:${pad(mm)}:${pad(ss)}`)}</span>
        </section>
      )}

      <section className="pc-today">
        {NAMES.map((n) => (
          <div key={n} className={`pc-time ${next?.n === n && Date.parse(today.times[n].iso) > now ? "next" : ""} ${n === "sunrise" ? "sun" : ""}`}>
            <span>{ar ? LABEL[n][0] : LABEL[n][1]}</span>
            <b dir="ltr">{d(today.times[n].local)}</b>
          </div>
        ))}
      </section>

      <section className="card pc-week">
        <h2>{L(`مواقيت الصلاة في ${name} هذا الأسبوع`, `Prayer times in ${name} this week`)}</h2>
        <div className="pc-table-wrap">
          <table className="pc-table">
            <thead><tr><th>{L("اليوم", "Day")}</th>{NAMES.map((n) => <th key={n}>{ar ? LABEL[n][0] : LABEL[n][1]}</th>)}</tr></thead>
            <tbody>
              {week.map((w, i) => (
                <tr key={w.date} className={i === 0 ? "today" : ""}>
                  <td><b>{shortDay(w.date)}</b><small>{ar ? w.hijri : w.hijriEn}</small></td>
                  {NAMES.map((n) => <td key={n} dir="ltr">{d(w.times[n].local)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card pc-info">
        <div><span className="muted">{L("اتجاه القبلة", "Qibla direction")}</span><b>{d(String(q.data.qibla))}° {L("من الشمال", "from north")}</b><small className="muted">{L(`المسافة إلى الكعبة ${d(q.data.kaabaKm.toLocaleString("en"))} كم`, `${q.data.kaabaKm.toLocaleString("en")} km to the Kaaba`)}</small><Link to="/qibla">{L("افتح بوصلة القبلة ←", "Open the qibla compass →")}</Link></div>
        <div><span className="muted">{L("طريقة الحساب", "Calculation method")}</span><b>{(METHOD[today.method] ?? [today.method, today.method])[ar ? 0 : 1]}</b><small className="muted">{today.madhab === "hanafi" ? L("العصر على المذهب الحنفي", "Asr: Hanafi") : L("العصر على مذهب الجمهور", "Asr: standard (Shafi'i, Maliki, Hanbali)")}</small></div>
        <div><span className="muted">{L("الأذان في وقته", "The adhan on time")}</span><b>{L("تطبيق مجتمع تلاوة", "The TilawaSpace app")}</b><small className="muted">{L("الأذان بأصوات كبار المؤذنين، ويعمل بدون إنترنت، مع ودجت للمواقيت.", "The adhan by renowned muezzins, offline, with a prayer-times widget.")}</small><Link to="/app">{L("حمّل التطبيق ←", "Get the app →")}</Link></div>
      </section>

      {q.data.nearby.length > 0 && (
        <section className="card">
          <h2>{L(`مواقيت الصلاة في مدن ${city.countryAr} الأخرى`, `Prayer times in other cities of ${city.countryEn}`)}</h2>
          <div className="pc-links">{q.data.nearby.map((c) => <Link key={c.slug} to={cityLink(c)}>{ar ? c.nameAr : c.nameEn}</Link>)}</div>
        </section>
      )}
      <p className="muted small">{L(`المواقيت محسوبة لإحداثيات ${name} وبتوقيتها المحلي (${city.tz}). قد تختلف دقيقة أو دقيقتين عن تقويم مسجدك.`, `Times are computed for ${name}'s coordinates in its local time (${city.tz}); they may differ by a minute or two from your mosque's calendar.`)}</p>
    </div>
  );
}

interface Country { code: string; ar: string; en: string; arab: boolean; cities: Brief[]; total: number }

/** Every country and its cities: the entry to the city pages (and a search). */
export function PrayerCitiesPage() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const q = useQuery({ queryKey: ["prayer-cities"], queryFn: () => api<{ countries: Country[] }>("/prayer-cities"), staleTime: Infinity });
  const [term, setTerm] = useState("");
  const fold = (s: string) => s.toLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  const shown = useMemo(() => {
    const all = q.data?.countries ?? [];
    const t = fold(term.trim());
    if (!t) return all;
    return all
      .map((c) => ({ ...c, cities: fold(c.ar + c.en).includes(t) ? c.cities : c.cities.filter((x) => fold(x.nameAr + " " + x.nameEn).includes(t)) }))
      .filter((c) => c.cities.length);
  }, [q.data, term]);

  return (
    <div className="pc-page">
      <PageHeader title={L("مواقيت الصلاة في جميع المدن", "Prayer times in every city")} subtitle={L("اختر مدينتك لمواقيت اليوم والأسبوع بطريقة الحساب المعتمدة في بلدك.", "Pick your city for today's and this week's times, by your country's method.")} />
      <label className="pc-search">
        <MagnifyingGlass size={18} />
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={L("ابحث عن مدينتك أو دولتك", "Search your city or country")} />
      </label>
      {q.isLoading && <div className="center"><Spinner /></div>}
      {shown.map((c) => (
        <section key={c.code} id={c.code.toLowerCase()} className="card">
          <h2>{L(`مواقيت الصلاة في ${c.ar}`, `Prayer times in ${c.en}`)}</h2>
          <div className="pc-links">{c.cities.map((x) => <Link key={x.slug} to={cityLink(x)}>{ar ? x.nameAr : x.nameEn}</Link>)}</div>
        </section>
      ))}
    </div>
  );
}
