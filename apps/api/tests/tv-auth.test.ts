import { describe, expect, it } from "vitest";
import { api, auth, register } from "./helpers.js";

describe("Signing in on a TV with a code from the phone", () => {
  it("the TV gets a session once the code is approved on a signed-in phone, once", async () => {
    const start = await api().post("/api/v1/auth/tv/start");
    expect(start.status).toBe(201);
    const { code, deviceToken } = start.body as { code: string; deviceToken: string };
    expect(code).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
    // The QR for the phone's camera: a square of modules opening the page with this code.
    const qr = start.body.qr as string[];
    expect(qr.length).toBeGreaterThanOrEqual(21);
    expect(qr.every((r) => r.length === qr.length && /^[01]+$/.test(r))).toBe(true);
    expect(start.body.link).toBe(`https://tilawaspace.com/tv?code=${code.replace("-", "")}`);

    expect((await api().post("/api/v1/auth/tv/poll").send({ deviceToken })).body.status).toBe("pending");
    // Approving needs a signed-in member.
    expect((await api().post("/api/v1/auth/tv/approve").send({ code })).status).toBe(401);
    const { token, user } = await register();
    // Lower case and without the dash, as typed on a phone.
    expect((await api().post("/api/v1/auth/tv/approve").set(auth(token)).send({ code: code.replace("-", "").toLowerCase() })).status).toBe(200);
    // The same code can't be approved again (by anyone).
    expect((await api().post("/api/v1/auth/tv/approve").set(auth(token)).send({ code })).status).toBe(400);

    // Another device can't collect it.
    expect((await api().post("/api/v1/auth/tv/poll").send({ deviceToken: "x".repeat(43) })).body.status).toBe("expired");
    const done = await api().post("/api/v1/auth/tv/poll").send({ deviceToken });
    expect(done.body.status).toBe("approved");
    expect(done.body.user.id).toBe(user.id);
    const meRes = await api().get("/api/v1/auth/me").set(auth(done.body.token));
    expect(meRes.status).toBe(200);
    // Used once.
    expect((await api().post("/api/v1/auth/tv/poll").send({ deviceToken })).body.status).toBe("expired");
  });

  it("an unknown code is refused", async () => {
    const { token } = await register();
    expect((await api().post("/api/v1/auth/tv/approve").set(auth(token)).send({ code: "ZZZ-ZZZ" })).status).toBe(400);
  });
});
