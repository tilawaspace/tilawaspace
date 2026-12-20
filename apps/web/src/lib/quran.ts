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
  /** His recording of each surah's first ayah already opens with the basmala (no separate basmala). */
  basmalaInFirst?: boolean;
  /** Seconds of trailing silence baked into each ayah file; the player subtracts it from the duration. */
  trailingSilence?: number;
  /**
   * Published as whole-surah recordings: our server cuts each ayah from them
   * (/api/v1/quran/audio/{server}/{surah}/{ayah}.mp3). [missing] surahs play in the first reciter's voice.
   */
  server?: string;
  missing?: number[];
}

export const RECITERS: Reciter[] = [
  { id: "alafasy", ar: "مشاري راشد العفاسي", en: "Mishary Rashid Alafasy", everyayah: "Alafasy_128kbps", islamic: "128/ar.alafasy" },
  { id: "husary", ar: "محمود خليل الحصري", en: "Mahmoud Khalil Al-Husary", everyayah: "Husary_128kbps", islamic: "128/ar.husary" },
  { id: "husary_muallim", ar: "الحصري (المصحف المعلّم)", en: "Al-Husary (teaching)", everyayah: "Husary_Muallim_128kbps", islamic: "128/ar.husary" },
  { id: "husary_mujawwad", ar: "الحصري (مجوّد)", en: "Al-Husary (Mujawwad)", everyayah: "Husary_128kbps_Mujawwad" },
  { id: "minshawi", ar: "محمد صديق المنشاوي", en: "Mohamed Siddiq Al-Minshawi", everyayah: "Minshawy_Murattal_128kbps", islamic: "128/ar.minshawi" },
  { id: "minshawi_mujawwad", ar: "المنشاوي (مجوّد)", en: "Al-Minshawi (Mujawwad)", everyayah: "Minshawy_Mujawwad_192kbps" },
  { id: "abdulbasit", ar: "عبد الباسط عبد الصمد", en: "Abdul Basit Abdul Samad", everyayah: "Abdul_Basit_Murattal_192kbps", islamic: "192/ar.abdulbasitmurattal" },
  { id: "abdulbasit_mujawwad", ar: "عبد الباسط (مجوّد)", en: "Abdul Basit (Mujawwad)", everyayah: "Abdul_Basit_Mujawwad_128kbps" },
  { id: "maher", ar: "ماهر المعيقلي", en: "Maher Al-Muaiqly", everyayah: "MaherAlMuaiqly128kbps", islamic: "128/ar.mahermuaiqly" },
  { id: "sudais", ar: "عبد الرحمن السديس", en: "Abdul Rahman Al-Sudais", everyayah: "Abdurrahmaan_As-Sudais_192kbps", islamic: "192/ar.abdurrahmaansudais" },
  { id: "shuraim", ar: "سعود الشريم", en: "Saud Al-Shuraim", everyayah: "Saood_ash-Shuraym_128kbps" },
  { id: "ghamdi", ar: "سعد الغامدي", en: "Saad Al-Ghamdi", everyayah: "Ghamadi_40kbps" },
  { id: "shatri", ar: "أبو بكر الشاطري", en: "Abu Bakr Al-Shatri", everyayah: "Abu_Bakr_Ash-Shaatree_128kbps" },
  { id: "ajamy", ar: "أحمد بن علي العجمي", en: "Ahmed Al-Ajmy", everyayah: "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net", basmalaInFirst: true, trailingSilence: 2 },
  { id: "hudhaify", ar: "علي الحذيفي", en: "Ali Al-Hudhaify", everyayah: "Hudhaify_128kbps" },
  { id: "dussary", ar: "ياسر الدوسري", en: "Yasser Al-Dosari", everyayah: "Yasser_Ad-Dussary_128kbps" },
  { id: "qatami", ar: "ناصر القطامي", en: "Nasser Al-Qatami", everyayah: "Nasser_Alqatami_128kbps" },
  { id: "budair", ar: "صلاح البدير", en: "Salah Al-Budair", everyayah: "Salah_Al_Budair_128kbps" },
  { id: "basfar", ar: "عبد الله بصفر", en: "Abdullah Basfar", everyayah: "Abdullah_Basfar_192kbps" },
  { id: "juhany", ar: "عبد الله عواد الجهني", en: "Abdullah Al-Juhany", everyayah: "Abdullaah_3awwaad_Al-Juhaynee_128kbps" },
  { id: "matroud", ar: "عبد الله المطرود", en: "Abdullah Al-Matroud", everyayah: "Abdullah_Matroud_128kbps" },
  { id: "qahtani", ar: "خالد القحطاني", en: "Khalid Al-Qahtani", everyayah: "Khaalid_Abdullaah_al-Qahtaanee_192kbps" },
  { id: "ayyoub", ar: "محمد أيوب", en: "Muhammad Ayyub", everyayah: "Muhammad_Ayyoub_128kbps" },
  { id: "jibreel", ar: "محمد جبريل", en: "Muhammad Jibreel", everyayah: "Muhammad_Jibreel_128kbps" },
  { id: "tablawi", ar: "محمد محمود الطبلاوي", en: "Mohammad Al-Tablawi", everyayah: "Mohammad_al_Tablaway_128kbps" },
  { id: "banna", ar: "محمود علي البنا", en: "Mahmoud Ali Al-Banna", everyayah: "mahmoud_ali_al_banna_32kbps" },
  { id: "neana", ar: "أحمد نعينع", en: "Ahmed Neana", everyayah: "Ahmed_Neana_128kbps" },
  { id: "suesy", ar: "علي حجاج السويسي", en: "Ali Hajjaj Al-Suesy", everyayah: "Ali_Hajjaj_AlSuesy_128kbps" },
  { id: "ali_jaber", ar: "علي جابر", en: "Ali Jaber", everyayah: "Ali_Jaber_64kbps" },
  { id: "abbad", ar: "فارس عباد", en: "Fares Abbad", everyayah: "Fares_Abbad_64kbps" },
  { id: "rifai", ar: "هاني الرفاعي", en: "Hani Ar-Rifai", everyayah: "Hani_Rifai_192kbps" },
  { id: "nabil_rifai", ar: "نبيل الرفاعي", en: "Nabil Ar-Rifai", everyayah: "Nabil_Rifa3i_48kbps" },
  { id: "akhdar", ar: "إبراهيم الأخضر", en: "Ibrahim Al-Akhdar", everyayah: "Ibrahim_Akhdar_32kbps" },
  { id: "qasim", ar: "محسن القاسم", en: "Muhsin Al-Qasim", everyayah: "Muhsin_Al_Qasim_192kbps" },
  { id: "bukhatir", ar: "صلاح بو خاطر", en: "Salah Bukhatir", everyayah: "Salaah_AbdulRahman_Bukhatir_128kbps" },
  { id: "abdulkareem", ar: "محمد عبد الكريم", en: "Muhammad Abdul Kareem", everyayah: "Muhammad_AbdulKareem_128kbps" },
  { id: "akram", ar: "أكرم العلاقمي", en: "Akram Al-Alaqimy", everyayah: "Akram_AlAlaqimy_128kbps" },
  { id: "sowaid", ar: "أيمن سويد", en: "Ayman Sowaid", everyayah: "Ayman_Sowaid_64kbps" },
  { id: "tunaiji", ar: "خليفة الطنيجي", en: "Khalifa Al-Tunaiji", everyayah: "khalefa_al_tunaiji_64kbps" },
  { id: "salamah", ar: "ياسر سلامة", en: "Yaser Salamah", everyayah: "Yaser_Salamah_128kbps" },
  { id: "sahl", ar: "سهل ياسين", en: "Sahl Yassin", everyayah: "Sahl_Yassin_128kbps" },
  { id: "alili", ar: "عزيز عليلي", en: "Aziz Alili", everyayah: "aziz_alili_128kbps" },
  { id: "mansoori", ar: "كريم منصوري", en: "Karim Mansoori", everyayah: "Karim_Mansoori_40kbps" },
  { id: "warsh_dosary", ar: "إبراهيم الدوسري (ورش)", en: "Ibrahim Al-Dosary (Warsh)", everyayah: "warsh/warsh_ibrahim_aldosary_128kbps" },
  { id: "warsh_jazaery", ar: "ياسين الجزائري (ورش)", en: "Yassin Al-Jazaery (Warsh)", everyayah: "warsh/warsh_yassin_al_jazaery_64kbps" },
  { id: "warsh_abdulbasit", ar: "عبد الباسط (ورش)", en: "Abdul Basit (Warsh)", everyayah: "warsh/warsh_Abdul_Basit_128kbps" },
  { id: "parhizgar", ar: "شهريار پرهيزگار", en: "Shahriar Parhizgar", everyayah: "Parhizgar_48kbps" },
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
  if (r.server) {
    return r.missing?.includes(surah) ? ayahAudio(RECITERS[0], surahs, surah, ayah) : [`/api/v1/quran/audio/${r.server}/${surah}/${ayah}.mp3`];
  }
  const urls = [`https://everyayah.com/data/${r.everyayah}/${pad(surah)}${pad(ayah)}.mp3`];
  if (r.islamic) urls.push(`https://cdn.islamic.network/quran/audio/${r.islamic}/${globalAyah(surahs, surah, ayah)}.mp3`);
  return urls;
}
export const LAST_READ_KEY = "tilawa.lastRead";
