/**
 * Protected APK download: no public direct link. The download page waits 10 seconds, the visitor passes
 * Google reCAPTCHA, and the server hands out a signed link valid for 5 minutes.
 *
 * .env: RECAPTCHA_SITE_KEY (public, shown to the page) and RECAPTCHA_SECRET_KEY (private), from a reCAPTCHA v2 "Invisible" key.
 * Without the keys (development) the check is skipped but the 10-second wait and the signed link remain.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { builtApkInfo } from "./settings.js";
export const downloadsRouter = Router();
const TTL_MS = 5 * 60_000;
/** The page shows a 10-second countdown; a token can't be issued sooner than this after the page asked for it. */
const MIN_WAIT_MS = 9_000;
const apkPath = () => path.join(path.resolve(process.env.WEB_DIST ?? path.join(process.cwd(), "../web/dist")), "downloads", "tilawaspace.apk");
const sign = (payload) => crypto.createHmac("sha256", `${config.jwtSecret}:apk`).update(payload).digest("base64url");
export const recaptchaSiteKey = () => process.env.RECAPTCHA_SITE_KEY || null;
async function verifyCaptcha(token, ip) {
    const secret = process.env.RECAPTCHA_SECRET_KEY;
    if (!secret)
        return true; // not configured (development)
    if (!token)
        return false;
    try {
        const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
        const r = await fetch("https://www.google.com/recaptcha/api/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
        const data = (await r.json());
        return data.success === true;
    }
    catch {
        return false;
    }
}
/** Step 1: the page opens → a "ticket" that starts the countdown. */
downloadsRouter.post("/downloads/apk/start", (_req, res) => {
    const t = Date.now().toString();
    res.json({ ticket: `${t}.${sign(`start:${t}`)}`, waitSeconds: 10, siteKey: recaptchaSiteKey() });
});
/** Step 2: after the countdown + reCAPTCHA → a signed download link (5 minutes). */
downloadsRouter.post("/downloads/apk/token", async (req, res) => {
    const { ticket, captcha } = z.object({ ticket: z.string().max(200), captcha: z.string().max(4000).optional() }).parse(req.body);
    const [t, sig] = ticket.split(".");
    const started = Number(t);
    if (!started || sig !== sign(`start:${t}`))
        return res.status(400).json({ error: { code: "BAD_TICKET", message: "Reload the page and try again." } });
    if (Date.now() - started < MIN_WAIT_MS)
        return res.status(429).json({ error: { code: "TOO_SOON", message: "Please wait for the countdown." } });
    if (Date.now() - started > 60 * 60_000)
        return res.status(400).json({ error: { code: "EXPIRED", message: "Reload the page and try again." } });
    if (!(await verifyCaptcha(captcha, req.ip)))
        return res.status(403).json({ error: { code: "CAPTCHA", message: "reCAPTCHA check failed." } });
    if (!fs.existsSync(apkPath()))
        return res.status(404).json({ error: { code: "NOT_FOUND", message: "The app is not available right now." } });
    const exp = (Date.now() + TTL_MS).toString();
    res.json({ url: `/api/v1/downloads/apk/file?e=${exp}&s=${sign(`file:${exp}`)}`, expiresIn: TTL_MS / 1000 });
});
/** Step 3: the file itself, only with a valid, unexpired signature. */
downloadsRouter.get("/downloads/apk/file", (req, res) => {
    const e = String(req.query.e ?? "");
    const s = String(req.query.s ?? "");
    if (!e || s !== sign(`file:${e}`) || Number(e) < Date.now()) {
        return res.redirect(302, "/download-apk");
    }
    const file = apkPath();
    if (!fs.existsSync(file))
        return res.redirect(302, "/download-apk");
    const v = builtApkInfo()?.versionName;
    res.setHeader("Cache-Control", "no-store");
    res.download(file, `TilawaSpace${v ? `-${v}` : ""}.apk`, { headers: { "Content-Type": "application/vnd.android.package-archive" } });
});
//# sourceMappingURL=downloads.js.map