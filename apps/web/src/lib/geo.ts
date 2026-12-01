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

export const flag = (code: string) =>
  String.fromCodePoint(...code.toUpperCase().split("").map((c) => 127397 + c.charCodeAt(0)));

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
