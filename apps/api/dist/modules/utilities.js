import { Router } from "express";
import { z } from "zod";
import { paramsForPoint } from "./prayer-cities.js";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla } from "adhan";
import { SURAHS, getSurah } from "../data/surahs.js";
import { AZKAR } from "../data/azkar.js";
import { CITIES } from "../data/cities.js";
import { notFound } from "../lib/errors.js";
/** Quran reference data & Islamic utilities (README §7). */
export const utilitiesRouter = Router();
utilitiesRouter.get("/quran/surahs", (_req, res) => {
    res.set("Cache-Control", "public, max-age=86400");
    res.json({ surahs: SURAHS });
});
utilitiesRouter.get("/quran/surahs/:n", (req, res) => {
    const s = getSurah(Number(req.params.n));
    if (!s)
        throw notFound("Surah");
    res.json({ surah: s });
});
const METHODS = {
    MuslimWorldLeague: CalculationMethod.MuslimWorldLeague,
    Egyptian: CalculationMethod.Egyptian,
    Karachi: CalculationMethod.Karachi,
    UmmAlQura: CalculationMethod.UmmAlQura,
    Dubai: CalculationMethod.Dubai,
    Qatar: CalculationMethod.Qatar,
    Kuwait: CalculationMethod.Kuwait,
    MoonsightingCommittee: CalculationMethod.MoonsightingCommittee,
    Singapore: CalculationMethod.Singapore,
    Turkey: CalculationMethod.Turkey,
    Tehran: CalculationMethod.Tehran,
    NorthAmerica: CalculationMethod.NorthAmerica,
};
utilitiesRouter.get("/utilities/cities", (_req, res) => {
    res.json({ cities: CITIES, methods: Object.keys(METHODS) });
});
export function hijriDate(date, locale = "en") {
    const fmt = new Intl.DateTimeFormat(`${locale === "ar" ? "ar-SA" : "en-US"}-u-ca-islamic-umalqura-nu-latn`, {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(date);
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    return { formatted: fmt.format(date), day: get("day"), month: get("month"), year: get("year") };
}
utilitiesRouter.get("/utilities/prayer-times", (req, res) => {
    const q = z
        .object({
        city: z.string().optional(),
        lat: z.coerce.number().min(-90).max(90).optional(),
        lng: z.coerce.number().min(-180).max(180).optional(),
        tz: z.string().optional(),
        method: z.string().optional(),
        madhab: z.enum(["shafi", "hanafi"]).default("shafi"),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        locale: z.enum(["ar", "en"]).default("en"),
    })
        .parse(req.query);
    const city = q.city ? CITIES.find((c) => c.id === q.city) : undefined;
    if (q.city && !city)
        throw notFound("City");
    const lat = city?.lat ?? q.lat ?? CITIES[0].lat;
    const lng = city?.lng ?? q.lng ?? CITIES[0].lng;
    const tz = city?.tz ?? q.tz ?? "UTC";
    // The method asked for, the city's, or the one the country around the point follows (Egypt's in Cairo).
    const local = !(q.method && METHODS[q.method]) && !city ? paramsForPoint(lat, lng) : null;
    const methodName = local ? local.method : q.method && METHODS[q.method] ? q.method : (city?.method ?? "MuslimWorldLeague");
    const params = local ? local.params : METHODS[methodName]();
    // Dhuhr at the sun's zenith, as the mosques' calendars give it (the library adds a minute by default).
    params.methodAdjustments = { ...params.methodAdjustments, dhuhr: 0 };
    params.madhab = q.madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
    // Use the calendar date in the target timezone.
    const dateStr = q.date ?? new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
    const [y, m, d] = dateStr.split("-").map(Number);
    const coords = new Coordinates(lat, lng);
    const times = new PrayerTimes(coords, new Date(y, m - 1, d), params);
    const fmt = (t) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(t);
    const names = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
    res.json({
        date: dateStr,
        hijri: hijriDate(new Date(Date.UTC(y, m - 1, d, 12)), q.locale),
        location: { city: city ?? null, lat, lng, tz },
        method: methodName,
        madhab: q.madhab,
        times: Object.fromEntries(names.map((n) => [n, { iso: times[n].toISOString(), local: fmt(times[n]) }])),
        // After Isha the next prayer is tomorrow's Fajr.
        tomorrowFajr: (() => {
            const f = new PrayerTimes(coords, new Date(y, m - 1, d + 1), params).fajr;
            return { iso: f.toISOString(), local: fmt(f) };
        })(),
        qibla: Math.round(Qibla(coords) * 10) / 10,
    });
});
utilitiesRouter.get("/utilities/hijri", (req, res) => {
    const { locale } = z.object({ locale: z.enum(["ar", "en"]).default("en") }).parse(req.query);
    res.json({ gregorian: new Date().toISOString().slice(0, 10), hijri: hijriDate(new Date(), locale) });
});
utilitiesRouter.get("/utilities/qibla", (req, res) => {
    const { lat, lng } = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).parse(req.query);
    res.json({ bearing: Math.round(Qibla(new Coordinates(lat, lng)) * 10) / 10 });
});
/** Deterministic "verse of the day" reference (text is fetched by clients from a trusted mushaf source). */
export function dailyAyah(date = new Date()) {
    const dayIndex = Math.floor(date.getTime() / 86_400_000);
    const total = SURAHS.reduce((s, x) => s + x.ayahs, 0);
    let n = (dayIndex * 7919) % total; // a prime stride spreads picks across the mushaf
    for (const s of SURAHS) {
        if (n < s.ayahs)
            return { surah: s, ayah: n + 1 };
        n -= s.ayahs;
    }
    return { surah: SURAHS[0], ayah: 1 };
}
utilitiesRouter.get("/utilities/daily", (_req, res) => {
    const today = new Date();
    const dayIndex = Math.floor(today.getTime() / 86_400_000);
    res.json({ ayah: dailyAyah(today), zikr: AZKAR[dayIndex % AZKAR.length], azkar: AZKAR });
});
//# sourceMappingURL=utilities.js.map