import { describe, expect, it } from "vitest";
import { SURAHS, validateReference } from "../src/data/surahs.js";
import { dailyAyah } from "../src/modules/utilities.js";
import { api } from "./helpers.js";

describe("Quran reference data", () => {
  it("has 114 surahs and 6236 ayahs", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((s, x) => s + x.ayahs, 0)).toBe(6236);
    expect(SURAHS[1]).toMatchObject({ number: 2, ayahs: 286 });
  });

  it("validates ayah references", () => {
    expect(validateReference(1, 1, 7)).toBeNull();
    expect(validateReference(1, 1, 8)).toMatch(/between 1 and 7/);
    expect(validateReference(115)).toMatch(/1 and 114/);
    expect(validateReference(2, 10, 5)).toMatch(/before/);
    expect(validateReference(null, 3)).toMatch(/requires a surah/);
  });

  it("daily ayah is always a valid reference", () => {
    for (let d = 0; d < 400; d++) {
      const { surah, ayah } = dailyAyah(new Date(Date.UTC(2026, 0, 1) + d * 86_400_000));
      expect(validateReference(surah.number, ayah, ayah)).toBeNull();
    }
  });

  it("serves prayer times with qibla", async () => {
    const res = await api().get("/api/v1/utilities/prayer-times?city=cairo&date=2026-03-01");
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.times)).toEqual(["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"]);
    expect(res.body.times.dhuhr.local).toMatch(/^1[12]:\d\d$/);
    expect(res.body.qibla).toBeGreaterThan(130);
    expect(res.body.qibla).toBeLessThan(140);
    expect(res.body.hijri.year).toBeGreaterThan(1440);
  });
});

describe("Qibla accuracy", () => {
  // Independent great-circle initial bearing to the Kaaba (21.4225241 N, 39.8261818 E).
  const KAABA = { lat: 21.4225241, lng: 39.8261818 };
  const rad = (d: number) => (d * Math.PI) / 180;
  const bearing = (lat: number, lng: number) => {
    const φ1 = rad(lat), φ2 = rad(KAABA.lat), Δλ = rad(KAABA.lng - lng);
    const y = Math.sin(Δλ);
    const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };
  // Widely published Qibla bearings (degrees from true north).
  const REFERENCE: Array<[string, number, number, number]> = [
    ["Cairo", 30.0444, 31.2357, 136.1],
    ["London", 51.5074, -0.1278, 119.0],
    ["New York", 40.7128, -74.006, 58.5],
    ["Jakarta", -6.2088, 106.8456, 295.1],
    ["Sydney", -33.8688, 151.2093, 277.5],
    ["Istanbul", 41.0082, 28.9784, 151.6],
  ];
  it.each(REFERENCE)("%s matches the published bearing and an independent formula", async (_name, lat, lng, expected) => {
    const res = await api().get(`/api/v1/utilities/qibla?lat=${lat}&lng=${lng}`);
    expect(res.status).toBe(200);
    expect(Math.abs(res.body.bearing - bearing(lat, lng))).toBeLessThan(0.06);
    expect(Math.abs(res.body.bearing - expected)).toBeLessThan(0.3);
  });

  it("returns tomorrow's Fajr for the countdown after Isha", async () => {
    const res = await api().get("/api/v1/utilities/prayer-times?city=cairo&date=2026-03-01");
    const isha = new Date(res.body.times.isha.iso).getTime();
    const fajr2 = new Date(res.body.tomorrowFajr.iso).getTime();
    expect(fajr2).toBeGreaterThan(isha);
    expect(fajr2 - new Date(res.body.times.fajr.iso).getTime()).toBeGreaterThan(23 * 3600_000);
    expect(fajr2 - new Date(res.body.times.fajr.iso).getTime()).toBeLessThan(25 * 3600_000);
  });
});

describe("Bundled Quran text (apps/web/public/quran)", () => {
  it("has every surah with the right number of ayahs", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const dir = path.resolve(__dirname, "../../web/public/quran");
    let total = 0;
    for (const s of SURAHS) {
      const data = JSON.parse(fs.readFileSync(path.join(dir, `${s.number}.json`), "utf8"));
      expect(data.n).toBe(s.number);
      expect(data.ayahs).toHaveLength(s.ayahs);
      expect(data.ayahs.every((a: string) => typeof a === "string" && a.trim().length > 0)).toBe(true);
      total += data.ayahs.length;
    }
    expect(total).toBe(6236);
    const fatiha = JSON.parse(fs.readFileSync(path.join(dir, "1.json"), "utf8"));
    expect(fatiha.ayahs[0].startsWith("بِسۡمِ")).toBe(true);
  });
});
