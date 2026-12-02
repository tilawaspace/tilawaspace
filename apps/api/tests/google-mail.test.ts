import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { api, auth, register } from "./helpers.js";
import { prisma } from "../src/lib/prisma.js";
import { setGoogleVerifier, type GoogleIdentity } from "../src/lib/google.js";
import { config } from "../src/config.js";
import { sendMail, setMailgunFetch, setSmtpOverride } from "../src/lib/mailer.js";
import { renderEmail } from "../src/lib/email-templates.js";

/** Fake Firebase ID tokens: "google:<uid>:<email>:<verified>". */
beforeAll(() =>
  setGoogleVerifier(async (t): Promise<GoogleIdentity> => {
    const [kind, uid, email, verified] = t.split(":");
    if (kind !== "google") throw new Error("bad token");
    return { uid, email, emailVerified: verified === "1", name: "Google Member" };
  }),
);
afterAll(() => setGoogleVerifier(null));

const idToken = (uid: string, email: string, verified = true) => `google:${uid}:${email}:${verified ? 1 : 0}`.padEnd(24, "_");
const google = (t: string) => api().post("/api/v1/auth/google").send({ idToken: t });
let n = 0;
const uniq = () => `${Date.now().toString(36)}${++n}`;

describe("sign in with Google", () => {
  it("rejects invalid tokens", async () => {
    expect((await google("not-a-valid-google-token-at-all")).status).toBe(401);
  });

  it("new member completes a profile, gets a verified account without a password, then signs in again", async () => {
    const id = uniq();
    const email = `g${id}@gmail.com`;
    const first = await google(idToken(`uid${id}`, email));
    expect(first.status).toBe(200);
    expect(first.body.needsProfile).toBe(true);
    expect(first.body.profile).toMatchObject({ email, displayName: "Google Member" });
    expect(first.body.profile.username).toMatch(/^g/);
    expect(first.body).not.toHaveProperty("token");

    const done = await api().post("/api/v1/auth/google/complete").send({
      signupToken: first.body.signupToken, username: `gm${id}`, displayName: "Google Member", country: "EG", city: "Cairo",
    });
    expect(done.status).toBe(201);
    expect(done.body.user).toMatchObject({ emailVerified: true, hasPassword: false, googleLinked: true, country: "Egypt" });
    expect(done.body.verification).toBeUndefined();
    // Completing twice is refused.
    expect((await api().post("/api/v1/auth/google/complete").send({ signupToken: first.body.signupToken, username: `gx${id}`, displayName: "x" })).status).toBe(409);

    const again = await google(idToken(`uid${id}`, email));
    expect(again.body.user.id).toBe(done.body.user.id);
    expect(again.body.token).toBeTruthy();

    // Setting a first password needs no current password; unlinking then becomes possible.
    const t = again.body.token;
    expect((await api().post("/api/v1/auth/google/unlink").set(auth(t))).status).toBe(400);
    const pw = await api().post("/api/v1/auth/change-password").set(auth(t)).send({ newPassword: "newpassword1" });
    expect(pw.status).toBe(200);
    const t2 = pw.body.token;
    expect((await api().post("/api/v1/auth/change-password").set(auth(t2)).send({ newPassword: "another123" })).status).toBe(400);
    expect((await api().post("/api/v1/auth/google/unlink").set(auth(t2))).body.googleLinked).toBe(false);
    expect((await api().post("/api/v1/auth/login").send({ login: email, password: "newpassword1" })).status).toBe(200);
  });

  it("rejects tampered or foreign signup tokens", async () => {
    const r = await api().post("/api/v1/auth/google/complete").send({ signupToken: "abc.def.ghi", username: `zz${uniq()}`, displayName: "x" });
    expect(r.status).toBe(400);
    const pw = await register();
    // A normal login token is not a signup token.
    expect((await api().post("/api/v1/auth/google/complete").send({ signupToken: pw.token, username: `zy${uniq()}`, displayName: "x" })).status).toBe(400);
  });

  it("links to an existing account with the same verified email", async () => {
    const id = uniq();
    const u = await register({ email: `link${id}@gmail.com` }, { verified: false });
    const r = await google(idToken(`luid${id}`, `link${id}@gmail.com`));
    expect(r.body.user.id).toBe(u.user.id);
    expect(r.body.user.googleLinked).toBe(true);
    expect(r.body.user.hasPassword).toBe(true);
    expect((await prisma.user.findUnique({ where: { id: u.user.id } }))!.emailVerifiedAt).not.toBeNull();
  });

  it("never links an unverified Google email to an existing account", async () => {
    const id = uniq();
    await register({ email: `unv${id}@test.com` });
    expect((await google(idToken(`uuid${id}`, `unv${id}@test.com`, false))).status).toBe(409);
  });

  it("suspended members cannot sign in with Google", async () => {
    const id = uniq();
    const u = await register({ email: `ban${id}@gmail.com` });
    await prisma.user.update({ where: { id: u.user.id }, data: { isBanned: true, bannedAt: new Date(), banReason: "spam" } });
    const r = await google(idToken(`buid${id}`, `ban${id}@gmail.com`));
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("links Google from settings, refusing an account already linked elsewhere", async () => {
    const id = uniq();
    const a = await register();
    const b = await register();
    expect((await api().post("/api/v1/auth/google/link").set(auth(a.token)).send({ idToken: idToken(`share${id}`, `s${id}@gmail.com`) })).body.googleLinked).toBe(true);
    expect((await api().post("/api/v1/auth/google/link").set(auth(b.token)).send({ idToken: idToken(`share${id}`, `s${id}@gmail.com`) })).status).toBe(409);
  });
});

describe("Mailgun", () => {
  const saved = { ...config.mailgun };
  afterEach(() => {
    Object.assign(config.mailgun, saved);
    setMailgunFetch((...a) => fetch(...a));
  });

  it("sends through the Mailgun HTTP API with basic auth and no tracking", async () => {
    Object.assign(config.mailgun, { apiKey: "key-test", domain: "mg.example.com", region: "eu" });
    let call: { url: string; init: RequestInit } | undefined;
    setMailgunFetch((async (url: string, init: RequestInit) => {
      call = { url, init };
      return new Response(JSON.stringify({ id: "<1@mg>", message: "Queued" }), { status: 200 });
    }) as typeof fetch);
    expect(await sendMail("to@example.com", "Hello", "text body", "<p>html</p>", ["verify_email"])).toBe("mailgun");
    expect(call!.url).toBe("https://api.eu.mailgun.net/v3/mg.example.com/messages");
    expect((call!.init.headers as Record<string, string>).Authorization).toBe("Basic " + Buffer.from("api:key-test").toString("base64"));
    const form = call!.init.body as URLSearchParams;
    expect(form.get("to")).toBe("to@example.com");
    expect(form.get("html")).toBe("<p>html</p>");
    expect(form.get("o:tracking")).toBe("no");
    expect(form.getAll("o:tag")).toEqual(["verify_email"]);
  });

  it("surfaces Mailgun errors", async () => {
    Object.assign(config.mailgun, { apiKey: "bad", domain: "mg.example.com", region: "us" });
    setMailgunFetch((async () => new Response("Forbidden", { status: 401 })) as typeof fetch);
    await expect(sendMail("to@example.com", "x", "y")).rejects.toThrow(/Mailgun 401/);
  });
});

describe("Email fallback and templates", () => {
  const saved = { ...config.mailgun };
  afterEach(() => {
    Object.assign(config.mailgun, saved);
    setMailgunFetch((...a) => fetch(...a));
    setSmtpOverride(null);
  });

  it("falls back to the host's mail server when Mailgun hits its limit, then skips Mailgun for a while", async () => {
    Object.assign(config.mailgun, { apiKey: "key", domain: "mg.example.com", region: "us" });
    let mailgunCalls = 0;
    setMailgunFetch((async () => { mailgunCalls++; return new Response("Domain sending limit reached", { status: 429 }); }) as typeof fetch);
    const smtpSent: string[] = [];
    setSmtpOverride(async (m) => { smtpSent.push(m.subject); });
    expect(await sendMail("a@example.com", "First", "t")).toBe("smtp");
    expect(await sendMail("b@example.com", "Second", "t")).toBe("smtp");
    expect(smtpSent).toEqual(["First", "Second"]);
    expect(mailgunCalls).toBe(1); // paused after the limit error
  });

  it("falls back on any Mailgun failure, and reports when every provider failed", async () => {
    Object.assign(config.mailgun, { apiKey: "key", domain: "mg.example.com", region: "us" });
    setMailgunFetch((async () => { throw new Error("network down"); }) as typeof fetch);
    setSmtpOverride(async () => {});
    expect(await sendMail("a@example.com", "x", "y")).toBe("smtp");
    setSmtpOverride(async () => { throw new Error("smtp refused"); });
    await expect(sendMail("a@example.com", "x", "y")).rejects.toThrow(/mailgun: network down \| smtp: smtp refused/);
  });

  it("renders a bilingual, escaped layout with a plain-text twin", () => {
    const ar = renderEmail({ lang: "ar", subject: "رمز التأكيد", preheader: "رمزك", heading: "تأكيد البريد", paragraphs: ["<script>x</script>"], code: "123456", note: "تجاهل الرسالة" });
    expect(ar.html).toContain('dir="rtl"');
    expect(ar.html).toContain("123456");
    expect(ar.html).not.toContain("<script>");
    expect(ar.html).toContain("&lt;script&gt;");
    expect(ar.text).toContain("123456");
    const en = renderEmail({ lang: "en", subject: "Hi", preheader: "p", heading: "Hello", paragraphs: ["Body"], button: { label: "Open", url: "https://x.test/a" } });
    expect(en.html).toContain('dir="ltr"');
    expect(en.html).toContain('href="https://x.test/a"');
    expect(en.text).toContain("Open: https://x.test/a");
  });
});
