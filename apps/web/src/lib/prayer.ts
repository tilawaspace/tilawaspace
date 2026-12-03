/** Prayer times shared by the prayer page, the home banner and the automatic adhan. */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "./api";

export const CITY_KEY = "tilawa.city";
export const COORDS_KEY = "tilawa.coords";
export const MADHAB_KEY = "tilawa.madhab";

export interface Times {
  date: string;
  hijri: { formatted: string };
  location: { tz: string; lat: number; lng: number };
  tomorrowFajr: { iso: string; local: string };
  method: string;
  times: Record<"fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha", { iso: string; local: string }>;
  qibla: number;
}


const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
export const savedCity = () => read(CITY_KEY) ?? "makkah";
export const savedCoords = (): { lat: number; lng: number } | null => { try { return JSON.parse(read(COORDS_KEY) ?? "null"); } catch { return null; } };
export const savedMadhab = (): "shafi" | "hanafi" => (read(MADHAB_KEY) === "hanafi" ? "hanafi" : "shafi");

export function prayerParams(o: { city: string; coords: { lat: number; lng: number } | null; madhab: string; lang: string }) {
  return o.coords
    ? { lat: o.coords.lat, lng: o.coords.lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, madhab: o.madhab, locale: o.lang }
    : { city: o.city, madhab: o.madhab, locale: o.lang };
}

/** Times for the member's saved place (refreshed so the day rolls over at midnight). */
export function usePrayerTimes(params: ReturnType<typeof prayerParams>) {
  return useQuery({ queryKey: ["prayer", params], queryFn: () => api<Times>(`/utilities/prayer-times${qs(params)}`), refetchInterval: 10 * 60_000, staleTime: 5 * 60_000 });
}

export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
export type PrayerKey = (typeof PRAYERS)[number];
export interface Next { key: PrayerKey; at: number; local: string; prevAt: number; tomorrow: boolean; current: PrayerKey | null; currentSince: number }

/** The next prayer, the one before it (for the progress bar) and the prayer whose time just began. */
export function nextPrayer(d: Times, now: number): Next {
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

export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const onVis = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return now;
}

