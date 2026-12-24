import { useQuery } from "@tanstack/react-query";
import { api, mediaUrl } from "../../lib/api";
import type { UserSummary } from "../../lib/types";
import { KidAvatarArt } from "./KidAvatars";

export const BADGE_ICONS: Record<string, string> = {
  FIRST_GAME: "🎈", ALL_GAMES: "🧩", BRIGHT_MIND: "💡", PERFECT_5: "🏆", STREAK_3: "🔥", STREAK_7: "🌟", SURAH_1: "📗", SURAH_10: "📚", JUZ_AMMA: "👑", HAFIZ: "💎",
};

export interface Rewards { totalStars: number; streak: number; gamesPlayed: number; memorized: number; badges: Array<{ id: string; earned: boolean }> }
export interface Child { id: string; name: string; birthYear: number | null; age: number | null; gender: "MALE" | "FEMALE" | null; avatar: string; photoUrl: string | null; goal: string | null }
export interface ChildWithStats extends Child { rewards: Rewards; activeTeachers: number }

export function ChildAvatar({ child, size = 56 }: { child: Pick<Child, "avatar" | "photoUrl">; size?: number }) {
  const url = child.photoUrl ? mediaUrl(child.photoUrl) : null;
  return (
    <span className="kid-avatar" style={{ width: size, height: size }} aria-hidden>
      {url ? <img src={url} alt="" className="kid-avatar-photo" style={{ width: size - 4, height: size - 4, borderRadius: "50%", objectFit: "cover" }} /> : <KidAvatarArt avatar={child.avatar} size={size - 4} />}
    </span>
  );
}

export function useChildren() {
  return useQuery({ queryKey: ["kids", "children"], queryFn: () => api<{ children: ChildWithStats[] }>("/kids/children") });
}

export interface GuardianInvitation { id: string; studentName: string; guardianInvitedAt: string; teacher: UserSummary; group: { name: string } | null }

/** Kids mode lock: while set, the app only shows the kids area until the parent PIN is entered. */
const KEY = "tilawa.kidsMode";
const EXIT_KEY = "tilawa.kidsExited";
const TV_KEY = "tilawa.kidsFromTv";
export const kidsMode = {
  get(): string | null { try { return localStorage.getItem(KEY); } catch { return null; } },
  enter(childId: string) { try { localStorage.setItem(KEY, childId); sessionStorage.removeItem(EXIT_KEY); } catch { /* ignore */ } },
  exit() { try { localStorage.removeItem(KEY); sessionStorage.setItem(EXIT_KEY, "1"); localStorage.removeItem(TV_KEY); } catch { /* ignore */ } },
  justExited(): boolean { try { return sessionStorage.getItem(EXIT_KEY) === "1"; } catch { return false; } },
  clearExited() { try { sessionStorage.removeItem(EXIT_KEY); } catch { /* ignore */ } },
  setFromTv() { try { localStorage.setItem(TV_KEY, "1"); } catch { /* ignore */ } },
  fromTv(): boolean { try { return localStorage.getItem(TV_KEY) === "1"; } catch { return false; } },
};

/**
 * The whole Quran, grouped into ranges by the juz where each surah starts — ordered from
 * the end of the mushaf, where most children begin memorizing.
 */
export const SURAH_RANGES = [
  { id: "j30", from: 78, to: 114, ar: "جزء عمّ", en: "Juz ʿAmma", juz: "30" },
  { id: "j29", from: 67, to: 77, ar: "جزء تبارك", en: "Juz Tabarak", juz: "29" },
  { id: "j28", from: 58, to: 66, ar: "جزء قد سمع", en: "Juz Qad Samiʿa", juz: "28" },
  { id: "j26", from: 46, to: 57, ar: "الأحقاف – الحديد", en: "Al-Ahqaf – Al-Hadid", juz: "26–27" },
  { id: "j21", from: 30, to: 45, ar: "الروم – الجاثية", en: "Ar-Rum – Al-Jathiyah", juz: "21–25" },
  { id: "j11", from: 10, to: 29, ar: "يونس – العنكبوت", en: "Yunus – Al-ʿAnkabut", juz: "11–20" },
  { id: "j1", from: 1, to: 9, ar: "الفاتحة – التوبة", en: "Al-Fatihah – At-Tawbah", juz: "1–10" },
] as const;
export type RangeId = (typeof SURAH_RANGES)[number]["id"] | "all" | "mine";

export function inRange<T extends { number: number }>(list: T[], id: RangeId, mine?: Set<number>): T[] {
  if (id === "all") return list;
  if (id === "mine") return list.filter((s) => mine?.has(s.number));
  const r = SURAH_RANGES.find((x) => x.id === id)!;
  return list.filter((s) => s.number >= r.from && s.number <= r.to);
}

/** Horizontally scrollable pills to choose a part of the Quran. */
export function RangePicker({ value, onChange, options, counts }: {
  value: RangeId;
  onChange: (v: RangeId) => void;
  options: Array<{ id: RangeId; label: string; sub?: string }>;
  counts?: Partial<Record<RangeId, string>>;
}) {
  return (
    <div className="range-picker" role="tablist">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} className={value === o.id ? "active" : ""} onClick={() => onChange(o.id)}>
          <span>{o.label}</span>
          {(o.sub || counts?.[o.id]) && <small>{[o.sub, counts?.[o.id]].filter(Boolean).join(" · ")}</small>}
        </button>
      ))}
    </div>
  );
}

/** The last three ajza' are listed from the end (An-Nas first), the way children memorize them; the rest in mushaf order. */
export function orderForBoard<T extends { number: number }>(list: T[], id: RangeId): T[] {
  const reverse = id === "j30" || id === "j29" || id === "j28";
  return list.slice().sort((a, b) => (reverse ? b.number - a.number : a.number - b.number));
}
