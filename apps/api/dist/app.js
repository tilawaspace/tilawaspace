import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import { realtimeHandler } from "./lib/realtime.js";
import { optionalAuth } from "./middleware/auth.js";
import { sitemapHandler, sitemapPartHandler } from "./modules/sitemap.js";
import { pageMeta, renderMeta } from "./modules/seo.js";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { errorHandler, notFoundHandler } from "./lib/errors.js";
import { localizeErrors } from "./lib/error-i18n.js";
import { prisma } from "./lib/prisma.js";
import { authRouter } from "./modules/auth.js";
import { tvAuthRouter } from "./modules/tv-auth.js";
import { usersRouter } from "./modules/users.js";
import { postsRouter } from "./modules/posts.js";
import { directoryRouter } from "./modules/directory.js";
import { notificationsRouter } from "./modules/notifications.js";
import { adminRouter, moderationRouter } from "./modules/moderation.js";
import { certificatesPublicRouter, learningRouter, workspaceRouter } from "./modules/workspace.js";
import { utilitiesRouter } from "./modules/utilities.js";
import { quranAudioRouter } from "./modules/quran-audio.js";
import { prayerCitiesRouter } from "./modules/prayer-cities.js";
import { uploadsRouter } from "./modules/uploads.js";
import { adhansRouter } from "./modules/adhans.js";
import { searchRouter } from "./modules/search.js";
import { geoRouter } from "./modules/geo.js";
import { contactRouter } from "./modules/contact.js";
import { analyticsRouter } from "./modules/analytics.js";
import { appRedirect, settingsRouter } from "./modules/settings.js";
import { downloadsRouter } from "./modules/downloads.js";
import { competitionsRouter } from "./modules/competitions.js";
import { ogRouter, postMeta, withMeta } from "./modules/og.js";
import { messagesRouter } from "./modules/messages.js";
import { reviewRouter } from "./modules/review.js";
import { kidsRouter } from "./modules/kids.js";
import { pushRouter } from "./modules/push.js";
import { systemRouter } from "./modules/system.js";
import { requireVerifiedForWrites } from "./middleware/auth.js";
const FIREBASE_AUTH_DOMAIN = process.env.FIREBASE_AUTH_DOMAIN ?? `${config.firebase.projectId}.firebaseapp.com`;
export function createApp() {
    const app = express();
    app.set("trust proxy", 1);
    app.use(helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                "default-src": ["'self'"],
                // Firebase: Analytics (gtag) and the Google sign-in helper.
                "script-src": ["'self'", "https://www.googletagmanager.com", "https://apis.google.com", "https://www.google.com/recaptcha/", "https://www.gstatic.com/recaptcha/"],
                "style-src": ["'self'", "'unsafe-inline'"],
                // blob: is needed to preview a recording or selected file before it is uploaded;
                // https: lets admins preview push images hosted elsewhere.
                "img-src": ["'self'", "data:", "blob:", "https:"],
                // Quran recitation audio (verse by verse) is streamed from these recitation CDNs.
                "media-src": ["'self'", "blob:", "https://everyayah.com", "https://cdn.islamic.network"],
                "font-src": ["'self'", "data:"],
                "connect-src": [
                    "'self'",
                    "https://*.googleapis.com",
                    "https://*.google-analytics.com",
                    "https://*.analytics.google.com",
                    "https://*.googletagmanager.com",
                    "https://www.google.com/recaptcha/",
                ],
                // Google sign-in runs in a popup/iframe on the Firebase auth domain.
                "frame-src": [`https://${FIREBASE_AUTH_DOMAIN}`, "https://accounts.google.com", "https://www.google.com/recaptcha/", "https://recaptcha.google.com/recaptcha/"],
                "worker-src": ["'self'"],
                "manifest-src": ["'self'"],
                "object-src": ["'none'"],
                // No other site may frame this one (clickjacking). The one exception is the Samsung TV app: its package
                // (local files on the TV, file:) shows the site full screen so it can close the app on Return.
                "frame-ancestors": ["'self'", "file:"],
                "base-uri": ["'self'"],
                "form-action": ["'self'"],
            },
        },
        // The Google sign-in popup must be able to report back to this window.
        crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
        // frame-ancestors above decides who may frame the site (X-Frame-Options can't express the TV exception).
        xFrameOptions: false,
        referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    }));
    // Microphone is allowed for this site only (recitation recording); camera/geolocation stay restricted.
    app.use((_req, res, next) => {
        res.setHeader("Permissions-Policy", "microphone=(self), camera=(), geolocation=(self), payment=()");
        next();
    });
    app.use(compression());
    app.use(localizeErrors);
    // Response time on every answer (Server-Timing) and a log line for slow requests.
    app.use((req, res, next) => {
        const start = process.hrtime.bigint();
        const writeHead = res.writeHead;
        res.writeHead = function (...args) {
            const ms = Number(process.hrtime.bigint() - start) / 1e6;
            if (!res.headersSent)
                res.setHeader("Server-Timing", `app;dur=${ms.toFixed(1)}`);
            if (ms > 1500 && !req.path.endsWith("/realtime"))
                console.warn(`slow request ${ms.toFixed(0)}ms ${req.method} ${req.originalUrl.split("?")[0]}`);
            return writeHead.apply(this, args);
        };
        next();
    });
    app.use(cors({ origin: config.corsOrigin, credentials: true }));
    app.use(express.json({ limit: "1mb" }));
    if (!config.isTest)
        app.use(morgan(config.isProd ? "combined" : "dev"));
    // Uploaded media: never executable, never sniffed, temp folder not exposed.
    app.use("/uploads/.tmp", (_req, res) => res.status(404).end());
    app.use("/uploads", express.static(config.uploadDir, {
        maxAge: "30d",
        immutable: true,
        dotfiles: "deny",
        index: false,
        fallthrough: false,
        setHeaders: (res, filePath) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Content-Security-Policy", "default-src 'none'; media-src 'self'; img-src 'self'; sandbox");
            // "Download" in a post's menu: ?download=1 saves the file instead of opening it.
            if (res.req.query.download === "1") {
                res.setHeader("Content-Disposition", `attachment; filename="tilawaspace-${path.basename(filePath)}"`);
            }
        },
    }));
    const api = express.Router();
    // EventSource (web) can't send headers: the token may come as ?token= instead.
    api.get("/realtime", (req, _res, next) => {
        const tk = typeof req.query.token === "string" ? req.query.token : null;
        if (tk && !req.headers.authorization)
            req.headers.authorization = `Bearer ${tk}`;
        next();
    }, optionalAuth, realtimeHandler);
    // "recaptcha": whether both reCAPTCHA keys were loaded from .env (true/false only, never the keys).
    api.get("/health", async (req, res) => {
        // ?db=1 also times a database round trip (diagnosing slow answers); uptime shows unexpected restarts.
        let dbMs;
        if (req.query.db === "1") {
            const t = Date.now();
            await prisma.$queryRaw `SELECT 1`;
            dbMs = Date.now() - t;
        }
        res.json({ status: "ok", name: "TilawaSpace API", version: "0.1.0", uptimeSec: Math.round(process.uptime()), ...(dbMs !== undefined ? { dbMs } : {}), recaptcha: Boolean(process.env.RECAPTCHA_SITE_KEY && process.env.RECAPTCHA_SECRET_KEY) });
    });
    // Per-ayah audio cut from surah recordings (Islam Sobhi): public, cached, read-only.
    api.use("/", quranAudioRouter);
    api.use("/", prayerCitiesRouter);
    api.use(requireVerifiedForWrites);
    api.use("/", tvAuthRouter);
    api.use("/auth", authRouter);
    api.use("/geo", geoRouter);
    api.use("/analytics", analyticsRouter);
    api.use("/", settingsRouter);
    api.use("/", downloadsRouter);
    api.use("/competitions", competitionsRouter);
    api.use("/", ogRouter);
    api.use("/", contactRouter);
    api.use("/users", usersRouter);
    api.use("/posts", postsRouter);
    api.use("/notifications", notificationsRouter);
    api.use("/conversations", messagesRouter);
    api.use("/review", reviewRouter);
    api.use("/kids", kidsRouter);
    api.use("/", pushRouter);
    api.use("/", systemRouter);
    api.use("/workspace", workspaceRouter);
    api.use("/learning", learningRouter);
    api.use("/certificates", certificatesPublicRouter);
    api.use("/uploads", uploadsRouter);
    api.use("/me/adhans", adhansRouter);
    api.use("/search", searchRouter);
    api.use("/admin", adminRouter);
    api.use("/", moderationRouter);
    api.use("/", directoryRouter);
    api.use("/", utilitiesRouter);
    api.use(notFoundHandler);
    app.use("/api/v1", api);
    app.get("/app", appRedirect);
    app.get("/sitemap.xml", sitemapHandler);
    app.get(/^\/sitemaps\/(pages|quran|prayer|profiles|posts)\.xml$/, sitemapPartHandler);
    // Android App Links: tilawaspace.com links open in the app. ANDROID_CERT_SHA256 holds the
    // SHA-256 fingerprint(s) of the app's signing certificate (comma-separated).
    app.get("/.well-known/assetlinks.json", (_req, res) => {
        const prints = (process.env.ANDROID_CERT_SHA256 ?? "").split(",").map((x) => x.trim().toUpperCase()).filter(Boolean);
        res.setHeader("Cache-Control", "public, max-age=3600");
        res.json(prints.length ? [{
                relation: ["delegate_permission/common.handle_all_urls"],
                target: { namespace: "android_app", package_name: "com.tilawaspace.app", sha256_cert_fingerprints: prints },
            }] : []);
    });
    // Serve the built website from the same origin when available (single-server deployment).
    const webDist = path.resolve(process.env.WEB_DIST ?? path.join(process.cwd(), "../web/dist"));
    if (config.isProd && fs.existsSync(path.join(webDist, "index.html"))) {
        // Hashed build assets can be cached forever; index.html must always be revalidated.
        app.use("/assets", express.static(path.join(webDist, "assets"), { maxAge: "1y", immutable: true, index: false }));
        // The service worker must always be revalidated so updates reach every browser.
        app.get("/sw.js", (_req, res) => {
            res.setHeader("Cache-Control", "no-cache");
            res.sendFile(path.join(webDist, "sw.js"));
        });
        // The APK has no public direct link: it is downloaded through /download-apk (countdown + reCAPTCHA).
        app.use("/downloads", (req, res, next) => (/\.apk$/i.test(req.path) ? res.redirect(302, "/download-apk") : next()));
        app.use(express.static(webDist, { maxAge: "1h", index: false }));
        // Every public page is served with its own title, description, canonical link, preview tags and
        // structured data (posts, surahs, profiles, opportunities, fixed pages); private pages get noindex.
        let indexHtml = null;
        app.get(/^\/(?!api\/|uploads\/|assets\/).*/, async (req, res, next) => {
            try {
                const post = /^\/p\/([A-Za-z0-9_-]+)\/?$/.exec(req.path);
                const meta = post ? await postMeta(post[1]) : await pageMeta(req.path).then((m) => (m ? renderMeta(m) : null));
                if (!meta)
                    return next();
                indexHtml ??= fs.readFileSync(path.join(webDist, "index.html"), "utf8");
                res.setHeader("Cache-Control", "no-cache");
                res.type("html").send(withMeta(indexHtml, meta));
            }
            catch {
                next();
            }
        });
        app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => {
            res.setHeader("Cache-Control", "no-cache");
            res.sendFile(path.join(webDist, "index.html"));
        });
    }
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map