import fs from "node:fs";
import nodemailer, { type Transporter } from "nodemailer";
import { config } from "../config.js";

/**
 * Email delivery with automatic fallback:
 *   1. Mailgun HTTP API (MAILGUN_API_KEY + MAILGUN_DOMAIN).
 *   2. If Mailgun fails or its free-plan limit is reached → the host's own mail system:
 *      SMTP (SMTP_HOST, e.g. the hosting provider's mail server), else the server's
 *      sendmail binary (SENDMAIL_PATH, or /usr/sbin/sendmail when present).
 * After a limit/quota error Mailgun is paused for an hour, so messages go straight to the fallback.
 * With no provider at all, messages are only logged (development).
 */

type Provider = "mailgun" | "smtp" | "sendmail";

const smtp: Transporter | null = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

const sendmailPath = process.env.SENDMAIL_PATH ?? (fs.existsSync("/usr/sbin/sendmail") ? "/usr/sbin/sendmail" : null);
const sendmail: Transporter | null =
  sendmailPath && process.env.MAIL_SENDMAIL !== "false" && !config.isTest
    ? nodemailer.createTransport({ sendmail: true, newline: "unix", path: sendmailPath })
    : null;

const mailgunReady = () => !!(config.mailgun.apiKey && config.mailgun.domain);
let mailgunPausedUntil = 0;

/** Providers that will be tried, in order. */
export function mailProviders(): Provider[] {
  const list: Provider[] = [];
  if (mailgunReady()) list.push("mailgun");
  if (smtp || smtpOverride) list.push("smtp");
  if (sendmail) list.push("sendmail");
  return list;
}
export const mailProvider = (): Provider | "none" => mailProviders()[0] ?? "none";
export const mailEnabled = () => mailProviders().length > 0;

// ── Test hooks ──
export let mailgunFetch: typeof fetch = (...a) => fetch(...a);
export function setMailgunFetch(f: typeof fetch) {
  mailgunFetch = f;
  mailgunPausedUntil = 0;
}
let smtpOverride: ((m: Message) => Promise<void>) | null = null;
export function setSmtpOverride(f: ((m: Message) => Promise<void>) | null) {
  smtpOverride = f;
}

interface Message { to: string; subject: string; text: string; html?: string; tags?: string[] }

class MailgunError extends Error {
  constructor(public status: number, detail: string) { super(`Mailgun ${status}: ${detail}`); }
  /** Limit reached / quota / suspended account — worth pausing Mailgun for a while. */
  get isLimit() { return this.status === 429 || this.status === 402 || this.status === 403; }
}

async function viaMailgun(m: Message) {
  const host = config.mailgun.region === "eu" ? "https://api.eu.mailgun.net" : "https://api.mailgun.net";
  const form = new URLSearchParams();
  form.set("from", config.mailFrom);
  form.set("to", m.to);
  form.set("subject", m.subject);
  form.set("text", m.text);
  if (m.html) form.set("html", m.html);
  if (config.mailReplyTo) form.set("h:Reply-To", config.mailReplyTo);
  for (const t of (m.tags ?? []).slice(0, 3)) form.append("o:tag", t);
  // Transactional mail: no click/open tracking rewriting codes or links.
  form.set("o:tracking", "no");
  const res = await mailgunFetch(`${host}/v3/${encodeURIComponent(config.mailgun.domain!)}/messages`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`api:${config.mailgun.apiKey}`).toString("base64") },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new MailgunError(res.status, (await res.text().catch(() => "")).slice(0, 300));
}

const viaTransport = (t: Transporter, m: Message) =>
  t.sendMail({ from: config.mailFrom, replyTo: config.mailReplyTo, to: m.to, subject: m.subject, text: m.text, html: m.html });

/**
 * Send an email, trying each provider in turn. Returns the provider that delivered it,
 * or false when no provider is configured. Throws only if every provider failed.
 */
export async function sendMail(to: string, subject: string, text: string, html?: string, tags?: string[]): Promise<Provider | false> {
  const m: Message = { to, subject, text, html, tags };
  const providers = mailProviders();
  if (!providers.length) {
    if (!config.isTest) console.log(`[mail disabled] To: ${to} | ${subject}\n${text}`);
    return false;
  }
  const errors: string[] = [];
  for (const p of providers) {
    try {
      if (p === "mailgun") {
        if (Date.now() < mailgunPausedUntil) { errors.push("mailgun paused (limit)"); continue; }
        await viaMailgun(m);
      } else if (p === "smtp") {
        if (smtpOverride) await smtpOverride(m);
        else await viaTransport(smtp!, m);
      } else {
        await viaTransport(sendmail!, m);
      }
      if (errors.length && !config.isTest) console.warn(`[mail] delivered via ${p} after: ${errors.join(" | ")}`);
      return p;
    } catch (e) {
      if (e instanceof MailgunError && e.isLimit) mailgunPausedUntil = Date.now() + 60 * 60_000;
      errors.push(`${p}: ${(e as Error).message}`);
    }
  }
  throw new Error(`Email could not be sent (${errors.join(" | ")})`);
}
