/**
 * Protection against duplicate and throwaway sign-ups.
 *
 * 1. Canonical email: providers deliver "m.waked301+test@gmail.com" to "mwaked301@gmail.com",
 *    so every account stores a canonical form that must be unique.
 * 2. Disposable email check: a local list of well-known throwaway domains, then — only for
 *    domains that are not on the trusted list — the free Kickbox "open" API
 *    (https://open.kickbox.com/v1/disposable/{domain}, no key needed). Results are cached.
 *    If the API is slow, rate-limited or failing, the check is skipped and sign-up continues.
 */

/** Big mailbox providers: never checked against the API (saves the free quota). */
export const TRUSTED_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "rocketmail.com", "icloud.com", "me.com", "mac.com",
  "outlook.com", "hotmail.com", "live.com", "msn.com", "outlook.sa", "outlook.fr", "hotmail.fr", "hotmail.co.uk", "live.fr", "live.co.uk",
  "aol.com", "proton.me", "protonmail.com", "pm.me", "zoho.com", "zohomail.com", "yandex.com", "yandex.ru", "mail.ru", "gmx.com", "gmx.de",
  "gmx.net", "web.de", "t-online.de", "mail.com", "fastmail.com", "tutanota.com", "tuta.io", "qq.com", "163.com", "126.com", "naver.com",
  "yahoo.co.uk", "yahoo.fr", "yahoo.de", "yahoo.co.in", "yahoo.com.sa", "yahoo.com.eg", "hotmail.de", "hotmail.it", "libero.it", "orange.fr",
  "free.fr", "laposte.net", "sfr.fr", "btinternet.com", "comcast.net", "verizon.net", "att.net", "sbcglobal.net", "rediffmail.com",
]);

/** Well-known disposable / temporary inbox domains (checked locally, no network). */
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "10minutemail.com", "10minutemail.net", "guerrillamail.com", "guerrillamail.net", "guerrillamail.org", "sharklasers.com",
  "grr.la", "guerrillamailblock.com", "temp-mail.org", "tempmail.com", "tempmail.net", "temp-mail.io", "tempmailo.com", "tempmail.plus",
  "yopmail.com", "yopmail.net", "yopmail.fr", "trashmail.com", "trashmail.de", "getnada.com", "nada.email", "dispostable.com", "maildrop.cc",
  "mohmal.com", "mohmal.in", "throwawaymail.com", "fakeinbox.com", "mailnesia.com", "mintemail.com", "mytemp.email", "emailondeck.com",
  "spamgourmet.com", "burnermail.io", "33mail.com", "inboxkitten.com", "tempinbox.com", "discard.email", "mailcatch.com", "moakt.com",
  "tmail.ws", "tmpmail.org", "tmpmail.net", "emailfake.com", "fakemail.net", "luxusmail.org", "1secmail.com", "1secmail.net", "1secmail.org",
  "minuteinbox.com", "spambox.us", "mail.tm", "mailpoof.com", "dropmail.me", "10mail.org", "wegwerfmail.de", "einrot.com", "armyspy.com",
  "cuvox.de", "dayrep.com", "fleckens.hu", "gustr.com", "jourrapide.com", "rhyta.com", "superrito.com", "teleworm.us",
]);

const GMAIL = new Set(["gmail.com", "googlemail.com"]);

/** Canonical mailbox for uniqueness: lower-case, "+tag" removed, and for Gmail dots removed. */
export function canonicalEmail(email: string): string {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return e;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  const plus = local.indexOf("+");
  if (plus > 0) local = local.slice(0, plus);
  if (GMAIL.has(domain)) {
    domain = "gmail.com";
    local = local.replace(/\./g, "");
  }
  return `${local}@${domain}`;
}

export const emailDomain = (email: string) => email.trim().toLowerCase().split("@").pop() ?? "";

export type DisposableResult = { disposable: boolean; source: "trusted" | "local-list" | "api" | "cache" | "skipped" };

const cache = new Map<string, { disposable: boolean; until: number }>();
const DAY = 86_400_000;
let apiPausedUntil = 0; // after an error or rate limit, stop calling the API for a while

/** Overridable in tests (no network). */
let lookup: (domain: string) => Promise<Response> = (domain) =>
  fetch(`https://open.kickbox.com/v1/disposable/${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(3000) });
export function setDisposableLookup(f: ((domain: string) => Promise<Response>) | null) {
  lookup = f ?? ((domain) => fetch(`https://open.kickbox.com/v1/disposable/${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(3000) }));
  cache.clear();
  apiPausedUntil = 0;
}

export async function checkDisposable(email: string): Promise<DisposableResult> {
  const domain = emailDomain(email);
  // A parent domain on the local list also covers its subdomains (e.g. x.mailinator.com).
  const parts = domain.split(".");
  for (let i = 0; i < parts.length - 1; i++) if (DISPOSABLE_DOMAINS.has(parts.slice(i).join("."))) return { disposable: true, source: "local-list" };
  if (TRUSTED_DOMAINS.has(domain)) return { disposable: false, source: "trusted" };
  const hit = cache.get(domain);
  if (hit && hit.until > Date.now()) return { disposable: hit.disposable, source: "cache" };
  if (Date.now() < apiPausedUntil) return { disposable: false, source: "skipped" };
  try {
    const res = await lookup(domain);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { disposable?: unknown };
    if (typeof body.disposable !== "boolean") throw new Error("unexpected response");
    cache.set(domain, { disposable: body.disposable, until: Date.now() + DAY });
    return { disposable: body.disposable, source: "api" };
  } catch (e) {
    // Limit reached, timeout or outage: never block a real person — skip and try the API again later.
    apiPausedUntil = Date.now() + 10 * 60_000;
    console.warn(`[email-guard] disposable check skipped for ${domain}: ${(e as Error).message}`);
    return { disposable: false, source: "skipped" };
  }
}

/** Fill the canonical email of accounts created before it existed (runs once at start-up). */
export async function backfillCanonicalEmails() {
  const { prisma } = await import("./prisma.js");
  const users = await prisma.user.findMany({ where: { emailCanonical: null }, select: { id: true, email: true }, orderBy: { createdAt: "asc" } });
  for (const u of users) {
    // If an older account already owns this inbox, leave this one without a canonical value.
    await prisma.user.update({ where: { id: u.id }, data: { emailCanonical: canonicalEmail(u.email) } }).catch(() => {});
  }
}
