import { Router } from "express";
import { createRequire } from "node:module";
import countries from "i18n-iso-countries";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, type CalculationParameters } from "adhan";
import { CITY_AR } from "../data/cities-ar.js";
import { hijriDate } from "./utilities.js";
import { notFound } from "../lib/errors.js";

/**
 * Prayer-time pages for cities (/prayer-times/{country}/{city}): today's and the week's times,
 * the Hijri date, the qibla, computed on the server with the method each country follows.
 * Cities: GeoNames (all-the-cities) with ≥ 100,000 people, and ≥ 20,000 in the Arab countries.
 */
export const prayerCitiesRouter = Router();

const require = createRequire(import.meta.url);

/**
 * Coordinates → time zone. Loaded on first use, never at start-up: if the package is missing on a
 * server the site keeps running and the zone falls back to the solar offset of the longitude.
 */
let tzlookup: ((lat: number, lng: number) => string) | null | undefined;
function zoneOf(lat: number, lng: number): string {
  if (tzlookup === undefined) {
    try { tzlookup = require("@photostructure/tz-lookup") as (lat: number, lng: number) => string; } catch { tzlookup = null; }
  }
  if (tzlookup) { try { return tzlookup(lat, lng); } catch { /* ocean */ } }
  const off = Math.round(lng / 15);
  return off === 0 ? "UTC" : `Etc/GMT${off > 0 ? "-" : "+"}${Math.abs(off)}`;
}
countries.registerLocale(require("i18n-iso-countries/langs/en.json"));
countries.registerLocale(require("i18n-iso-countries/langs/ar.json"));

const ARAB = new Set(["SA", "EG", "AE", "QA", "KW", "BH", "OM", "YE", "JO", "PS", "LB", "SY", "IQ", "SD", "LY", "TN", "DZ", "MA", "MR", "SO", "DJ", "KM"]);

/** The calculation each country's mosques follow (and the Hanafi Asr where it is the norm). */
const METHOD_BY_COUNTRY: Record<string, keyof typeof CalculationMethod> = {
  SA: "UmmAlQura", YE: "UmmAlQura", BH: "UmmAlQura", OM: "UmmAlQura",
  EG: "Egyptian", SD: "Egyptian", LY: "Egyptian", SY: "Egyptian", LB: "Egyptian", IQ: "Egyptian", JO: "Egyptian", PS: "Egyptian", SO: "Egyptian", DJ: "Egyptian", KM: "Egyptian",
  AE: "Dubai", QA: "Qatar", KW: "Kuwait",
  PK: "Karachi", IN: "Karachi", BD: "Karachi", AF: "Karachi", LK: "Karachi", NP: "Karachi",
  TR: "Turkey", IR: "Tehran", MY: "Singapore", SG: "Singapore", ID: "Singapore", BN: "Singapore",
  US: "NorthAmerica", CA: "NorthAmerica", GB: "MoonsightingCommittee", IE: "MoonsightingCommittee",
};
const HANAFI = new Set(["PK", "IN", "BD", "AF"]);
/** North Africa: Fajr 18°, Isha 17° (as the ministries publish). */
const MAGHREB = new Set(["MA", "DZ", "TN", "MR"]);

export function paramsFor(country: string): { params: CalculationParameters; method: string } {
  if (MAGHREB.has(country)) {
    const p = CalculationMethod.Other();
    p.fajrAngle = 18; p.ishaAngle = 17;
    return { params: p, method: "Maghreb" };
  }
  const m = METHOD_BY_COUNTRY[country] ?? "MuslimWorldLeague";
  const params = (CalculationMethod[m] as () => CalculationParameters)();
  // Dhuhr at the sun's zenith, as the mosques' calendars give it (the library adds a minute by default).
  params.methodAdjustments = { ...params.methodAdjustments, dhuhr: 0 };
  return { params, method: m };
}

export interface PrayerCity {
  slug: string; country: string; nameEn: string; nameAr: string;
  lat: number; lng: number; tz: string; population: number;
}

interface RawCity { cityId: number; name: string; country: string; population: number; loc: { coordinates: [number, number] } }

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let cities: PrayerCity[] | null = null;
let bySlug: Map<string, PrayerCity> | null = null;

/** The cities that get a page (built once, on first use). */
export function prayerCities(): PrayerCity[] {
  if (cities) return cities;
  const all = require("all-the-cities") as RawCity[];
  const picked = all
    .filter((c) => c.population >= 100_000 || (ARAB.has(c.country) && c.population >= 20_000) || CITY_AR[c.country]?.[c.name])
    .sort((a, b) => b.population - a.population);
  const seen = new Set<string>();
  const out: PrayerCity[] = [];
  for (const c of picked) {
    let slug = slugify(c.name);
    if (!slug) continue;
    const key = `${c.country.toLowerCase()}/${slug}`;
    // Same name twice in a country: the bigger one keeps the plain address.
    if (seen.has(key)) slug = `${slug}-${c.cityId}`;
    seen.add(`${c.country.toLowerCase()}/${slug}`);
    const [lng, lat] = c.loc.coordinates;
    const tz = zoneOf(lat, lng);
    out.push({ slug, country: c.country, nameEn: c.name, nameAr: CITY_AR[c.country]?.[c.name] ?? c.name, lat, lng, tz, population: c.population });
  }
  cities = out;
  bySlug = new Map(out.map((c) => [`${c.country.toLowerCase()}/${c.slug}`, c]));
  return out;
}

/**
 * The calculation the mosques around a point follow: the country of the nearest listed city (within
 * ~400 km), so a phone's location in Cairo gets Egypt's method like the Cairo page does.
 */
const pointCountry = new Map<string, string | null>();
export function paramsForPoint(lat: number, lng: number): { params: CalculationParameters; method: string } | null {
  const key = `${lat.toFixed(1)},${lng.toFixed(1)}`;
  let country = pointCountry.get(key);
  if (country === undefined) {
    let best: PrayerCity | null = null;
    let bestD = Infinity;
    const k = Math.cos((lat * Math.PI) / 180);
    for (const c of prayerCities()) {
      const d = (c.lat - lat) ** 2 + ((c.lng - lng) * k) ** 2;
      if (d < bestD) { bestD = d; best = c; }
    }
    country = best && Math.sqrt(bestD) * 111 < 400 ? best.country : null;
    pointCountry.set(key, country);
    if (pointCountry.size > 5000) pointCountry.delete(pointCountry.keys().next().value as string);
  }
  return country ? paramsFor(country) : null;
}

export function findPrayerCity(country: string, slug: string): PrayerCity | undefined {
  prayerCities();
  return bySlug!.get(`${country.toLowerCase()}/${slug.toLowerCase()}`);
}

export const countryName = (code: string, lang: "ar" | "en") => countries.getName(code, lang) ?? code;
export const cityPath = (c: PrayerCity) => `/prayer-times/${c.country.toLowerCase()}/${c.slug}`;

const NAMES = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;

/** One day's times for a city (local "HH:MM" and the exact moment). */
export function cityDay(c: PrayerCity, dateStr: string) {
  const { params, method } = paramsFor(c.country);
  params.madhab = HANAFI.has(c.country) ? Madhab.Hanafi : Madhab.Shafi;
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = new PrayerTimes(new Coordinates(c.lat, c.lng), new Date(y, m - 1, d), params);
  const fmt = (x: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: c.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(x);
  return {
    date: dateStr,
    hijri: hijriDate(new Date(Date.UTC(y, m - 1, d, 12)), "ar").formatted,
    hijriEn: hijriDate(new Date(Date.UTC(y, m - 1, d, 12)), "en").formatted,
    method,
    madhab: HANAFI.has(c.country) ? "hanafi" : "shafi",
    times: Object.fromEntries(NAMES.map((n) => [n, { iso: t[n].toISOString(), local: fmt(t[n]) }])) as Record<(typeof NAMES)[number], { iso: string; local: string }>,
  };
}

/** Today in the city's own time zone (yyyy-mm-dd), and the following days. */
export function cityDates(c: PrayerCity, days: number): string[] {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: c.tz }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return Array.from({ length: days }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

/** Great-circle distance to the Kaaba (km). */
function kaabaKm(lat: number, lng: number) {
  const R = 6371, toR = Math.PI / 180, k = [21.4225, 39.8262];
  const a = Math.sin(((k[0] - lat) * toR) / 2) ** 2 + Math.cos(lat * toR) * Math.cos(k[0] * toR) * Math.sin(((k[1] - lng) * toR) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

const brief = (c: PrayerCity) => ({ slug: c.slug, country: c.country, nameAr: c.nameAr, nameEn: c.nameEn });

prayerCitiesRouter.get("/prayer-cities/:country/:slug", (req, res) => {
  const c = findPrayerCity(req.params.country, req.params.slug);
  if (!c) throw notFound("City");
  const dates = cityDates(c, 7);
  const week = dates.map((d) => cityDay(c, d));
  const nearby = prayerCities().filter((x) => x.country === c.country && x !== c).slice(0, 18).map(brief);
  res.set("Cache-Control", "public, max-age=900");
  res.json({
    city: { ...brief(c), lat: c.lat, lng: c.lng, tz: c.tz, countryAr: countryName(c.country, "ar"), countryEn: countryName(c.country, "en") },
    today: week[0],
    tomorrowFajr: cityDay(c, cityDates(c, 2)[1]).times.fajr,
    week,
    qibla: Math.round(Qibla(new Coordinates(c.lat, c.lng)) * 10) / 10,
    kaabaKm: kaabaKm(c.lat, c.lng),
    nearby,
  });
});

/** Every country with its cities (the biggest first), for the directory page. */
prayerCitiesRouter.get("/prayer-cities", (_req, res) => {
  const groups = new Map<string, PrayerCity[]>();
  for (const c of prayerCities()) {
    const g = groups.get(c.country);
    if (g) g.push(c); else groups.set(c.country, [c]);
  }
  const list = [...groups].map(([code, cs]) => ({ code, ar: countryName(code, "ar"), en: countryName(code, "en"), arab: ARAB.has(code), cities: cs.slice(0, 40).map(brief), total: cs.length }));
  list.sort((a, b) => Number(b.arab) - Number(a.arab) || b.total - a.total);
  res.set("Cache-Control", "public, max-age=86400");
  res.json({ countries: list });
});
