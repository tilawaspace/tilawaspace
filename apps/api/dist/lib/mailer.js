import fs from "node:fs";
import nodemailer from "nodemailer";
import { config } from "../config.js";
const smtp = config.smtp.host
    ? nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
    : null;
const sendmailPath = process.env.SENDMAIL_PATH ?? (fs.existsSync("/usr/sbin/sendmail") ? "/usr/sbin/sendmail" : null);
const sendmail = sendmailPath && process.env.MAIL_SENDMAIL !== "false" && !config.isTest
    ? nodemailer.createTransport({ sendmail: true, newline: "unix", path: sendmailPath })
    : null;
const mailgunReady = () => !!(config.mailgun.apiKey && config.mailgun.domain);
let mailgunPausedUntil = 0;
/** Providers that will be tried, in order. */
export function mailProviders() {
    const list = [];
    if (mailgunReady())
        list.push("mailgun");
    if (smtp || smtpOverride)
        list.push("smtp");
    if (sendmail)
        list.push("sendmail");
    return list;
}
export const mailProvider = () => mailProviders()[0] ?? "none";
export const mailEnabled = () => mailProviders().length > 0;
// ── Test hooks ──
export let mailgunFetch = (...a) => fetch(...a);
export function setMailgunFetch(f) {
    mailgunFetch = f;
    mailgunPausedUntil = 0;
}
let smtpOverride = null;
export function setSmtpOverride(f) {
    smtpOverride = f;
}
class MailgunError extends Error {
    status;
    constructor(status, detail) {
        super(`Mailgun ${status}: ${detail}`);
        this.status = status;
    }
    /** Limit reached / quota / suspended account — worth pausing Mailgun for a while. */
    get isLimit() { return this.status === 429 || this.status === 402 || this.status === 403; }
}
async function viaMailgun(m) {
    const host = config.mailgun.region === "eu" ? "https://api.eu.mailgun.net" : "https://api.mailgun.net";
    const form = new URLSearchParams();
    form.set("from", config.mailFrom);
    form.set("to", m.to);
    form.set("subject", m.subject);
    form.set("text", m.text);
    if (m.html)
        form.set("html", m.html);
    if (config.mailReplyTo)
        form.set("h:Reply-To", config.mailReplyTo);
    for (const t of (m.tags ?? []).slice(0, 3))
        form.append("o:tag", t);
    // Transactional mail: no click/open tracking rewriting codes or links.
    form.set("o:tracking", "no");
    const res = await mailgunFetch(`${host}/v3/${encodeURIComponent(config.mailgun.domain)}/messages`, {
        method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(`api:${config.mailgun.apiKey}`).toString("base64") },
        body: form,
        signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok)
        throw new MailgunError(res.status, (await res.text().catch(() => "")).slice(0, 300));
}
const viaTransport = (t, m) => t.sendMail({ from: config.mailFrom, replyTo: config.mailReplyTo, to: m.to, subject: m.subject, text: m.text, html: m.html });
/**
 * Send an email, trying each provider in turn. Returns the provider that delivered it,
 * or false when no provider is configured. Throws only if every provider failed.
 */
export async function sendMail(to, subject, text, html, tags) {
    const m = { to, subject, text, html, tags };
    const providers = mailProviders();
    if (!providers.length) {
        if (!config.isTest)
            console.log(`[mail disabled] To: ${to} | ${subject}\n${text}`);
        return false;
    }
    const errors = [];
    for (const p of providers) {
        try {
            if (p === "mailgun") {
                if (Date.now() < mailgunPausedUntil) {
                    errors.push("mailgun paused (limit)");
                    continue;
                }
                await viaMailgun(m);
            }
            else if (p === "smtp") {
                if (smtpOverride)
                    await smtpOverride(m);
                else
                    await viaTransport(smtp, m);
            }
            else {
                await viaTransport(sendmail, m);
            }
            if (errors.length && !config.isTest)
                console.warn(`[mail] delivered via ${p} after: ${errors.join(" | ")}`);
            return p;
        }
        catch (e) {
            if (e instanceof MailgunError && e.isLimit)
                mailgunPausedUntil = Date.now() + 60 * 60_000;
            errors.push(`${p}: ${e.message}`);
        }
    }
    throw new Error(`Email could not be sent (${errors.join(" | ")})`);
}
//# sourceMappingURL=mailer.js.map