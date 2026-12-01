import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { UserSummary } from "../../lib/types";

export const AVATARS: Record<string, string> = {
  star: "⭐", moon: "🌙", sun: "☀️", flower: "🌸", tree: "🌳", bird: "🐦", fish: "🐟", cat: "🐱", rocket: "🚀", book: "📖", rainbow: "🌈", lantern: "🏮",
};
export const BADGE_ICONS: Record<string, string> = {
  FIRST_GAME: "🎈", ALL_GAMES: "🧩", BRIGHT_MIND: "💡", PERFECT_5: "🏆", STREAK_3: "🔥", STREAK_7: "🌟", SURAH_1: "📗", SURAH_10: "📚", JUZ_AMMA: "👑",
};

export interface Rewards { totalStars: number; streak: number; gamesPlayed: number; memorized: number; badges: Array<{ id: string; earned: boolean }> }
export interface Child { id: string; name: string; birthYear: number | null; age: number | null; gender: "MALE" | "FEMALE" | null; avatar: string; goal: string | null }
export interface ChildWithStats extends Child { rewards: Rewards; activeTeachers: number }

export function ChildAvatar({ child, size = 56 }: { child: Pick<Child, "avatar">; size?: number }) {
  return <span className="kid-avatar" style={{ width: size, height: size, fontSize: size * 0.55 }} aria-hidden>{AVATARS[child.avatar] ?? "⭐"}</span>;
}

export function useChildren() {
  return useQuery({ queryKey: ["kids", "children"], queryFn: () => api<{ children: ChildWithStats[] }>("/kids/children") });
}

export interface GuardianInvitation { id: string; studentName: string; guardianInvitedAt: string; teacher: UserSummary; group: { name: string } | null }

/** Kids mode lock: while set, the app only shows the kids area until the parent PIN is entered. */
const KEY = "tilawa.kidsMode";
export const kidsMode = {
  get(): string | null { try { return localStorage.getItem(KEY); } catch { return null; } },
  enter(childId: string) { try { localStorage.setItem(KEY, childId); } catch { /* ignore */ } },
  exit() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
};
