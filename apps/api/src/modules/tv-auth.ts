import { Router } from "express";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signToken } from "../lib/auth.js";
import { requireAuth, me } from "../middleware/auth.js";
import { publicUser } from "../lib/serialize.js";
import { badRequest } from "../lib/errors.js";

/**
 * Signing in on a TV with a phone (like streaming apps): typing a password with a remote is painful.
 *
 *  1. The TV asks for a pairing: POST /auth/tv/start → a short code to show ("K7P-3QX") and a secret
 *     device token it keeps to itself.
 *  2. On a phone (already signed in), the member opens tilawaspace.com/tv and enters the code:
 *     POST /auth/tv/approve { code } — the code now belongs to that account.
 *  3. The TV asks every few seconds: POST /auth/tv/poll { deviceToken } → pending, or the session.
 *
 * Codes live 10 minutes, are used once, and only the device that started one can collect its session.
 * Kept in memory (a restart just asks the TV for a new code).
 */
export const tvAuthRouter = Router();

interface Pairing { code: string; deviceHash: string; expires: number; userId?: string; collected?: boolean }
const byCode = new Map<string, Pairing>();
const byDevice = new Map<string, Pairing>();
const TTL = 10 * 60_000;
// No 0/O, 1/I/L: easy to read across a room and to type on a phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
const normal = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

function sweep() {
  const now = Date.now();
  for (const [k, p] of byCode) if (p.expires < now) { byCode.delete(k); byDevice.delete(p.deviceHash); }
}

function newCode(): string {
  for (;;) {
    const bytes = crypto.randomBytes(6);
    const c = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
    if (!byCode.has(c)) return c;
  }
}

const startLimit = rateLimit({ windowMs: 10 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });
const approveLimit = rateLimit({ windowMs: 10 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

tvAuthRouter.post("/auth/tv/start", startLimit, (_req, res) => {
  sweep();
  const code = newCode();
  const deviceToken = crypto.randomBytes(32).toString("base64url");
  const p: Pairing = { code, deviceHash: hash(deviceToken), expires: Date.now() + TTL };
  byCode.set(code, p);
  byDevice.set(p.deviceHash, p);
  res.status(201).json({ code: `${code.slice(0, 3)}-${code.slice(3)}`, deviceToken, expiresIn: TTL / 1000, interval: 3, url: "https://tilawaspace.com/tv" });
});

tvAuthRouter.post("/auth/tv/approve", approveLimit, requireAuth, (req, res) => {
  sweep();
  const { code } = z.object({ code: z.string().min(4).max(20) }).parse(req.body);
  const p = byCode.get(normal(code));
  if (!p || p.userId) throw badRequest("This code isn't valid or has expired — check the code on the TV");
  p.userId = me(req).id;
  res.json({ ok: true });
});

tvAuthRouter.post("/auth/tv/poll", async (req, res) => {
  sweep();
  const { deviceToken } = z.object({ deviceToken: z.string().min(20).max(200) }).parse(req.body);
  const p = byDevice.get(hash(deviceToken));
  if (!p) { res.json({ status: "expired" }); return; }
  if (!p.userId) { res.json({ status: "pending" }); return; }
  // Used once: the pairing is gone after the TV collects its session.
  byCode.delete(p.code);
  byDevice.delete(p.deviceHash);
  const user = await prisma.user.findUnique({ where: { id: p.userId } });
  if (!user || user.isBanned) { res.json({ status: "expired" }); return; }
  res.json({ status: "approved", token: signToken(user), user: publicUser(user, user.id) });
});

/** For tests. */
export const __tvTesting = { byCode, byDevice };
