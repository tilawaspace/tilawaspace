import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, register } from "./helpers.js";

describe("email verification", () => {
  it("blocks writes until the 6-digit code is confirmed", async () => {
    const u = await register({}, { verified: false });
    expect(u.devCode).toMatch(/^\d{6}$/);
    const me = await api().get("/api/v1/auth/me").set(auth(u.token));
    expect(me.body.user.emailVerified).toBe(false);

    const blocked = await api().post("/api/v1/posts").set(auth(u.token)).send({ content: "hello" });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("EMAIL_NOT_VERIFIED");
    // Browsing and editing one's own profile still work.
    expect((await api().get("/api/v1/posts").set(auth(u.token))).status).toBe(200);
    expect((await api().patch("/api/v1/users/me").set(auth(u.token)).send({ bio: "x" })).status).toBe(200);

    const wrong = await api().post("/api/v1/auth/verify-email").set(auth(u.token)).send({ code: u.devCode === "000000" ? "111111" : "000000" });
    expect(wrong.status).toBe(400);
    const cooldown = await api().post("/api/v1/auth/resend-verification").set(auth(u.token)).send({});
    expect(cooldown.status).toBe(429);

    const ok = await api().post("/api/v1/auth/verify-email").set(auth(u.token)).send({ code: u.devCode });
    expect(ok.body.verified).toBe(true);
    expect((await api().get("/api/v1/auth/me").set(auth(u.token))).body.user.emailVerified).toBe(true);
    expect((await api().post("/api/v1/posts").set(auth(u.token)).send({ content: "hello" })).status).toBe(201);
  });

  it("locks the code after too many wrong attempts", async () => {
    const u = await register({}, { verified: false });
    const bad = u.devCode === "123456" ? "654321" : "123456";
    for (let i = 0; i < 5; i++) await api().post("/api/v1/auth/verify-email").set(auth(u.token)).send({ code: bad });
    const res = await api().post("/api/v1/auth/verify-email").set(auth(u.token)).send({ code: u.devCode });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Too many attempts/);
  });
});

describe("geo", () => {
  it("lists countries in Arabic and English and searches cities", async () => {
    const c = await api().get("/api/v1/geo/countries");
    expect(c.body.countries.length).toBeGreaterThan(240);
    expect(c.body.countries.find((x: { code: string }) => x.code === "EG")).toMatchObject({ en: "Egypt", ar: "مصر" });
    const cities = await api().get("/api/v1/geo/countries/EG/cities?q=cai");
    expect(cities.body.cities[0]).toBe("Cairo");
    const all = await api().get("/api/v1/geo/countries/SA/cities?limit=500");
    expect(all.body.cities).toContain("Riyadh");
    expect((await api().get("/api/v1/geo/countries/XX/cities")).status).toBe(404);
  });

  it("lists Palestine (PS) and the Occupied Palestinian Territories (IL), never Israel", async () => {
    const c = await api().get("/api/v1/geo/countries");
    expect(c.body.countries.find((x: { code: string }) => x.code === "PS")).toEqual({ code: "PS", en: "Palestine", ar: "فلسطين" });
    expect(c.body.countries.find((x: { code: string }) => x.code === "IL")).toEqual({
      code: "IL", en: "Occupied Palestinian Territories", ar: "الأراضي الفلسطينية المحتلة",
    });
    expect(JSON.stringify(c.body)).not.toMatch(/Israel|إسرائيل/);
    const ps = await api().get("/api/v1/geo/countries/PS/cities?limit=500");
    for (const city of ["Gaza", "Hebron"]) expect(ps.body.cities).toContain(city);
    const il = await api().get("/api/v1/geo/countries/IL/cities?limit=500");
    for (const city of ["Haifa", "Nazareth"]) expect(il.body.cities).toContain(city);
    const cases: Array<[string, string]> = [
      ["PS", "Palestine"], ["فلسطين", "Palestine"], ["State of Palestine", "Palestine"],
      ["IL", "Occupied Palestinian Territories"], ["Israel", "Occupied Palestinian Territories"], ["إسرائيل", "Occupied Palestinian Territories"],
    ];
    for (const [i, [country, expected]] of cases.entries()) {
      const r = await api().post("/api/v1/auth/register").send({ email: `geo${i}x@test.com`, username: `geo_ps${i}`, password: "password123", displayName: "Geo", country });
      expect(r.body.user.country).toBe(expected);
    }
  });

  it("stores the canonical English country name from a code", async () => {
    const r = await api().post("/api/v1/auth/register").send({ email: "geo@test.com", username: "geo_user", password: "password123", displayName: "Geo", country: "EG", city: "Cairo" });
    expect(r.body.user.country).toBe("Egypt");
  });
});

describe("contact", () => {
  it("accepts messages from anyone and shows them to admins", async () => {
    const res = await api().post("/api/v1/contact").send({ name: "Visitor", email: "v@example.com", subject: "SUGGESTION", message: "Please add a Juz index." });
    expect(res.status).toBe(201);
    expect((await api().post("/api/v1/contact").send({ name: "x", email: "bad", subject: "GENERAL", message: "short" })).status).toBe(400);
    const admin = await register();
    await makeAdmin(admin.user.id);
    const list = await api().get("/api/v1/admin/messages").set(auth(admin.token));
    expect(list.body.data[0].message).toBe("Please add a Juz index.");
    const done = await api().patch(`/api/v1/admin/messages/${res.body.id}`).set(auth(admin.token)).send({ handled: true });
    expect(done.body.message.handled).toBe(true);
    const user = await register();
    expect((await api().get("/api/v1/admin/messages").set(auth(user.token))).status).toBe(403);
  });
});

describe("password management", () => {
  it("resets a forgotten password with an emailed code and signs out old sessions", async () => {
    const u = await register({ email: `reset${Date.now()}@test.com` }, { verified: false });
    const email = (await api().get("/api/v1/auth/me").set(auth(u.token))).body.user.email;
    // Unknown emails are told plainly that no account uses them (and get no code).
    const unknown = await api().post("/api/v1/auth/forgot-password").send({ email: "nobody@nowhere.test" });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("NO_ACCOUNT");
    const f = await api().post("/api/v1/auth/forgot-password").send({ email });
    expect(f.body.devCode).toMatch(/^\d{6}$/);
    // A resend during the cooldown answers OK and says the code was already sent
    const again = await api().post("/api/v1/auth/forgot-password").send({ email });
    expect(again.status).toBe(200);
    expect(again.body.alreadySent).toBe(true);
    const bad = f.body.devCode === "000000" ? "111111" : "000000";
    expect((await api().post("/api/v1/auth/reset-password").send({ email, code: bad, newPassword: "newpassword1" })).status).toBe(400);
    expect((await api().post("/api/v1/auth/reset-password").send({ email, code: f.body.devCode, newPassword: "short" })).status).toBe(400);
    // The email-verification code cannot be used to reset a password.
    expect((await api().post("/api/v1/auth/reset-password").send({ email, code: u.devCode, newPassword: "newpassword1" })).status).toBe(400);
    expect((await api().post("/api/v1/auth/reset-password").send({ email, code: f.body.devCode, newPassword: "newpassword1" })).status).toBe(200);
    // Code is single-use
    expect((await api().post("/api/v1/auth/reset-password").send({ email, code: f.body.devCode, newPassword: "another123" })).status).toBe(400);
    expect((await api().get("/api/v1/auth/me").set(auth(u.token))).status).toBe(401); // old session revoked
    expect((await api().post("/api/v1/auth/login").send({ login: email, password: "password123" })).status).toBe(401);
    const login = await api().post("/api/v1/auth/login").send({ login: email, password: "newpassword1" });
    expect(login.status).toBe(200);
    expect(login.body.user.emailVerified).toBe(true); // proving the code verifies the email
  });

  it("changing the password revokes other sessions but keeps the current one", async () => {
    const u = await register();
    const res = await api().post("/api/v1/auth/change-password").set(auth(u.token)).send({ currentPassword: "password123", newPassword: "changed123" });
    expect(res.status).toBe(200);
    expect((await api().get("/api/v1/auth/me").set(auth(u.token))).status).toBe(401);
    expect((await api().get("/api/v1/auth/me").set(auth(res.body.token))).status).toBe(200);
    expect((await api().post("/api/v1/auth/change-password").set(auth(res.body.token)).send({ currentPassword: "wrong", newPassword: "x12345678" })).status).toBe(400);
  });
});
