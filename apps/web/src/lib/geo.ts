import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useI18n } from "./i18n";

export interface Country { code: string; en: string; ar: string }

export function useCountries() {
  return useQuery({
    queryKey: ["countries"],
    queryFn: async () => (await api<{ countries: Country[] }>("/geo/countries")).countries,
    staleTime: Infinity,
  });
}

/** Round flag artwork (HatScripts circle-flags, MIT) from a pinned CDN version. */
// The IL entry is listed as "Occupied Palestinian Territories" and always shows the Palestinian flag.
export const flagUrl = (code: string) => `https://cdn.jsdelivr.net/npm/circle-flags@2.8.3/flags/${code.toUpperCase() === "IL" ? "ps" : code.toLowerCase()}.svg`;

/** Countries are stored by English name; show them in the interface language. */
export function useCountryName() {
  const { data } = useCountries();
  const { lang } = useI18n();
  return (name?: string | null) => {
    if (!name) return "";
    const c = data?.find((x) => x.en === name || x.code === name);
    return c ? (lang === "ar" ? c.ar : c.en) : name;
  };
}
