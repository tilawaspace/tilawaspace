/**
 * The last profiles seen (per signed-in viewer, in this browser): a profile opens at once from here
 * and is refreshed quietly from the server, the same as the app. Cleared on sign-out.
 */
const KEY = "tilawa.profileCache.v1";
const MAX = 8;

interface Entry<T> { at: number; data: T }
type Store = { viewer: string; items: Record<string, Entry<unknown>> };

function read(viewer: string): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null") as Store | null;
    if (s && s.viewer === viewer && s.items) return s;
  } catch { /* storage unavailable or broken */ }
  return { viewer, items: {} };
}

export const profileCache = {
  get<T>(viewer: string, username: string): Entry<T> | undefined {
    return read(viewer).items[username.toLowerCase()] as Entry<T> | undefined;
  },
  set<T>(viewer: string, username: string, data: T) {
    const s = read(viewer);
    s.items[username.toLowerCase()] = { at: Date.now(), data };
    // Keep the most recent few.
    const keys = Object.keys(s.items).sort((a, b) => s.items[b].at - s.items[a].at);
    for (const k of keys.slice(MAX)) delete s.items[k];
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or unavailable */ }
  },
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
};
