import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from "jose";
import { config } from "../config.js";
import { unauthorized } from "./errors.js";

/**
 * Sign in with Apple.
 *  - Login: the app sends Apple's identity token; it is checked with Apple's public keys
 *    (audience = the app's bundle id). No secret is needed for this.
 *  - Account deletion: Apple requires apps to revoke the member's Apple tokens. For that the
 *    API trades the one-time authorization code for a refresh token at sign-in, and revokes it
 *    on deletion. Both need the Sign in with Apple key (APPLE_TEAM_ID, APPLE_SIGNIN_KEY_ID,
 *    APPLE_SIGNIN_PRIVATE_KEY); without it login still works and these steps are skipped.
 */
export interface AppleIdentity {
  sub: string;
  /** May be a private relay address (…@privaterelay.appleid.com); missing on some later sign-ins. */
  email?: string;
  emailVerified: boolean;
  isPrivateEmail: boolean;
  /** The bundle id the token was issued for. */
  clientId: string;
}

const JWKS = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));

async function verifyWithApple(idToken: string): Promise<AppleIdentity> {
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: "https://appleid.apple.com",
    audience: config.apple.clientIds,
    algorithms: ["RS256"],
  });
  if (!payload.sub) throw new Error("No subject");
  const bool = (v: unknown) => v === true || v === "true";
  const aud = Array.isArray(payload.aud) ? payload.aud[0] : payload.aud;
  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email.toLowerCase() : undefined,
    emailVerified: bool(payload.email_verified),
    isPrivateEmail: bool(payload.is_private_email),
    clientId: String(aud),
  };
}

let verifier: (t: string) => Promise<AppleIdentity> = verifyWithApple;
/** Tests replace the verifier (no network). */
export function setAppleVerifier(v: ((t: string) => Promise<AppleIdentity>) | null) {
  verifier = v ?? verifyWithApple;
}

export async function verifyAppleIdToken(idToken: string): Promise<AppleIdentity> {
  try {
    return await verifier(idToken);
  } catch {
    throw unauthorized("Apple sign-in could not be verified. Please try again.");
  }
}

// ─── Token exchange / revocation (needs the Sign in with Apple key) ─────────

export const appleKeyConfigured = () => !!(config.apple.teamId && config.apple.keyId && config.apple.privateKey);

function pem() {
  const raw = (config.apple.privateKey ?? "").trim();
  const text = raw.includes("BEGIN PRIVATE KEY") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return text.replace(/\\n/g, "\n");
}

async function clientSecret(clientId: string) {
  const key = await importPKCS8(pem(), "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: config.apple.keyId! })
    .setIssuer(config.apple.teamId!)
    .setSubject(clientId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
}

type Fetch = typeof fetch;
let http: Fetch = (...a) => fetch(...a);
/** Tests replace the HTTP client. */
export function setAppleHttp(f: Fetch | null) { http = f ?? ((...a) => fetch(...a)); }

/** Trade the app's one-time authorization code for a refresh token. Null when not configured or on failure. */
export async function exchangeAppleCode(code: string, clientId: string): Promise<string | null> {
  if (!appleKeyConfigured() || !code) return null;
  try {
    const res = await http("https://appleid.apple.com/auth/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: await clientSecret(clientId), code, grant_type: "authorization_code" }),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { refresh_token?: string };
    return j.refresh_token ?? null;
  } catch {
    return null;
  }
}

/** Revoke the member's Apple refresh token (account deletion). Best effort. */
export async function revokeAppleToken(refreshToken: string, clientId = config.apple.clientIds[0]): Promise<boolean> {
  if (!appleKeyConfigured() || !refreshToken) return false;
  try {
    const res = await http("https://appleid.apple.com/auth/revoke", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: await clientSecret(clientId), token: refreshToken, token_type_hint: "refresh_token" }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
