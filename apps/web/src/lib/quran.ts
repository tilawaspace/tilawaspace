import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Surah } from "./types";
import { useI18n } from "./i18n";

export function useSurahs() {
  return useQuery({
    queryKey: ["surahs"],
    queryFn: async () => (await api<{ surahs: Surah[] }>("/quran/surahs")).surahs,
    staleTime: Infinity,
  });
}

export function useSurahName() {
  const { data } = useSurahs();
  const { lang } = useI18n();
  return (n?: number | null) => {
    if (!n) return "";
    const s = data?.[n - 1];
    if (!s) return `#${n}`;
    return lang === "ar" ? `سورة ${s.nameAr}` : `${s.nameTranslit}`;
  };
}

/** In-site reader link, optionally to an ayah range (highlighted and scrolled to). */
export const quranUrl = (surah: number, from?: number | null, to?: number | null) =>
  `/quran/${surah}${from ? `?a=${from}${to && to !== from ? `-${to}` : ""}` : ""}`;

/**
 * Quran text, bundled with the site (see scripts/quran/build.mjs): King Fahd Complex Madinah Mushaf,
 * Hafs ʿan ʿAsim, Uthmani script — verified letter-by-letter against the Tanzil Project text.
 */
export interface SurahText { n: number; name: string; type: "meccan" | "medinan"; ayahs: string[] }

export function useSurahText(n: number | null | undefined) {
  return useQuery({
    queryKey: ["quran-text", n],
    enabled: !!n && n >= 1 && n <= 114,
    queryFn: async () => {
      const res = await fetch(`/quran/${n}.json`);
      if (!res.ok) throw new Error("Could not load the surah");
      return (await res.json()) as SurahText;
    },
    staleTime: Infinity,
    gcTime: 30 * 60_000,
  });
}

/** Arabic-Indic digits for ayah markers. */
export const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);

// ── Recitation audio (played inside the site, verse by verse) ──

export interface Reciter {
  id: string;
  ar: string;
  en: string;
  /** everyayah.com folder (primary source). */
  everyayah: string;
  /** cdn.islamic.network "bitrate/edition" (fallback source), when available. */
  islamic?: string;
}

export const RECITERS: Reciter[] = [
  { id: "alafasy", ar: "مشاري راشد العفاسي", en: "Mishary Rashid Alafasy", everyayah: "Alafasy_128kbps", islamic: "128/ar.alafasy" },
  { id: "husary", ar: "محمود خليل الحصري", en: "Mahmoud Khalil Al-Husary", everyayah: "Husary_128kbps", islamic: "128/ar.husary" },
  { id: "husary_muallim", ar: "الحصري (المصحف المعلّم)", en: "Al-Husary (teaching, with repetition)", everyayah: "Husary_Muallim_128kbps", islamic: "128/ar.husary" },
  { id: "minshawi", ar: "محمد صديق المنشاوي", en: "Mohamed Siddiq Al-Minshawi", everyayah: "Minshawy_Murattal_128kbps", islamic: "128/ar.minshawi" },
  { id: "abdulbasit", ar: "عبد الباسط عبد الصمد", en: "Abdul Basit Abdul Samad", everyayah: "Abdul_Basit_Murattal_192kbps", islamic: "192/ar.abdulbasitmurattal" },
  { id: "maher", ar: "ماهر المعيقلي", en: "Maher Al-Muaiqly", everyayah: "MaherAlMuaiqly128kbps", islamic: "128/ar.mahermuaiqly" },
  { id: "sudais", ar: "عبد الرحمن السديس", en: "Abdul Rahman Al-Sudais", everyayah: "Abdurrahmaan_As-Sudais_192kbps", islamic: "192/ar.abdurrahmaansudais" },
];

let cumulative: number[] | null = null;
/** Ayah number counted from the start of the mushaf (1–6236), used by some audio sources. */
export function globalAyah(surahs: Array<{ ayahs: number }>, surah: number, ayah: number) {
  if (!cumulative) {
    cumulative = [0];
    for (const s of surahs) cumulative.push(cumulative[cumulative.length - 1] + s.ayahs);
  }
  return cumulative[surah - 1] + ayah;
}

const pad = (n: number) => String(n).padStart(3, "0");
/** Candidate audio URLs for one ayah, best source first. */
export function ayahAudio(r: Reciter, surahs: Array<{ ayahs: number }>, surah: number, ayah: number): string[] {
  const urls = [`https://everyayah.com/data/${r.everyayah}/${pad(surah)}${pad(ayah)}.mp3`];
  if (r.islamic) urls.push(`https://cdn.islamic.network/quran/audio/${r.islamic}/${globalAyah(surahs, surah, ayah)}.mp3`);
  return urls;
}
export const LAST_READ_KEY = "tilawa.lastRead";
