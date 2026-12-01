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

/** Link to read/listen to an ayah range on quran.com. */
export const quranComUrl = (surah: number, from?: number | null, to?: number | null) =>
  `https://quran.com/${surah}${from ? `/${from}${to && to !== from ? `-${to}` : ""}` : ""}`;
