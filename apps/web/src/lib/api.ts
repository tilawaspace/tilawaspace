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
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public issues?: Array<{ path: string; message: string }>,
    public details?: Record<string, unknown>,
  ) {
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
    const e = new ApiError(res.status, message, err.code, err.issues, err.details);
    if (err.code === "ACCOUNT_SUSPENDED") window.dispatchEvent(new CustomEvent("tilawa:suspended", { detail: err.details ?? {} }));
    throw e;
  }
  return data as T;
}

export const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : "";
};

export interface UploadResult { id: string; url: string; kind: "AUDIO" | "VIDEO" | "IMAGE"; size: number; mimeType: string }

/**
 * Upload a file with progress reporting (XMLHttpRequest exposes upload progress; fetch does not).
 * Returns the promise and an abort function.
 */
export function uploadWithProgress(file: Blob, filename: string, onProgress?: (loaded: number, total: number) => void) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<UploadResult>((resolve, reject) => {
    xhr.open("POST", BASE + "/uploads");
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded, e.total);
    xhr.onload = () => {
      let data: { error?: { code?: string; message?: string } } & Partial<UploadResult> = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as UploadResult);
      else reject(new ApiError(xhr.status, data.error?.message ?? `Upload failed (${xhr.status})`, data.error?.code));
    };
    xhr.onerror = () => reject(new ApiError(0, "Network error — check your connection and try again.", "NETWORK"));
    xhr.onabort = () => reject(new ApiError(0, "Upload cancelled", "ABORTED"));
    const form = new FormData();
    form.append("file", file, filename);
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}

export async function uploadFile(file: Blob, filename = "upload") {
  return uploadWithProgress(file, filename).promise;
}

/** Client-side limits mirror the server (the server remains the authority). */
export const UPLOAD_LIMITS_MB = { IMAGE: 10, AUDIO: 60, VIDEO: 100 } as const;
export function kindOf(type: string): "AUDIO" | "VIDEO" | "IMAGE" | null {
  if (/^image\/(jpeg|png|webp|gif)$/.test(type)) return "IMAGE";
  if (type.startsWith("audio/")) return "AUDIO";
  if (type.startsWith("video/")) return "VIDEO";
  return null;
}

/** Absolute URL for an uploaded media path (handles separate API origins). */
export const mediaUrl = (url?: string | null) => {
  if (!url) return undefined;
  if (/^https?:/.test(url)) return url;
  const origin = (import.meta.env.VITE_API_ORIGIN as string | undefined) ?? "";
  return origin + url;
};
