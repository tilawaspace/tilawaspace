import nodemailer from "nodemailer";
import { config } from "../config.js";

const transport = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

export const mailEnabled = () => !!transport;

/** Send an email. Without SMTP configured the message is logged instead (development). */
export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (!transport) {
    if (!config.isTest) console.log(`[mail disabled] To: ${to} | ${subject}\n${text}`);
    return false;
  }
  await transport.sendMail({ from: config.smtp.from, to, subject, text, html });
  return true;
}
