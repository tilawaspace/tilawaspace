import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { conflict, unauthorized, badRequest } from "../lib/errors.js";
import { publicUser } from "../lib/serialize.js";
import { me, requireAuth, suspendedError } from "../middleware/auth.js";
import { config } from "../config.js";
import { normalizeCountry } from "./geo.js";
import { consumeCode, issueCode, issueVerificationCode, verifyCode } from "../lib/verification.js";

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: config.isTest ? 10_000 : 30, standardHeaders: true, legacyHeaders: false });

const username = z
  .string()
  .min(3)
  .max(30)
  .regex(/^[a-zA-Z0-9_.]+$/, "Username may contain letters, digits, _ and . only")
  .transform((s) => s.toLowerCase());

const registerSchema = z.object({
  email: z.email().transform((s) => s.toLowerCase()),
  username,
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  displayName: z.string().min(1).max(80),
  accountType: z.enum(["PERSONAL", "INSTITUTION"]).default("PERSONAL"),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  country: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  locale: z.enum(["ar", "en"]).default("ar"),
});

authRouter.post("/register", limiter, async (req, res) => {
  const input = registerSchema.parse(req.body);
  const exists = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
  });
  if (exists) throw conflict(exists.email === input.email ? "Email is already registered" : "Username is taken");

  const { password, ...rest } = input;
  rest.country = normalizeCountry(rest.country) ?? undefined;
  const user = await prisma.user.create({
    data: {
      ...rest,
      passwordHash: await hashPassword(password),
      notificationPrefs: { create: {} },
      ...(input.accountType === "INSTITUTION" ? { institutionProfile: { create: {} } } : {}),
    },
  });
  const verification = await issueVerificationCode(user);
  res.status(201).json({ token: signToken(user), user: publicUser(user, user.id), verification });
});

authRouter.post("/verify-email", limiter, requireAuth, async (req, res) => {
  const { code } = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") }).parse(req.body);
  const user = me(req);
  if (!user.emailVerifiedAt) await verifyCode(user, code);
  res.json({ verified: true });
});

authRouter.post("/resend-verification", limiter, requireAuth, async (req, res) => {
  const user = me(req);
  if (user.emailVerifiedAt) {
    res.json({ verified: true });
    return;
  }
  res.json({ verified: false, ...(await issueVerificationCode(user, { enforceCooldown: true })) });
});

const loginSchema = z.object({
  login: z.string().min(1), // email or username
  password: z.string().min(1),
});

authRouter.post("/login", limiter, async (req, res) => {
  const { login, password } = loginSchema.parse(req.body);
  const key = login.trim().toLowerCase();
  const user = await prisma.user.findFirst({ where: { OR: [{ email: key }, { username: key }] } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) throw unauthorized("Invalid credentials");
  // Only someone who knows the password learns that the account is suspended.
  if (user.isBanned) throw suspendedError(user);
  res.json({ token: signToken(user), user: publicUser(user, user.id) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: me(req).id },
    include: { teacherProfile: true, institutionProfile: true, notificationPrefs: true },
  });
  const { teacherProfile, institutionProfile, notificationPrefs, ...u } = user;
  res.json({ user: { ...publicUser(u, u.id), teacherProfile, institutionProfile, notificationPrefs } });
});

authRouter.post("/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = z
    .object({ currentPassword: z.string(), newPassword: z.string().min(8).max(200) })
    .parse(req.body);
  const user = me(req);
  if (!(await verifyPassword(currentPassword, user.passwordHash))) throw badRequest("Current password is incorrect");
  // Bumping the token version signs out every other device.
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
  });
  res.json({ ok: true, token: signToken(updated) });
});

/**
 * Forgot password: always answers the same way so it cannot be used to discover
 * which emails are registered. A 6-digit code is emailed if the account exists.
 */
authRouter.post("/forgot-password", limiter, async (req, res) => {
  const { email } = z.object({ email: z.email().transform((s) => s.toLowerCase()) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  let devCode: string | undefined;
  if (user && !user.isBanned) {
    try {
      devCode = (await issueCode(user, "RESET_PASSWORD", { enforceCooldown: true })).devCode;
    } catch {
      /* cooldown — respond identically */
    }
  }
  res.json({ ok: true, ...(config.emailDevShowCode && devCode ? { devCode } : {}) });
});

authRouter.post("/reset-password", limiter, async (req, res) => {
  const { email, code, newPassword } = z
    .object({
      email: z.email().transform((s) => s.toLowerCase()),
      code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
      newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
    })
    .parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw badRequest("The code has expired. Request a new one.");
  if (user.isBanned) throw suspendedError(user);
  await consumeCode(user, "RESET_PASSWORD", code);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      tokenVersion: { increment: 1 },
      // Receiving the code proves ownership of the email address.
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
    },
  });
  res.json({ ok: true });
});
