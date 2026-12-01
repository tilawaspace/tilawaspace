import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

export const app = createApp();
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

export async function makeAdmin(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { role: "ADMIN" } });
}
