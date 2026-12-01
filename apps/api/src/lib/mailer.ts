import nodemailer from "nodemailer";
import { config } from "../config.js";

/**
 * Email delivery. Mailgun's HTTP API is used when MAILGUN_API_KEY and MAILGUN_DOMAIN are set;
 * SMTP is kept as a fallback; with neither, messages are only logged (development).
 */
const smtp =
  !config.mailgun.apiKey && config.smtp.host
    ? nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
      })
    : null;

const useMailgun = () => !!(config.mailgun.apiKey && config.mailgun.domain);

export const mailProvider = (): "mailgun" | "smtp" | "none" => (useMailgun() ? "mailgun" : smtp ? "smtp" : "none");
export const mailEnabled = () => mailProvider() !== "none";

/** Overridable in tests. */
export let mailgunFetch: typeof fetch = (...a) => fetch(...a);
export function setMailgunFetch(f: typeof fetch) {
  mailgunFetch = f;
}

async function sendWithMailgun(to: string, subject: string, text: string, html?: string, tags: string[] = []) {
  const host = config.mailgun.region === "eu" ? "https://api.eu.mailgun.net" : "https://api.mailgun.net";
  const form = new URLSearchParams();
  form.set("from", config.mailFrom);
  form.set("to", to);
  form.set("subject", subject);
  form.set("text", text);
  if (html) form.set("html", html);
  if (config.mailReplyTo) form.set("h:Reply-To", config.mailReplyTo);
  for (const t of tags.slice(0, 3)) form.append("o:tag", t);
  // Transactional mail: no click/open tracking rewriting the verification codes or links.
  form.set("o:tracking", "no");
  const res = await mailgunFetch(`${host}/v3/${encodeURIComponent(config.mailgun.domain!)}/messages`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`api:${config.mailgun.apiKey}`).toString("base64") },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`Mailgun ${res.status}: ${detail}`);
  }
  return true;
}

/** Send an email. Returns false when no provider is configured (the message is logged instead). */
export async function sendMail(to: string, subject: string, text: string, html?: string, tags?: string[]) {
  if (useMailgun()) return sendWithMailgun(to, subject, text, html, tags);
  if (smtp) {
    await smtp.sendMail({ from: config.mailFrom, replyTo: config.mailReplyTo, to, subject, text, html });
    return true;
  }
  if (!config.isTest) console.log(`[mail disabled] To: ${to} | ${subject}\n${text}`);
  return false;
}
