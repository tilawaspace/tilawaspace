import { afterAll, beforeAll, describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { api } from "./helpers.js";
import { setGoogleVerifier, type GoogleIdentity } from "../src/lib/google.js";

beforeAll(() =>
  setGoogleVerifier(async (t): Promise<GoogleIdentity> => {
    const [kind, uid, email] = t.split(":");
    if (kind !== "google") throw new Error("bad token");
    return { uid, email, emailVerified: true, name: "G" };
  }),
);
afterAll(() => setGoogleVerifier(null));

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

describe("Google sign-in handed over from the website to the app", () => {
  it("only the holder of the verifier can claim the token, once", async () => {
    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
    const idToken = "google:uidH:h@example.com".padEnd(30, "_");

    expect((await api().post("/api/v1/auth/google/handoff/claim").send({ verifier })).body.idToken).toBeNull();
    expect((await api().post("/api/v1/auth/google/handoff").send({ challenge, idToken: "bad-token-xxxxxxxxxxxxxxxx" })).status).toBe(401);
    expect((await api().post("/api/v1/auth/google/handoff").send({ challenge, idToken })).status).toBe(200);

    const other = b64url(crypto.randomBytes(32));
    expect((await api().post("/api/v1/auth/google/handoff/claim").send({ verifier: other })).body.idToken).toBeNull();
    expect((await api().post("/api/v1/auth/google/handoff/claim").send({ verifier })).body.idToken).toBe(idToken);
    expect((await api().post("/api/v1/auth/google/handoff/claim").send({ verifier })).body.idToken).toBeNull();
  });
});
