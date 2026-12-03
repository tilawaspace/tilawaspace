import { createRemoteJWKSet, jwtVerify } from "jose";
import { config } from "../config.js";
import { unauthorized } from "./errors.js";

/**
 * Verifies Firebase Authentication ID tokens (Google sign-in) with Google's public keys.
 * No service account is needed for this — only the Firebase project id.
 */
export interface GoogleIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  /** Google profile photo (https), sized up from the default 96px. */
  picture?: string;
}

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

async function verifyWithGoogle(idToken: string): Promise<GoogleIdentity> {
  const pid = config.firebase.projectId;
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${pid}`,
    audience: pid,
    algorithms: ["RS256"],
  });
  const firebase = payload.firebase as { sign_in_provider?: string } | undefined;
  if (!payload.sub || firebase?.sign_in_provider !== "google.com") throw new Error("Not a Google sign-in");
  if (typeof payload.email !== "string") throw new Error("Google account has no email");
  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : undefined,
    picture: typeof payload.picture === "string" && payload.picture.startsWith("https://") ? payload.picture.replace(/=s\d+(-c)?$/, "=s256-c") : undefined,
  };
}

let verifier: (t: string) => Promise<GoogleIdentity> = verifyWithGoogle;
/** Tests replace the verifier (no network). */
export function setGoogleVerifier(v: ((t: string) => Promise<GoogleIdentity>) | null) {
  verifier = v ?? verifyWithGoogle;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  try {
    return await verifier(idToken);
  } catch {
    throw unauthorized("Google sign-in could not be verified. Please try again.");
  }
}
