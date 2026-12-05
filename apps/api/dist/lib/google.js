import { createRemoteJWKSet, jwtVerify } from "jose";
import { config } from "../config.js";
import { unauthorized } from "./errors.js";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
async function verifyWithGoogle(idToken) {
    const pid = config.firebase.projectId;
    const { payload } = await jwtVerify(idToken, JWKS, {
        issuer: `https://securetoken.google.com/${pid}`,
        audience: pid,
        algorithms: ["RS256"],
    });
    const firebase = payload.firebase;
    if (!payload.sub || firebase?.sign_in_provider !== "google.com")
        throw new Error("Not a Google sign-in");
    if (typeof payload.email !== "string")
        throw new Error("Google account has no email");
    return {
        uid: payload.sub,
        email: payload.email.toLowerCase(),
        emailVerified: payload.email_verified === true,
        name: typeof payload.name === "string" ? payload.name : undefined,
        picture: typeof payload.picture === "string" && payload.picture.startsWith("https://") ? payload.picture.replace(/=s\d+(-c)?$/, "=s256-c") : undefined,
    };
}
let verifier = verifyWithGoogle;
/** Tests replace the verifier (no network). */
export function setGoogleVerifier(v) {
    verifier = v ?? verifyWithGoogle;
}
export async function verifyGoogleIdToken(idToken) {
    try {
        return await verifier(idToken);
    }
    catch {
        throw unauthorized("Google sign-in could not be verified. Please try again.");
    }
}
//# sourceMappingURL=google.js.map