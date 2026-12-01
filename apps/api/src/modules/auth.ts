import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { conflict, unauthorized, badRequest } from "../lib/errors.js";
import { publicUser } from "../lib/serialize.js";
import { me, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";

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
  const user = await prisma.user.create({
    data: {
      ...rest,
      passwordHash: await hashPassword(password),
      notificationPrefs: { create: {} },
      ...(input.accountType === "INSTITUTION" ? { institutionProfile: { create: {} } } : {}),
    },
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user, user.id) });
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
  if (user.isBanned) throw unauthorized("This account has been suspended");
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
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
  res.json({ ok: true });
});
