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
