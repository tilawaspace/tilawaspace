import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { hashPassword, signToken, verifyPassword } from "../lib/auth.js";
import { conflict, unauthorized, badRequest, HttpError } from "../lib/errors.js";
import { publicUser } from "../lib/serialize.js";
import { me, requireAuth, suspendedError } from "../middleware/auth.js";
import { config } from "../config.js";
import { normalizeCountry } from "./geo.js";
import { consumeCode, issueCode, issueVerificationCode, verifyCode } from "../lib/verification.js";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { verifyGoogleIdToken } from "../lib/google.js";
import { exchangeAppleCode, verifyAppleIdToken } from "../lib/apple.js";
import { canonicalEmail, checkDisposable } from "../lib/email-guard.js";
export const authRouter = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: config.isTest ? 10_000 : 30, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
/** Names members cannot take: the official account and look-alikes of staff/site accounts. */
const RESERVED = new Set(["admin", "administrator", "tilawa", "official", "support", "moderator", "staff", "help", "team", "root", "system"]);
export const isReservedUsername = (u) => {
    const s = u.toLowerCase().replace(/[._]/g, "");
    return RESERVED.has(s) || s.includes("tilawaspace");
};
const username = z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_.]+$/, "Username may contain letters, digits, _ and . only")
    .transform((s) => s.toLowerCase())
    .refine((s) => !isReservedUsername(s), "This username is reserved");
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
    const canonical = canonicalEmail(input.email);
    const exists = await prisma.user.findFirst({
        where: { OR: [{ email: input.email }, { emailCanonical: canonical }, { username: input.username }] },
    });
    if (exists)
        throw conflict(exists.username === input.username && exists.email !== input.email && exists.emailCanonical !== canonical ? "Username is taken" : "An account already exists for this email address");
    if ((await checkDisposable(input.email)).disposable) {
        throw badRequest("Temporary or disposable email addresses can't be used. Please use your real email address.");
    }
    const { password, ...rest } = input;
    rest.country = normalizeCountry(rest.country) ?? undefined;
    const user = await prisma.user.create({
        data: {
            ...rest,
            emailCanonical: canonical,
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
    if (!user.emailVerifiedAt)
        await verifyCode(user, code);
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
    const user = await prisma.user.findFirst({
        where: { OR: [{ email: key }, { username: key }, ...(key.includes("@") ? [{ emailCanonical: canonicalEmail(key) }] : [])] },
    });
    if (!user || !(await verifyPassword(password, user.passwordHash)))
        throw unauthorized("Invalid credentials");
    // Only someone who knows the password learns that the account is suspended.
    if (user.isBanned)
        throw suspendedError(user);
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
    const { currentPassword, newPassword, googleIdToken } = z
        .object({ currentPassword: z.string().default(""), newPassword: z.string().min(8).max(200), googleIdToken: z.string().max(4096).optional() })
        .parse(req.body);
    const user = me(req);
    // Accounts created with Google set their first password without a current one. An account linked to Google
    // can also prove it's the owner by signing in with that Google account again (no need to remember the old one).
    if (user.passwordSet) {
        const byGoogle = !!googleIdToken && !!user.googleUid && (await verifyGoogleIdToken(googleIdToken)).uid === user.googleUid;
        if (!byGoogle && !(await verifyPassword(currentPassword, user.passwordHash)))
            throw badRequest("Current password is incorrect");
    }
    // Bumping the token version signs out every other device.
    const updated = await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(newPassword), passwordSet: true, tokenVersion: { increment: 1 } },
    });
    res.json({ ok: true, token: signToken(updated) });
});
/**
 * Forgot password: always answers the same way so it cannot be used to discover
 * which emails are registered. A 6-digit code is emailed if the account exists.
 */
authRouter.post("/forgot-password", limiter, async (req, res) => {
    const { email } = z.object({ email: z.email().transform((s) => s.toLowerCase()) }).parse(req.body);
    const user = await prisma.user.findFirst({ where: { OR: [{ email }, { emailCanonical: canonicalEmail(email) }] } });
    // Tell the member plainly when no account uses this email (the auth limiter keeps this
    // from being used to probe many addresses), instead of pretending a code was sent.
    if (!user)
        throw new HttpError(404, "No account uses this email. Check it, or create a new account.", "NO_ACCOUNT");
    if (user.isBanned)
        throw suspendedError(user);
    // Accounts created with Google have no password yet: the code lets them set one.
    const googleOnly = !user.passwordSet && !!user.googleUid;
    try {
        const { devCode } = await issueCode(user, "RESET_PASSWORD", { enforceCooldown: true });
        res.json({ ok: true, googleOnly, ...(config.emailDevShowCode && devCode ? { devCode } : {}) });
    }
    catch (e) {
        // A code was sent moments ago: it is still valid; say so instead of sending another.
        if (e instanceof HttpError && e.code === "COOLDOWN") {
            res.json({ ok: true, googleOnly, alreadySent: true, wait: e.details?.wait });
            return;
        }
        throw e;
    }
});
authRouter.post("/reset-password", limiter, async (req, res) => {
    const { email, code, newPassword } = z
        .object({
        email: z.email().transform((s) => s.toLowerCase()),
        code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
        newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
    })
        .parse(req.body);
    const user = await prisma.user.findFirst({ where: { OR: [{ email }, { emailCanonical: canonicalEmail(email) }] } });
    if (!user)
        throw badRequest("The code has expired. Request a new one.");
    if (user.isBanned)
        throw suspendedError(user);
    await consumeCode(user, "RESET_PASSWORD", code);
    await prisma.user.update({
        where: { id: user.id },
        data: {
            passwordHash: await hashPassword(newPassword),
            passwordSet: true,
            tokenVersion: { increment: 1 },
            // Receiving the code proves ownership of the email address.
            emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
    });
    res.json({ ok: true });
});
// ─── Sign in with Google (Firebase Authentication) ──────────────────
const SIGNUP_PURPOSE = "google-signup";
function signupToken(g) {
    return jwt.sign({ purpose: SIGNUP_PURPOSE, uid: g.uid, email: g.email, ev: g.emailVerified, name: g.name, pic: g.picture }, config.jwtSecret, { expiresIn: "30m" });
}
function readSignupToken(token) {
    try {
        const p = jwt.verify(token, config.jwtSecret);
        if (p.purpose !== SIGNUP_PURPOSE)
            throw new Error();
        return { uid: p.uid, email: p.email, emailVerified: p.ev, name: p.name, picture: p.pic };
    }
    catch {
        throw badRequest("Your Google sign-in expired. Please continue with Google again.");
    }
}
async function suggestUsername(email) {
    const base = (email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "").replace(/^\.+|\.+$/g, "") || "member").slice(0, 24).padEnd(3, "0");
    for (let i = 0; i < 20; i++) {
        const candidate = i === 0 ? base : `${base}${crypto.randomInt(10, 9999)}`;
        if (!(await prisma.user.findUnique({ where: { username: candidate } })))
            return candidate;
    }
    return `${base}${Date.now() % 100000}`;
}
/**
 * Exchange a Firebase ID token for a TilawaSpace session.
 *  1. A member already linked to this Google account signs in.
 *  2. A member with the same (Google-verified) email gets Google linked and signs in.
 *  3. Otherwise the client is asked to complete a short profile (username, country…).
 */
authRouter.post("/google", limiter, async (req, res) => {
    const { idToken } = z.object({ idToken: z.string().min(20).max(5000) }).parse(req.body);
    const g = await verifyGoogleIdToken(idToken);
    let user = await prisma.user.findUnique({ where: { googleUid: g.uid } });
    if (!user && g.emailVerified) {
        const byEmail = await prisma.user.findFirst({ where: { OR: [{ email: g.email }, { emailCanonical: canonicalEmail(g.email) }] } });
        if (byEmail) {
            if (byEmail.isBanned)
                throw suspendedError(byEmail);
            user = await prisma.user.update({
                where: { id: byEmail.id },
                data: { googleUid: g.uid, emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date() },
            });
        }
    }
    if (user) {
        if (user.isBanned)
            throw suspendedError(user);
        // Members without a photo get their Google photo instead of the letter avatar.
        if (!user.avatarUrl && g.picture)
            user = await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: g.picture } });
        res.json({ token: signToken(user), user: publicUser(user, user.id) });
        return;
    }
    if (!g.emailVerified && (await prisma.user.findFirst({ where: { OR: [{ email: g.email }, { emailCanonical: canonicalEmail(g.email) }] } }))) {
        throw conflict("This email is already registered. Sign in with your password, then link Google from Settings.");
    }
    res.json({
        needsProfile: true,
        signupToken: signupToken(g),
        profile: { email: g.email, displayName: g.name ?? "", username: await suggestUsername(g.email) },
    });
});
const googleCompleteSchema = registerSchema.omit({ email: true, password: true }).extend({ signupToken: z.string().min(10) });
authRouter.post("/google/complete", limiter, async (req, res) => {
    const { signupToken: st, ...input } = googleCompleteSchema.parse(req.body);
    const g = readSignupToken(st);
    if (await prisma.user.findUnique({ where: { googleUid: g.uid } }))
        throw conflict("This Google account is already registered. Sign in instead.");
    const canonical = canonicalEmail(g.email);
    const exists = await prisma.user.findFirst({ where: { OR: [{ email: g.email }, { emailCanonical: canonical }, { username: input.username }] } });
    if (exists)
        throw conflict(exists.email === g.email || exists.emailCanonical === canonical ? "An account already exists for this email address" : "Username is taken");
    const user = await prisma.user.create({
        data: {
            ...input,
            country: normalizeCountry(input.country) ?? undefined,
            email: g.email,
            emailCanonical: canonical,
            googleUid: g.uid,
            avatarUrl: g.picture,
            // Unusable random password until the member chooses one in Settings.
            passwordHash: await hashPassword(crypto.randomBytes(32).toString("hex")),
            passwordSet: false,
            emailVerifiedAt: g.emailVerified ? new Date() : null,
            notificationPrefs: { create: {} },
            ...(input.accountType === "INSTITUTION" ? { institutionProfile: { create: {} } } : {}),
        },
    });
    const verification = user.emailVerifiedAt ? undefined : await issueVerificationCode(user);
    res.status(201).json({ token: signToken(user), user: publicUser(user, user.id), verification });
});
/**
 * Google sign-in handed over from the website to the app. Used when the phone's native
 * Google sheet can't sign in (e.g. the store-signed build isn't recognised yet): the app
 * opens tilawaspace.com/app-google?c=<challenge>, the member signs in there, the page
 * leaves the Firebase ID token here under that challenge, and only the app — which holds
 * the secret verifier (sha256(verifier) = challenge) — can claim it. Nothing secret
 * travels in a link. Entries live 5 minutes and are claimed once.
 */
const handoffs = new Map();
const b64url = (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sweepHandoffs = () => { const now = Date.now(); for (const [k, v] of handoffs)
    if (v.exp < now)
        handoffs.delete(k); };
authRouter.post("/google/handoff", limiter, async (req, res) => {
    const { challenge, idToken } = z.object({ challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/), idToken: z.string().min(20).max(5000) }).parse(req.body);
    await verifyGoogleIdToken(idToken); // only real Google sign-ins are kept
    sweepHandoffs();
    if (handoffs.size > 5000)
        throw badRequest("Too many requests, please try again later.");
    handoffs.set(challenge, { idToken, exp: Date.now() + 5 * 60_000 });
    res.json({ ok: true });
});
const claimLimiter = rateLimit({ windowMs: 60_000, limit: config.isTest ? 10_000 : 120, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
authRouter.post("/google/handoff/claim", claimLimiter, async (req, res) => {
    const { verifier } = z.object({ verifier: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/) }).parse(req.body);
    const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
    const h = handoffs.get(challenge);
    if (!h || h.exp < Date.now()) {
        res.json({ idToken: null });
        return;
    }
    handoffs.delete(challenge);
    res.json({ idToken: h.idToken });
});
/** Link Google to the signed-in account (Settings › Security). */
authRouter.post("/google/link", limiter, requireAuth, async (req, res) => {
    const { idToken } = z.object({ idToken: z.string().min(20).max(5000) }).parse(req.body);
    const g = await verifyGoogleIdToken(idToken);
    const owner = await prisma.user.findUnique({ where: { googleUid: g.uid } });
    if (owner && owner.id !== me(req).id)
        throw conflict("This Google account is linked to another TilawaSpace account");
    await prisma.user.update({ where: { id: me(req).id }, data: { googleUid: g.uid, ...(!me(req).avatarUrl && g.picture ? { avatarUrl: g.picture } : {}) } });
    res.json({ googleLinked: true });
});
authRouter.post("/google/unlink", requireAuth, async (req, res) => {
    if (!me(req).passwordSet)
        throw badRequest("Set a password first so you can still sign in after unlinking Google");
    await prisma.user.update({ where: { id: me(req).id }, data: { googleUid: null } });
    res.json({ googleLinked: false });
});
// ─── Sign in with Apple (iPhone app) ────────────────────────────────
const APPLE_PURPOSE = "apple-signup";
const appleSchema = z.object({
    idToken: z.string().min(20).max(5000),
    /** One-time code from the same sign-in; traded for a refresh token so it can be revoked on account deletion. */
    authorizationCode: z.string().max(2000).optional(),
    /** Apple only shares the name on the very first sign-in. */
    displayName: z.string().max(80).optional(),
});
function appleSignupToken(a, email, name, rt) {
    return jwt.sign({ purpose: APPLE_PURPOSE, sub: a.sub, email, ev: a.emailVerified, name, cid: a.clientId, rt }, config.jwtSecret, { expiresIn: "30m" });
}
function readAppleSignupToken(token) {
    try {
        const p = jwt.verify(token, config.jwtSecret);
        if (p.purpose !== APPLE_PURPOSE)
            throw new Error();
        return p;
    }
    catch {
        throw badRequest("Your Apple sign-in expired. Please continue with Apple again.");
    }
}
/**
 * Exchange an Apple identity token for a TilawaSpace session (same steps as Google):
 *  1. A member already linked to this Apple ID signs in.
 *  2. A member with the same Apple-verified email (not a private relay address) gets Apple linked.
 *  3. Otherwise the app asks for a short profile (username, country…) → /auth/apple/complete.
 */
authRouter.post("/apple", limiter, async (req, res) => {
    const { idToken, authorizationCode, displayName } = appleSchema.parse(req.body);
    const a = await verifyAppleIdToken(idToken);
    const refreshToken = authorizationCode ? await exchangeAppleCode(authorizationCode, a.clientId) : null;
    let user = await prisma.user.findUnique({ where: { appleSub: a.sub } });
    if (!user && a.email && a.emailVerified && !a.isPrivateEmail) {
        const byEmail = await prisma.user.findFirst({ where: { OR: [{ email: a.email }, { emailCanonical: canonicalEmail(a.email) }] } });
        if (byEmail) {
            if (byEmail.isBanned)
                throw suspendedError(byEmail);
            user = await prisma.user.update({ where: { id: byEmail.id }, data: { appleSub: a.sub, emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date() } });
        }
    }
    if (user) {
        if (user.isBanned)
            throw suspendedError(user);
        if (refreshToken)
            user = await prisma.user.update({ where: { id: user.id }, data: { appleRefreshToken: refreshToken } });
        res.json({ token: signToken(user), user: publicUser(user, user.id) });
        return;
    }
    if (!a.email)
        throw badRequest("Apple did not share an email address. Open Settings › Apple ID › Sign in with Apple, remove TilawaSpace, then try again.");
    if (await prisma.user.findFirst({ where: { OR: [{ email: a.email }, { emailCanonical: canonicalEmail(a.email) }] } })) {
        throw conflict("This email is already registered. Sign in with your password, then link Apple from Settings.");
    }
    const name = displayName?.trim() || undefined;
    res.json({
        needsProfile: true,
        signupToken: appleSignupToken(a, a.email, name, refreshToken),
        profile: { email: a.isPrivateEmail ? "" : a.email, displayName: name ?? "", username: await suggestUsername(a.isPrivateEmail ? "member@x" : a.email) },
    });
});
authRouter.post("/apple/complete", limiter, async (req, res) => {
    const { signupToken: st, ...input } = googleCompleteSchema.parse(req.body);
    const a = readAppleSignupToken(st);
    if (await prisma.user.findUnique({ where: { appleSub: a.sub } }))
        throw conflict("This Apple ID is already registered. Sign in instead.");
    const canonical = canonicalEmail(a.email);
    const exists = await prisma.user.findFirst({ where: { OR: [{ email: a.email }, { emailCanonical: canonical }, { username: input.username }] } });
    if (exists)
        throw conflict(exists.email === a.email || exists.emailCanonical === canonical ? "An account already exists for this email address" : "Username is taken");
    const user = await prisma.user.create({
        data: {
            ...input,
            country: normalizeCountry(input.country) ?? undefined,
            email: a.email,
            emailCanonical: canonical,
            appleSub: a.sub,
            appleRefreshToken: a.rt ?? null,
            // Unusable random password until the member chooses one in Settings.
            passwordHash: await hashPassword(crypto.randomBytes(32).toString("hex")),
            passwordSet: false,
            emailVerifiedAt: a.ev ? new Date() : null,
            notificationPrefs: { create: {} },
            ...(input.accountType === "INSTITUTION" ? { institutionProfile: { create: {} } } : {}),
        },
    });
    const verification = user.emailVerifiedAt ? undefined : await issueVerificationCode(user);
    res.status(201).json({ token: signToken(user), user: publicUser(user, user.id), verification });
});
/** Link Apple to the signed-in account. */
authRouter.post("/apple/link", limiter, requireAuth, async (req, res) => {
    const { idToken, authorizationCode } = appleSchema.parse(req.body);
    const a = await verifyAppleIdToken(idToken);
    const owner = await prisma.user.findUnique({ where: { appleSub: a.sub } });
    if (owner && owner.id !== me(req).id)
        throw conflict("This Apple ID is linked to another TilawaSpace account");
    const rt = authorizationCode ? await exchangeAppleCode(authorizationCode, a.clientId) : null;
    await prisma.user.update({ where: { id: me(req).id }, data: { appleSub: a.sub, ...(rt ? { appleRefreshToken: rt } : {}) } });
    res.json({ appleLinked: true });
});
authRouter.post("/apple/unlink", requireAuth, async (req, res) => {
    if (!me(req).passwordSet && !me(req).googleUid)
        throw badRequest("Set a password first so you can still sign in after unlinking Apple");
    await prisma.user.update({ where: { id: me(req).id }, data: { appleSub: null, appleRefreshToken: null } });
    res.json({ appleLinked: false });
});
//# sourceMappingURL=auth.js.map