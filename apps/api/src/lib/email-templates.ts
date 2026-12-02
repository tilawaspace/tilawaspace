import { config } from "../config.js";

/**
 * One consistent, bilingual email layout (Arabic RTL / English LTR) that renders well in Gmail,
 * Outlook and Apple Mail: table layout, inline styles, a hidden preheader and a plain-text twin.
 */
type Lang = "ar" | "en";

export interface EmailContent {
  lang: Lang;
  subject: string;
  /** Short preview shown by mail apps next to the subject. */
  preheader: string;
  greeting?: string;
  heading: string;
  paragraphs: string[];
  /** A large one-time code. */
  code?: string;
  /** A call-to-action button. */
  button?: { label: string; url: string };
  /** Small print under the content (e.g. "ignore this email if…"). */
  note?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const BRAND = { green: "#0f5f4a", gold: "#c9a24a", bg: "#f6f4ee", text: "#1d2723", muted: "#66736d", border: "#e4e0d5" };

export function renderEmail(c: EmailContent): { subject: string; html: string; text: string } {
  const rtl = c.lang === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "'Segoe UI', Tahoma, Arial, sans-serif" : "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  const site = config.appUrl.replace(/\/$/, "");
  const name = rtl ? "مجتمع تلاوة" : "TilawaSpace";
  const footer = rtl
    ? "مجتمع تلاوة — مجتمع يخدم أهل القرآن. هذه رسالة تلقائية، يُرجى عدم الرد عليها."
    : "TilawaSpace — a community serving the people of the Quran. This is an automated message; please do not reply.";
  const html = `<!doctype html>
<html lang="${c.lang}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(c.subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.bg};">
<span style="display:none!important;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;mso-hide:all;">${esc(c.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:16px;overflow:hidden;font-family:${font};direction:${dir};text-align:${align};">
    <tr><td style="background:${BRAND.green};padding:20px 24px;text-align:center;">
      <img src="${site}/icons/icon-192.png" width="48" height="48" alt="" style="display:inline-block;border-radius:12px;vertical-align:middle;">
      <span style="display:inline-block;vertical-align:middle;margin:0 10px;color:#ffffff;font-size:20px;font-weight:700;">${name}</span>
    </td></tr>
    <tr><td style="padding:28px 28px 8px;color:${BRAND.text};font-size:16px;line-height:1.7;">
      ${c.greeting ? `<p style="margin:0 0 12px;">${esc(c.greeting)}</p>` : ""}
      <h1 style="margin:0 0 12px;font-size:20px;color:${BRAND.green};">${esc(c.heading)}</h1>
      ${c.paragraphs.map((p) => `<p style="margin:0 0 12px;">${esc(p)}</p>`).join("")}
      ${c.code ? `<div style="margin:18px 0;padding:16px;text-align:center;background:#f3faf7;border:1px dashed ${BRAND.green};border-radius:12px;"><span dir="ltr" style="font-size:34px;letter-spacing:10px;font-weight:700;color:${BRAND.green};font-family:Consolas,'Courier New',monospace;">${esc(c.code)}</span></div>` : ""}
      ${c.button ? `<p style="margin:20px 0;text-align:center;"><a href="${esc(c.button.url)}" style="display:inline-block;background:${BRAND.green};color:#ffffff;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:999px;">${esc(c.button.label)}</a></p>` : ""}
      ${c.note ? `<p style="margin:16px 0 0;color:${BRAND.muted};font-size:13px;">${esc(c.note)}</p>` : ""}
    </td></tr>
    <tr><td style="padding:18px 28px 24px;">
      <hr style="border:none;border-top:1px solid ${BRAND.border};margin:0 0 14px;">
      <p style="margin:0;color:${BRAND.muted};font-size:12px;line-height:1.6;">${esc(footer)}<br><a href="${site}" style="color:${BRAND.green};text-decoration:none;font-weight:600;">${site.replace(/^https?:\/\//, "")}</a></p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
  const text = [
    name,
    "",
    c.greeting ?? "",
    c.heading,
    "",
    ...c.paragraphs,
    c.code ? `\n${c.code}\n` : "",
    c.button ? `${c.button.label}: ${c.button.url}` : "",
    c.note ? `\n${c.note}` : "",
    "",
    "—",
    footer,
    site,
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
  return { subject: c.subject, html, text };
}
