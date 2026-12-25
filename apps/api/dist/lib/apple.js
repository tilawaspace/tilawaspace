import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from "jose";
import { config } from "../config.js";
import { unauthorized } from "./errors.js";
const JWKS = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));
async function verifyWithApple(idToken) {
    const { payload } = await jwtVerify(idToken, JWKS, {
        issuer: "https://appleid.apple.com",
        audience: config.apple.clientIds,
        algorithms: ["RS256"],
    });
    if (!payload.sub)
        throw new Error("No subject");
    const bool = (v) => v === true || v === "true";
    const aud = Array.isArray(payload.aud) ? payload.aud[0] : payload.aud;
    return {
        sub: payload.sub,
        email: typeof payload.email === "string" ? payload.email.toLowerCase() : undefined,
        emailVerified: bool(payload.email_verified),
        isPrivateEmail: bool(payload.is_private_email),
        clientId: String(aud),
    };
}
let verifier = verifyWithApple;
/** Tests replace the verifier (no network). */
export function setAppleVerifier(v) {
    verifier = v ?? verifyWithApple;
}
export async function verifyAppleIdToken(idToken) {
    try {
        return await verifier(idToken);
    }
    catch {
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
async function clientSecret(clientId) {
    const key = await importPKCS8(pem(), "ES256");
    return new SignJWT({})
        .setProtectedHeader({ alg: "ES256", kid: config.apple.keyId })
        .setIssuer(config.apple.teamId)
        .setSubject(clientId)
        .setAudience("https://appleid.apple.com")
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(key);
}
let http = (...a) => fetch(...a);
/** Tests replace the HTTP client. */
export function setAppleHttp(f) { http = f ?? ((...a) => fetch(...a)); }
/** Trade the app's one-time authorization code for a refresh token. Null when not configured or on failure. */
export async function exchangeAppleCode(code, clientId) {
    if (!appleKeyConfigured() || !code)
        return null;
    try {
        const res = await http("https://appleid.apple.com/auth/token", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ client_id: clientId, client_secret: await clientSecret(clientId), code, grant_type: "authorization_code" }),
        });
        if (!res.ok)
            return null;
        const j = (await res.json());
        return j.refresh_token ?? null;
    }
    catch {
        return null;
    }
}
/** Revoke the member's Apple refresh token (account deletion). Best effort. */
export async function revokeAppleToken(refreshToken, clientId = config.apple.clientIds[0]) {
    if (!appleKeyConfigured() || !refreshToken)
        return false;
    try {
        const res = await http("https://appleid.apple.com/auth/revoke", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ client_id: clientId, client_secret: await clientSecret(clientId), token: refreshToken, token_type_hint: "refresh_token" }),
        });
        return res.ok;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=apple.js.map