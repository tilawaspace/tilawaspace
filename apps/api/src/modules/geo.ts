import { Router } from "express";
import { createRequire } from "node:module";
import { z } from "zod";
import countries from "i18n-iso-countries";
import { notFound } from "../lib/errors.js";
import { CITY_AR } from "../data/cities-ar.js";

/**
 * Countries (ISO 3166, Arabic + English names) and cities (GeoNames, populated places
 * with population ≥ 1,000 via the `all-the-cities` dataset). Served by the API so the
 * website bundle stays small.
 */
export const geoRouter = Router();

const require = createRequire(import.meta.url);
countries.registerLocale(require("i18n-iso-countries/langs/en.json"));
countries.registerLocale(require("i18n-iso-countries/langs/ar.json"));

interface RawCity { name: string; country: string; population: number }
let byCountry: Map<string, Array<{ name: string; population: number; key: string }>> | null = null;

/** Arabic names of the main cities (keyed by the dataset's own name), shown on the Arabic site. */
/** Arabic search folding: no diacritics, unified alef/ya/ta marbuta. */
const foldAr = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Lazily index the ~135k cities by country, de-duplicated and sorted by population. */
function cityIndex() {
  if (byCountry) return byCountry;
  const all = require("all-the-cities") as RawCity[];
  const map = new Map<string, Map<string, { name: string; population: number; key: string }>>();
  for (const c of all) {
    let m = map.get(c.country);
    if (!m) map.set(c.country, (m = new Map()));
    const prev = m.get(c.name);
    if (!prev || prev.population < c.population) m.set(c.name, { name: c.name, population: c.population, key: fold(c.name) });
  }
  byCountry = new Map([...map].map(([k, v]) => [k, [...v.values()].sort((a, b) => b.population - a.population)]));
  return byCountry;
}

/**
 * Palestine appears twice in the list, both with the Palestinian flag:
 *  - PS: «فلسطين» / "Palestine";
 *  - IL: renamed «الأراضي الفلسطينية المحتلة» / "Occupied Palestinian Territories".
 * The name "Israel" is never shown; it and its Arabic name resolve to the IL entry.
 */
export const PALESTINE = { code: "PS", en: "Palestine", ar: "فلسطين" } as const;
export const OCCUPIED_PALESTINE = { code: "IL", en: "Occupied Palestinian Territories", ar: "الأراضي الفلسطينية المحتلة" } as const;
const aliases = (list: Array<string | undefined>) => new Set(list.filter(Boolean).map((x) => String(x).toLowerCase()));
const PALESTINE_ALIASES = aliases([
  PALESTINE.en, PALESTINE.ar, "State of Palestine", "Palestine, State of", "دولة فلسطين", "PS",
  countries.getName("PS", "en"), countries.getName("PS", "ar"),
]);
const OCCUPIED_ALIASES = aliases([
  OCCUPIED_PALESTINE.en, OCCUPIED_PALESTINE.ar, "Occupied Palestinian Territory", "Palestinian Territories", "الأراضي الفلسطينية",
  "IL", countries.getName("IL", "en"), countries.getName("IL", "ar"),
]);
const canonicalCode = (code: string) => code.toUpperCase();
export const isOfferedCountry = (code: string) => countries.isValid(canonicalCode(code));

const COUNTRY_LIST = Object.keys(countries.getAlpha2Codes())
  .map((code) =>
    code === PALESTINE.code ? { ...PALESTINE }
    : code === OCCUPIED_PALESTINE.code ? { ...OCCUPIED_PALESTINE }
    : { code, en: countries.getName(code, "en") ?? code, ar: countries.getName(code, "ar") ?? code },
  )
  .sort((a, b) => a.en.localeCompare(b.en));

geoRouter.get("/countries", (_req, res) => {
  res.set("Cache-Control", "public, max-age=86400");
  res.json({ countries: COUNTRY_LIST });
});

geoRouter.get("/countries/:code/cities", (req, res) => {
  const code = canonicalCode(String(req.params.code));
  if (!isOfferedCountry(code)) throw notFound("Country");
  const { q, limit } = z
    .object({ q: z.string().max(80).optional(), limit: z.coerce.number().int().min(1).max(500).default(60) })
    .parse(req.query);
  const list = cityIndex().get(code) ?? [];
  const arNames = CITY_AR[code] ?? {};
  const needle = q ? fold(q.trim()) : "";
  const needleAr = q ? foldAr(q) : "";
  const arOf = (name: string) => (arNames[name] ? foldAr(arNames[name]) : "");
  const starts = needle ? list.filter((c) => c.key.startsWith(needle) || (needleAr && arOf(c.name).startsWith(needleAr))) : list;
  const contains = needle
    ? list.filter((c) => !starts.includes(c) && (c.key.includes(needle) || (needleAr && arOf(c.name).includes(needleAr))))
    : [];
  const cities = [...starts, ...contains].slice(0, limit).map((c) => c.name);
  const ar = Object.fromEntries(cities.filter((n) => arNames[n]).map((n) => [n, arNames[n]]));
  res.set("Cache-Control", "public, max-age=86400");
  res.json({ total: list.length, cities, ar });
});

/** Resolve a country given as ISO code or English/Arabic name → canonical English name. */
export function normalizeCountry(input?: string | null): string | null | undefined {
  if (input == null || input === "") return input === "" ? null : input;
  const t = input.trim();
  if (PALESTINE_ALIASES.has(t.toLowerCase())) return PALESTINE.en;
  if (OCCUPIED_ALIASES.has(t.toLowerCase())) return OCCUPIED_PALESTINE.en;
  const byCode = COUNTRY_LIST.find((c) => c.code === t.toUpperCase());
  if (byCode) return byCode.en;
  const byName = COUNTRY_LIST.find((c) => c.en.toLowerCase() === t.toLowerCase() || c.ar === t);
  return byName ? byName.en : t;
}
