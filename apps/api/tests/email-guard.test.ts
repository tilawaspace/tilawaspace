import { afterAll, describe, expect, it } from "vitest";
import { api } from "./helpers.js";
import { canonicalEmail, checkDisposable, setDisposableLookup } from "../src/lib/email-guard.js";

const ok = (body: object) => async () => new Response(JSON.stringify(body), { status: 200 });
afterAll(() => setDisposableLookup(ok({ disposable: false })));

describe("canonical emails", () => {
  it("maps aliases of one inbox to the same address", () => {
    expect(canonicalEmail("mwaked301@gmail.com")).toBe("mwaked301@gmail.com");
    expect(canonicalEmail("MWaked301+1@Gmail.com")).toBe("mwaked301@gmail.com");
    expect(canonicalEmail("m.waked.301+spam@googlemail.com")).toBe("mwaked301@gmail.com");
    expect(canonicalEmail("ali+news@outlook.com")).toBe("ali@outlook.com");
    // Dots only matter for Gmail.
    expect(canonicalEmail("a.b@yahoo.com")).toBe("a.b@yahoo.com");
  });

  it("refuses a second account for the same inbox", async () => {
    const id = Date.now().toString(36);
    const reg = (email: string, username: string) =>
      api().post("/api/v1/auth/register").send({ email, username, password: "password123", displayName: "X" });
    expect((await reg(`dup.${id}@gmail.com`, `dup_${id}`)).status).toBe(201);
    for (const [i, alias] of [`dup${id}@gmail.com`, `dup.${id}+2@gmail.com`, `D.U.P.${id}@googlemail.com`].entries()) {
      const r = await reg(alias, `dup_${id}_${i}`);
      expect(r.status).toBe(409);
      expect(r.body.error.message).toMatch(/already exists for this email/);
    }
    // The alias also works for signing in and password reset lookups.
    expect((await api().post("/api/v1/auth/login").send({ login: `dup${id}+x@gmail.com`, password: "password123" })).status).toBe(200);
  });
});

describe("disposable emails", () => {
  it("blocks known throwaway domains without calling the API", async () => {
    let calls = 0;
    setDisposableLookup(async () => { calls++; return new Response("{}", { status: 500 }); });
    expect(await checkDisposable("x@mailinator.com")).toEqual({ disposable: true, source: "local-list" });
    expect(await checkDisposable("x@inbox.yopmail.com")).toMatchObject({ disposable: true });
    expect(await checkDisposable("x@gmail.com")).toEqual({ disposable: false, source: "trusted" });
    expect(await checkDisposable("x@icloud.com")).toEqual({ disposable: false, source: "trusted" });
    expect(calls).toBe(0);
  });

  it("asks the API for unknown domains once, then uses the cache", async () => {
    let calls = 0;
    setDisposableLookup(async (d) => { calls++; return new Response(JSON.stringify({ disposable: d === "burner.example" }), { status: 200 }); });
    expect(await checkDisposable("a@burner.example")).toEqual({ disposable: true, source: "api" });
    expect(await checkDisposable("b@burner.example")).toEqual({ disposable: true, source: "cache" });
    expect(await checkDisposable("a@my-company.example")).toEqual({ disposable: false, source: "api" });
    expect(calls).toBe(2);
  });

  it("skips the check (never blocks) when the API errors or hits its limit", async () => {
    setDisposableLookup(async () => new Response("Too Many Requests", { status: 429 }));
    expect(await checkDisposable("a@unknown-co.example")).toEqual({ disposable: false, source: "skipped" });
    // While paused, no further calls are made.
    let calls = 0;
    const r = await checkDisposable("b@another.example");
    expect(r.source).toBe("skipped");
    expect(calls).toBe(0);
    setDisposableLookup(async () => { throw new Error("timeout"); });
    expect((await checkDisposable("c@third.example")).disposable).toBe(false);
  });

  it("registration refuses disposable addresses and accepts normal ones", async () => {
    setDisposableLookup(ok({ disposable: false }));
    const id = Date.now().toString(36);
    const bad = await api().post("/api/v1/auth/register").send({ email: `x${id}@mailinator.com`, username: `tmp_${id}`, password: "password123", displayName: "X" });
    expect(bad.status).toBe(400);
    expect(bad.body.error.message).toMatch(/disposable/);
    setDisposableLookup(async () => new Response("", { status: 503 })); // API down → sign-up continues
    const good = await api().post("/api/v1/auth/register").send({ email: `x${id}@smallcompany.example`, username: `ok_${id}`, password: "password123", displayName: "X" });
    expect(good.status).toBe(201);
  });
});
