export const TOKEN_KEY = "tilawa.token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public issues?: Array<{ path: string; message: string }>) {
    super(message);
  }
}

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api/v1";

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(BASE + path, { method: opts.method ?? (body ? "POST" : "GET"), headers, body });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error ?? {};
    const message = err.issues?.length ? err.issues.map((i: { message: string }) => i.message).join(" · ") : err.message ?? res.statusText;
    throw new ApiError(res.status, message, err.code, err.issues);
  }
  return data as T;
}

export const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : "";
};

export async function uploadFile(file: Blob, filename = "upload") {
  const form = new FormData();
  form.append("file", file, filename);
  return api<{ url: string; kind: "AUDIO" | "VIDEO" | "IMAGE"; size: number }>("/uploads", { method: "POST", form });
}

/** Absolute URL for an uploaded media path (handles separate API origins). */
export const mediaUrl = (url?: string | null) => {
  if (!url) return undefined;
  if (/^https?:/.test(url)) return url;
  const origin = (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? "";
  return origin + url;
};
