import crypto from "node:crypto";
import type { User } from "@prisma/client";
import { prisma } from "./prisma.js";
import { config } from "../config.js";
import { sendMail } from "./mailer.js";
import { badRequest, HttpError } from "./errors.js";

const CODE_TTL_MIN = 30;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_S = 60;

const hash = (code: string) => crypto.createHmac("sha256", config.jwtSecret).update(code).digest("hex");

/** Create a fresh 6-digit code for the user, email it, and (in dev mode only) return it. */
export async function issueVerificationCode(user: User, opts: { enforceCooldown?: boolean } = {}) {
  if (opts.enforceCooldown) {
    const last = await prisma.emailVerification.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    const wait = last ? RESEND_COOLDOWN_S - Math.floor((Date.now() - last.createdAt.getTime()) / 1000) : 0;
    if (wait > 0) throw new HttpError(429, `Please wait ${wait} seconds before requesting a new code`, "COOLDOWN");
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.$transaction([
    prisma.emailVerification.deleteMany({ where: { userId: user.id } }),
    prisma.emailVerification.create({
      data: { userId: user.id, codeHash: hash(code), expiresAt: new Date(Date.now() + CODE_TTL_MIN * 60_000) },
    }),
  ]);
  const ar = user.locale === "ar";
  const subject = ar ? `رمز التحقق في مجتمع تلاوة: ${code}` : `Your TilawaSpace verification code: ${code}`;
  const text = ar
    ? `السلام عليكم ${user.displayName}،\n\nرمز تأكيد بريدك الإلكتروني هو: ${code}\nصالح لمدة ${CODE_TTL_MIN} دقيقة.\n\nإذا لم تنشئ حسابًا في مجتمع تلاوة فتجاهل هذه الرسالة.\n\n${config.appUrl}`
    : `Assalamu alaikum ${user.displayName},\n\nYour email verification code is: ${code}\nIt is valid for ${CODE_TTL_MIN} minutes.\n\nIf you did not create a TilawaSpace account, you can ignore this email.\n\n${config.appUrl}`;
  const html = `<div style="font-family:sans-serif;direction:${ar ? "rtl" : "ltr"};max-width:480px;margin:auto">
<h2 style="color:#0f5f4a">${ar ? "مجتمع تلاوة" : "TilawaSpace"}</h2>
<p>${text.split("\n")[0]}</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#0f5f4a">${code}</p>
<p style="color:#666">${ar ? `صالح لمدة ${CODE_TTL_MIN} دقيقة.` : `Valid for ${CODE_TTL_MIN} minutes.`}</p></div>`;
  let sent = false;
  try {
    sent = await sendMail(user.email, subject, text, html);
  } catch (e) {
    console.error("Failed to send verification email", e);
  }
  return { sent, devCode: config.emailDevShowCode ? code : undefined };
}

export async function verifyCode(user: User, code: string) {
  const rec = await prisma.emailVerification.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  if (!rec || rec.expiresAt < new Date()) throw badRequest("The code has expired. Request a new one.");
  if (rec.attempts >= MAX_ATTEMPTS) throw badRequest("Too many attempts. Request a new code.");
  if (hash(code) !== rec.codeHash) {
    await prisma.emailVerification.update({ where: { id: rec.id }, data: { attempts: { increment: 1 } } });
    throw badRequest("Incorrect code");
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerification.deleteMany({ where: { userId: user.id } }),
  ]);
}
