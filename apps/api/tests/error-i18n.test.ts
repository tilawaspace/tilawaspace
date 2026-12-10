import { describe, expect, it } from "vitest";
import { api } from "./helpers.js";

describe("error messages in the reader's language", () => {
  it("answers in Arabic with X-Lang: ar, English otherwise", async () => {
    const ar = await api().post("/api/v1/auth/login").set("X-Lang", "ar").send({ login: "nobody_here", password: "whatever1" });
    expect(ar.status).toBe(401);
    expect(ar.body.error.message).toBe("بيانات الدخول غير صحيحة.");
    const en = await api().post("/api/v1/auth/login").send({ login: "nobody_here", password: "whatever1" });
    expect(en.body.error.message).toBe("Invalid credentials");
  });

  it("translates validation issues and 'not found' nouns", async () => {
    const r = await api().post("/api/v1/auth/register").set("X-Lang", "ar").send({ email: "bad", password: "1" });
    expect(r.status).toBe(400);
    expect(r.body.error.message).toContain("البريد الإلكتروني غير صحيح.");
    expect(r.body.error.message).not.toMatch(/[A-Za-z]{4,}/);
    const nf = await api().get("/api/v1/posts/does-not-exist").set("X-Lang", "ar");
    expect(nf.status).toBe(404);
    expect(nf.body.error.message).toBe("المنشور غير موجود أو حُذف.");
  });
});
