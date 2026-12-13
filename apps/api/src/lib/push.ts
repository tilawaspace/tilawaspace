import { importPKCS8, SignJWT } from "jose";
import type { DevicePlatform, PushProvider } from "@prisma/client";
import { prisma } from "./prisma.js";
import { config } from "../config.js";

/**
 * Push delivery for every platform.
 *  - FCM HTTP v1 (web, Android, iOS through APNs) authenticated with a Firebase service account.
 *  - Huawei Push Kit (HMS) for Huawei devices without Google services.
 * Tokens that the provider reports as invalid are deleted automatically.
 */

export interface PushMessage {
  title: string;
  body: string;
  /** In-site path ("/review/123") or absolute https URL opened on tap. */
  link?: string | null;
  image?: string | null;
  /** Groups/replaces notifications of the same kind on the device. */
  tag?: string;
  data?: Record<string, string>;
}

export interface PushTarget {
  token: string;
  platform: DevicePlatform;
  provider: PushProvider;
}

export type PushResult = "ok" | "invalid" | "error";
export type PushTransport = (target: PushTarget, msg: PushMessage) => Promise<PushResult>;

// ── Service account / OAuth ───────────────────────────────────────────

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let serviceAccount: ServiceAccount | null | undefined;
function getServiceAccount(): ServiceAccount | null {
  if (serviceAccount !== undefined) return serviceAccount;
  const raw = config.firebase.serviceAccount?.trim();
  serviceAccount = null;
  if (raw) {
    try {
      const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const sa = JSON.parse(json) as ServiceAccount;
      if (sa.client_email && sa.private_key) serviceAccount = sa;
    } catch {
      console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON (raw or base64)");
    }
  }
  return serviceAccount;
}

export const fcmConfigured = () => !!getServiceAccount();
export const hmsConfigured = () => !!(config.hms.appId && config.hms.clientId && config.hms.clientSecret);
export const pushConfigured = () => fcmConfigured() || hmsConfigured();

const tokenCache: Record<string, { token: string; exp: number }> = {};

async function googleAccessToken(): Promise<string> {
  const c = tokenCache.google;
  if (c && c.exp > Date.now() + 60_000) return c.token;
  const sa = getServiceAccount()!;
  const key = await importPKCS8(sa.private_key, "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/firebase.messaging" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google OAuth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache.google = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

async function hmsAccessToken(): Promise<string> {
  const c = tokenCache.hms;
  if (c && c.exp > Date.now() + 60_000) return c.token;
  const res = await fetch("https://oauth-login.cloud.huawei.com/oauth2/v3/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: config.hms.clientId!, client_secret: config.hms.clientSecret! }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HMS OAuth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache.hms = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

// ── Message builders ─────────────────────────────────────────────────

const absolute = (link?: string | null) =>
  !link ? config.appUrl : /^https?:\/\//.test(link) ? link : config.appUrl.replace(/\/$/, "") + (link.startsWith("/") ? link : `/${link}`);

function dataPayload(msg: PushMessage): Record<string, string> {
  // FCM data values must be strings.
  const d: Record<string, string> = { ...(msg.data ?? {}), title: msg.title, body: msg.body, link: msg.link ?? "/" };
  if (msg.image) d.image = msg.image;
  if (msg.tag) d.tag = msg.tag;
  return d;
}

/** FCM HTTP v1 message for one token, shaped for its platform. */
export function buildFcmMessage(target: PushTarget, msg: PushMessage) {
  const data = dataPayload(msg);
  if (target.platform === "WEB") {
    // Data-only: the site's service worker renders it, so the look and the click target are ours.
    return {
      token: target.token,
      data,
      webpush: { headers: { Urgency: "high", TTL: "86400" }, fcm_options: { link: absolute(msg.link) } },
    };
  }
  return {
    token: target.token,
    notification: { title: msg.title, body: msg.body, ...(msg.image ? { image: msg.image } : {}) },
    data,
    android: { priority: "HIGH", notification: { channel_id: "default", sound: "default", ...(msg.tag ? { tag: msg.tag } : {}) } },
    apns: {
      headers: { "apns-priority": "10", ...(msg.tag ? { "apns-collapse-id": msg.tag.slice(0, 64) } : {}) },
      payload: { aps: { sound: "default", "mutable-content": 1 } },
      ...(msg.image ? { fcm_options: { image: msg.image } } : {}),
    },
  };
}

async function sendFcm(target: PushTarget, msg: PushMessage): Promise<PushResult> {
  const sa = getServiceAccount();
  if (!sa) return "error";
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id || config.firebase.projectId}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await googleAccessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: buildFcmMessage(target, msg) }),
    signal: AbortSignal.timeout(15_000),
  });
  if (res.ok) return "ok";
  const text = await res.text().catch(() => "");
  // 404 UNREGISTERED / 400 INVALID_ARGUMENT on the token → the token is dead.
  if (res.status === 404 || /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT.*token/i.test(text)) return "invalid";
  if (res.status === 401) delete tokenCache.google;
  console.error(`FCM ${res.status}: ${text.slice(0, 200)}`);
  return "error";
}

async function sendHms(target: PushTarget, msg: PushMessage): Promise<PushResult> {
  if (!hmsConfigured()) return "error";
  const res = await fetch(`https://push-api.cloud.huawei.com/v1/${config.hms.appId}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await hmsAccessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      validate_only: false,
      message: {
        token: [target.token],
        data: JSON.stringify(dataPayload(msg)),
        android: {
          urgency: "HIGH",
          notification: {
            title: msg.title,
            body: msg.body,
            ...(msg.image ? { image: msg.image } : {}),
            ...(msg.tag ? { tag: msg.tag } : {}),
            // Opens the app on the notification's screen (MainActivity reads tilawaspace://open?link=…).
            click_action: { type: 1, intent: `intent://open?link=${encodeURIComponent(msg.link ?? "/")}#Intent;scheme=tilawaspace;launchFlags=0x4000000;end` },
          },
        },
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await res.json().catch(() => ({}))) as { code?: string; msg?: string };
  if (res.ok && j.code === "80000000") return "ok";
  // 80300007: all tokens invalid.
  if (j.code === "80300007" || j.code === "80100000") return "invalid";
  if (res.status === 401) delete tokenCache.hms;
  console.error(`HMS ${res.status} ${j.code}: ${j.msg}`);
  return "error";
}

const realTransport: PushTransport = (target, msg) => (target.provider === "HMS" ? sendHms(target, msg) : sendFcm(target, msg));
let transport: PushTransport = realTransport;
let transportOverridden = false;

/** Tests replace the network transport with a recorder. */
export function setPushTransport(t: PushTransport | null) {
  transport = t ?? realTransport;
  transportOverridden = !!t;
}

const canSend = (provider: PushProvider) =>
  transportOverridden || (provider === "HMS" ? hmsConfigured() : fcmConfigured());

// ── Delivery ─────────────────────────────────────────────────────────

export type Localized = (locale: "ar" | "en") => PushMessage;

export interface DeliveryStats {
  devices: number;
  success: number;
  failure: number;
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

/**
 * Deliver to every registered device of the given users. Each device gets the message
 * in its own language (device locale, else the member's site language).
 */
export async function deliverToUsers(userIds: string[], build: Localized, opts: { platforms?: DevicePlatform[] } = {}): Promise<DeliveryStats> {
  const stats: DeliveryStats = { devices: 0, success: 0, failure: 0 };
  if (!userIds.length) return stats;
  const devices = await prisma.deviceToken.findMany({
    where: { userId: { in: [...new Set(userIds)] }, ...(opts.platforms?.length ? { platform: { in: opts.platforms } } : {}) },
    include: { user: { select: { locale: true } } },
  });
  const usable = devices.filter((d) => canSend(d.provider));
  stats.devices = usable.length;
  const cache: Partial<Record<"ar" | "en", PushMessage>> = {};
  const dead: string[] = [];
  await pool(usable, 20, async (d) => {
    const lang: "ar" | "en" = (d.locale ?? d.user.locale)?.startsWith("en") ? "en" : "ar";
    const msg = (cache[lang] ??= build(lang));
    let r: PushResult;
    try {
      r = await transport({ token: d.token, platform: d.platform, provider: d.provider }, msg);
    } catch (e) {
      console.error("push failed", (e as Error).message);
      r = "error";
    }
    if (r === "ok") stats.success++;
    else {
      stats.failure++;
      if (r === "invalid") dead.push(d.id);
    }
  });
  if (dead.length) await prisma.deviceToken.deleteMany({ where: { id: { in: dead } } });
  return stats;
}

/** Fire-and-forget wrapper: push problems must never break the request that caused them. */
const pending = new Set<Promise<void>>();
export function pushInBackground(userIds: string[], build: Localized) {
  if (!transportOverridden && !pushConfigured()) return;
  const p: Promise<void> = deliverToUsers(userIds, build).then(
    () => undefined,
    (e) => console.error("push delivery failed", e),
  );
  pending.add(p);
  p.finally(() => pending.delete(p));
}

/** Wait for background deliveries (tests, graceful shutdown). */
export async function flushPushes() {
  while (pending.size) await Promise.all([...pending]);
}
