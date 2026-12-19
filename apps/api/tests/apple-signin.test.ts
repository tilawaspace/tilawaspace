import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { api } from "./helpers.js";
import { setAppleVerifier, type AppleIdentity } from "../src/lib/apple.js";

// Fake tokens: "apple:<sub>:<email>:<private?>"
beforeAll(() =>
  setAppleVerifier(async (t): Promise<AppleIdentity> => {
    const [kind, sub, email, priv] = t.split(":");
    if (kind !== "apple") throw new Error("bad token");
    return { sub, email: email || undefined, emailVerified: true, isPrivateEmail: priv === "p", clientId: "com.tilawaspace.app" };
  }),
);
afterAll(() => setAppleVerifier(null));

const tok = (s: string) => s.padEnd(30, "_");

describe("Sign in with Apple", () => {
  it("new member completes a profile, then signs in directly; tokens are never exposed", async () => {
    expect((await api().post("/api/v1/auth/apple").send({ idToken: tok("nope:x") })).status).toBe(401);

    const first = await api().post("/api/v1/auth/apple").send({ idToken: tok("apple:subA1:abc@privaterelay.appleid.com:p"), displayName: "Ali" });
    expect(first.status).toBe(200);
    expect(first.body.needsProfile).toBe(true);
    expect(first.body.profile.displayName).toBe("Ali");
    expect(first.body.profile.email).toBe(""); // relay address not shown

    const done = await api().post("/api/v1/auth/apple/complete").send({
      signupToken: first.body.signupToken, username: "applemember1", displayName: "Ali", locale: "ar",
    });
    expect(done.status).toBe(201);
    expect(done.body.user.appleLinked).toBe(true);
    expect(done.body.user.appleRefreshToken).toBeUndefined();
    expect(done.body.user.appleSub).toBeUndefined();

    const again = await api().post("/api/v1/auth/apple").send({ idToken: tok("apple:subA1::p") });
    expect(again.status).toBe(200);
    expect(again.body.token).toBeTruthy();
    expect(again.body.user.username).toBe("applemember1");

    const dup = await api().post("/api/v1/auth/apple/complete").send({
      signupToken: first.body.signupToken, username: "applemember2", displayName: "Ali", locale: "ar",
    });
    expect(dup.status).toBe(409);
  });

  it("asks to try again when Apple shares no email for a new member", async () => {
    const r = await api().post("/api/v1/auth/apple").send({ idToken: tok("apple:subNoMail::") });
    expect(r.status).toBe(400);
  });
});
