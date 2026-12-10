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

const uiLang = () => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "ar");

/** Clear, translated text for failures that never reached the API or got no JSON answer. */
const FAIL: Record<string, { ar: string; en: string }> = {
  OFFLINE: { ar: "لا يوجد اتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.", en: "You're offline. Check your connection and try again." },
  NETWORK: { ar: "تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.", en: "Couldn't reach the server. Check your connection and try again." },
  TIMEOUT: { ar: "الخادم يستغرق وقتًا أطول من المعتاد. حاول مرة أخرى.", en: "The server is taking too long. Please try again." },
  RATE_LIMITED: { ar: "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.", en: "Too many attempts. Wait a moment and try again." },
  UNAUTHORIZED: { ar: "انتهت جلستك. سجّل الدخول مرة أخرى.", en: "Your session ended. Please sign in again." },
  FORBIDDEN: { ar: "ليست لديك صلاحية للقيام بهذا.", en: "You don't have permission to do this." },
  NOT_FOUND: { ar: "العنصر غير موجود أو حُذف.", en: "Not found — it may have been deleted." },
  TOO_LARGE: { ar: "الملف أو الطلب كبير جدًا.", en: "The file or request is too large." },
  SERVER: { ar: "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.", en: "Something went wrong on the server. Please try again shortly." },
  ERROR: { ar: "حدث خطأ ما. حاول مرة أخرى.", en: "Something went wrong. Please try again." },
  ABORTED: { ar: "أُلغي الرفع.", en: "Upload cancelled." },
};
export const failText = (code: keyof typeof FAIL) => FAIL[code][uiLang()];
const statusCode = (s: number): keyof typeof FAIL =>
  s === 401 ? "UNAUTHORIZED" : s === 403 ? "FORBIDDEN" : s === 404 ? "NOT_FOUND" : s === 413 ? "TOO_LARGE" : s === 429 ? "RATE_LIMITED" : s === 408 || s === 504 ? "TIMEOUT" : s >= 500 ? "SERVER" : "ERROR";
const networkError = (timedOut: boolean) => {
  const code = timedOut ? "TIMEOUT" : typeof navigator !== "undefined" && navigator.onLine === false ? "OFFLINE" : "NETWORK";
  return new ApiError(0, failText(code), code);
};

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = { "X-Lang": uiLang() };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, opts.form ? 120_000 : 30_000);
  let res: Response;
  try {
    res = await fetch(BASE + path, { method: opts.method ?? (body ? "POST" : "GET"), headers, body, signal: ctrl.signal });
  } catch {
    throw networkError(timedOut);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error ?? {};
    // 5xx: never show internals; other errors: the server's (translated) message, else a clear text by status.
    const message = res.status >= 500 ? failText(statusCode(res.status)) : err.message || failText(statusCode(res.status));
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
    xhr.setRequestHeader("X-Lang", uiLang());
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded, e.total);
    xhr.onload = () => {
      let data: { error?: { code?: string; message?: string } } & Partial<UploadResult> = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as UploadResult);
      else reject(new ApiError(xhr.status, xhr.status < 500 && data.error?.message ? data.error.message : failText(statusCode(xhr.status)), data.error?.code));
    };
    xhr.onerror = () => reject(networkError(false));
    xhr.ontimeout = () => reject(networkError(true));
    xhr.onabort = () => reject(new ApiError(0, failText("ABORTED"), "ABORTED"));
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
