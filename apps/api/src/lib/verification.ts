import crypto from "node:crypto";
import type { User } from "@prisma/client";
import { prisma } from "./prisma.js";
import { config } from "../config.js";
import { sendMail } from "./mailer.js";
import { badRequest, HttpError } from "./errors.js";

export type CodePurpose = "VERIFY_EMAIL" | "RESET_PASSWORD";

const CODE_TTL_MIN = 30;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_S = 60;

const hash = (purpose: CodePurpose, code: string) =>
  crypto.createHmac("sha256", config.jwtSecret).update(`${purpose}:${code}`).digest("hex");

const COPY = {
  VERIFY_EMAIL: {
    ar: { subject: "رمز تأكيد البريد في مجتمع تلاوة", line: "رمز تأكيد بريدك الإلكتروني هو:", ignore: "إذا لم تنشئ حسابًا في مجتمع تلاوة فتجاهل هذه الرسالة." },
    en: { subject: "Your TilawaSpace verification code", line: "Your email verification code is:", ignore: "If you did not create a TilawaSpace account, you can ignore this email." },
  },
  RESET_PASSWORD: {
    ar: { subject: "رمز إعادة تعيين كلمة المرور في مجتمع تلاوة", line: "رمز إعادة تعيين كلمة المرور هو:", ignore: "إذا لم تطلب إعادة تعيين كلمة المرور فتجاهل هذه الرسالة، وحسابك في أمان." },
    en: { subject: "Your TilawaSpace password reset code", line: "Your password reset code is:", ignore: "If you did not request a password reset, ignore this email — your account is safe." },
  },
} as const;

/** Create a fresh 6-digit code, email it, and (in dev mode only) return it. */
export async function issueCode(user: User, purpose: CodePurpose, opts: { enforceCooldown?: boolean } = {}) {
  if (opts.enforceCooldown) {
    const last = await prisma.emailVerification.findFirst({ where: { userId: user.id, purpose }, orderBy: { createdAt: "desc" } });
    const wait = last ? RESEND_COOLDOWN_S - Math.floor((Date.now() - last.createdAt.getTime()) / 1000) : 0;
    if (wait > 0) throw new HttpError(429, `Please wait ${wait} seconds before requesting a new code`, "COOLDOWN", { wait });
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.$transaction([
    prisma.emailVerification.deleteMany({ where: { userId: user.id, purpose } }),
    prisma.emailVerification.create({
      data: { userId: user.id, purpose, codeHash: hash(purpose, code), expiresAt: new Date(Date.now() + CODE_TTL_MIN * 60_000) },
    }),
  ]);
  const ar = user.locale === "ar";
  const c = COPY[purpose][ar ? "ar" : "en"];
  const greet = ar ? `السلام عليكم ${user.displayName}،` : `Assalamu alaikum ${user.displayName},`;
  const valid = ar ? `صالح لمدة ${CODE_TTL_MIN} دقيقة.` : `Valid for ${CODE_TTL_MIN} minutes.`;
  const text = `${greet}\n\n${c.line} ${code}\n${valid}\n\n${c.ignore}\n\n${config.appUrl}`;
  const html = `<div style="font-family:sans-serif;direction:${ar ? "rtl" : "ltr"};max-width:480px;margin:auto">
<h2 style="color:#0f5f4a">${ar ? "مجتمع تلاوة" : "TilawaSpace"}</h2><p>${greet}</p><p>${c.line}</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#0f5f4a">${code}</p>
<p style="color:#666">${valid}</p><p style="color:#666;font-size:13px">${c.ignore}</p></div>`;
  let sent = false;
  try {
    sent = await sendMail(user.email, `${c.subject}: ${code}`, text, html, [purpose.toLowerCase()]);
  } catch (e) {
    console.error("Failed to send email", e);
  }
  return { sent, devCode: config.emailDevShowCode ? code : undefined };
}

/** Check a code; on success it is consumed. Throws a 400 with a clear message otherwise. */
export async function consumeCode(user: User, purpose: CodePurpose, code: string) {
  const rec = await prisma.emailVerification.findFirst({ where: { userId: user.id, purpose }, orderBy: { createdAt: "desc" } });
  if (!rec || rec.expiresAt < new Date()) throw badRequest("The code has expired. Request a new one.");
  if (rec.attempts >= MAX_ATTEMPTS) throw badRequest("Too many attempts. Request a new code.");
  if (hash(purpose, code) !== rec.codeHash) {
    await prisma.emailVerification.update({ where: { id: rec.id }, data: { attempts: { increment: 1 } } });
    throw badRequest("Incorrect code");
  }
  await prisma.emailVerification.deleteMany({ where: { userId: user.id, purpose } });
}

// Backwards-compatible helpers for email verification.
export const issueVerificationCode = (user: User, opts: { enforceCooldown?: boolean } = {}) => issueCode(user, "VERIFY_EMAIL", opts);
export async function verifyCode(user: User, code: string) {
  await consumeCode(user, "VERIFY_EMAIL", code);
  await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
}
