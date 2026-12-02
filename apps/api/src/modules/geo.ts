import { Router } from "express";
import { createRequire } from "node:module";
import { z } from "zod";
import countries from "i18n-iso-countries";
import { notFound } from "../lib/errors.js";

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
  // Cities recorded under IL are listed under Palestine.
  for (const code of MERGED_INTO_PALESTINE) {
    const from = map.get(code);
    if (!from) continue;
    let to = map.get(PALESTINE.code);
    if (!to) map.set(PALESTINE.code, (to = new Map()));
    for (const [name, c] of from) if (!to.has(name) || to.get(name)!.population < c.population) to.set(name, c);
    map.delete(code);
  }
  byCountry = new Map([...map].map(([k, v]) => [k, [...v.values()].sort((a, b) => b.population - a.population)]));
  return byCountry;
}

/**
 * Palestine: shown as "Occupied Palestinian Territories" / «الأراضي الفلسطينية المحتلة» with the
 * Palestinian flag (code PS). The code IL and any of its names resolve to the same entry,
 * and its cities are listed under it.
 */
export const PALESTINE = { code: "PS", en: "Occupied Palestinian Territories", ar: "الأراضي الفلسطينية المحتلة" } as const;
const MERGED_INTO_PALESTINE = new Set(["IL"]);
const PALESTINE_ALIASES = new Set(
  [
    PALESTINE.en, PALESTINE.ar, "Palestine", "State of Palestine", "Palestine, State of", "Palestinian Territories",
    "Occupied Palestinian Territory", "فلسطين", "دولة فلسطين", "الأراضي الفلسطينية", "PS", "IL",
    countries.getName("PS", "en"), countries.getName("PS", "ar"), countries.getName("IL", "en"), countries.getName("IL", "ar"),
  ].filter(Boolean).map((x) => String(x).toLowerCase()),
);
const canonicalCode = (code: string) => (MERGED_INTO_PALESTINE.has(code.toUpperCase()) ? PALESTINE.code : code.toUpperCase());
export const isOfferedCountry = (code: string) => countries.isValid(canonicalCode(code));

const COUNTRY_LIST = Object.keys(countries.getAlpha2Codes())
  .filter((code) => !MERGED_INTO_PALESTINE.has(code))
  .map((code) =>
    code === PALESTINE.code
      ? { ...PALESTINE }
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
  const needle = q ? fold(q.trim()) : "";
  const starts = needle ? list.filter((c) => c.key.startsWith(needle)) : list;
  const contains = needle ? list.filter((c) => !c.key.startsWith(needle) && c.key.includes(needle)) : [];
  res.set("Cache-Control", "public, max-age=86400");
  res.json({ total: list.length, cities: [...starts, ...contains].slice(0, limit).map((c) => c.name) });
});

/** Resolve a country given as ISO code or English/Arabic name → canonical English name. */
export function normalizeCountry(input?: string | null): string | null | undefined {
  if (input == null || input === "") return input === "" ? null : input;
  const t = input.trim();
  if (PALESTINE_ALIASES.has(t.toLowerCase())) return PALESTINE.en;
  const byCode = COUNTRY_LIST.find((c) => c.code === t.toUpperCase());
  if (byCode) return byCode.en;
  const byName = COUNTRY_LIST.find((c) => c.en.toLowerCase() === t.toLowerCase() || c.ar === t);
  return byName ? byName.en : t;
}
