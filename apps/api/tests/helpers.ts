import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

import { setDisposableLookup } from "../src/lib/email-guard.js";

export const app = createApp();
// No network in tests: the disposable-email API answers "not disposable" unless a test overrides it.
setDisposableLookup(async () => new Response(JSON.stringify({ disposable: false }), { status: 200 }));
export const api = () => request(app);

let n = 0;
/** Register a user and (by default) mark their email verified, as most tests assume. */
export async function register(overrides: Record<string, unknown> = {}, { verified = true } = {}) {
  n++;
  const id = `${Date.now().toString(36)}${n}`;
  const res = await api()
    .post("/api/v1/auth/register")
    .send({ email: `u${id}@test.com`, username: `u${id}`, password: "password123", displayName: `User ${n}`, ...overrides });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  if (verified) await prisma.user.update({ where: { id: res.body.user.id }, data: { emailVerifiedAt: new Date() } });
  return {
    token: res.body.token as string,
    user: res.body.user as { id: string; username: string },
    devCode: res.body.verification?.devCode as string | undefined,
  };
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function makeTeacher(token: string, verified = false) {
  const res = await api().put("/api/v1/teachers/me").set(auth(token)).send({ specializations: ["HIFZ"], teachingModes: ["ONLINE"] });
  if (verified) await prisma.teacherProfile.update({ where: { userId: res.body.teacherProfile.userId }, data: { isVerified: true } });
  return res;
}

/** A tiny valid WAV file (0.1 s of silence). */
export function wavBuffer() {
  const n = 800;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

/** A tiny valid PNG (1×1). */
export const pngBuffer = () =>
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

export async function uploadAs(token: string, buf: Buffer, filename: string, contentType: string) {
  return api().post("/api/v1/uploads").set(auth(token)).attach("file", buf, { filename, contentType });
}

export async function makeAdmin(userId: string, role: "ADMIN" | "MODERATOR" = "ADMIN") {
  await prisma.user.update({ where: { id: userId }, data: { role } });
}
