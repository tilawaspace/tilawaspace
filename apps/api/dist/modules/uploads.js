import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import { mkdirSync } from "node:fs";
import crypto from "node:crypto";
import rateLimit from "express-rate-limit";
import { fileTypeFromFile } from "file-type";
import { config } from "../config.js";
import { badRequest, HttpError } from "../lib/errors.js";
import { me, requireAuth } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";
/**
 * Media uploads, hardened:
 *  - only signed-in, email-verified, non-suspended users (verification gate runs globally)
 *  - per-user rate limit
 *  - the REAL file type is detected from the file's bytes (magic numbers); the client's
 *    declared type and filename are never trusted, and SVG/HTML/scripts can never be stored
 *  - per-kind size limits; random server-side file names; every file is recorded with its
 *    owner so posts and profiles can only reference their own uploads
 * Files are stored under UPLOAD_DIR and served at /uploads with a locked-down CSP.
 * For scale, move storage to object storage (S3/GCS/R2) behind a CDN.
 */
export const uploadsRouter = Router();
/** Detected MIME → [kind, extension]. Containers that may hold audio or video are resolved below. */
const DETECTED = {
    "image/jpeg": { kinds: ["IMAGE"], ext: ".jpg" },
    "image/png": { kinds: ["IMAGE"], ext: ".png" },
    "image/webp": { kinds: ["IMAGE"], ext: ".webp" },
    "image/gif": { kinds: ["IMAGE"], ext: ".gif" },
    "audio/mpeg": { kinds: ["AUDIO"], ext: ".mp3" },
    "audio/wav": { kinds: ["AUDIO"], ext: ".wav" },
    "audio/vnd.wave": { kinds: ["AUDIO"], ext: ".wav" },
    "audio/x-wav": { kinds: ["AUDIO"], ext: ".wav" },
    "audio/ogg": { kinds: ["AUDIO"], ext: ".ogg" },
    "audio/opus": { kinds: ["AUDIO"], ext: ".ogg" },
    "audio/aac": { kinds: ["AUDIO"], ext: ".aac" },
    "audio/x-m4a": { kinds: ["AUDIO"], ext: ".m4a" },
    "audio/mp4": { kinds: ["AUDIO"], ext: ".m4a" },
    "audio/webm": { kinds: ["AUDIO"], ext: ".webm" },
    "video/webm": { kinds: ["VIDEO", "AUDIO"], ext: ".webm" },
    "video/mp4": { kinds: ["VIDEO", "AUDIO"], ext: ".mp4" },
    "video/quicktime": { kinds: ["VIDEO"], ext: ".mov" },
    "video/ogg": { kinds: ["VIDEO", "AUDIO"], ext: ".ogg" },
};
const MB = 1024 * 1024;
export const SIZE_LIMITS = {
    IMAGE: 10 * MB,
    AUDIO: Math.min(60, config.maxUploadMb) * MB,
    VIDEO: config.maxUploadMb * MB,
};
mkdirSync(config.uploadDir, { recursive: true });
const tmpDir = path.join(config.uploadDir, ".tmp");
mkdirSync(tmpDir, { recursive: true });
const upload = multer({
    storage: multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, tmpDir),
        filename: (_req, _file, cb) => cb(null, crypto.randomUUID()),
    }),
    limits: { fileSize: Math.max(...Object.values(SIZE_LIMITS)), files: 1, fields: 5 },
    fileFilter: (_req, file, cb) => {
        // Cheap early rejection; the authoritative check is the byte-level detection below.
        if (/^(audio|video|image)\//.test(file.mimetype) && !/svg|xml|html/.test(file.mimetype))
            cb(null, true);
        else
            cb(badRequest("Unsupported file type. Upload audio, video or an image (JPG, PNG, WEBP, GIF)."));
    },
});
const limiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: config.isTest ? 10_000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id ?? "anon",
    message: { error: { code: "RATE_LIMITED", message: "Too many uploads. Please try again later." } },
});
uploadsRouter.post("/", requireAuth, limiter, upload.single("file"), async (req, res) => {
    if (!req.file)
        throw badRequest("No file uploaded (field name: file)");
    const tmp = req.file.path;
    try {
        const detected = await fileTypeFromFile(tmp);
        const info = detected ? DETECTED[detected.mime] : undefined;
        if (!detected || !info)
            throw badRequest("This file's content is not a supported audio, video or image format.");
        const declared = req.file.mimetype.split("/")[0].toUpperCase();
        const kind = info.kinds.includes(declared) ? declared : info.kinds[0];
        if (req.file.size > SIZE_LIMITS[kind])
            throw new HttpError(413, `File too large. Maximum for ${kind.toLowerCase()} is ${SIZE_LIMITS[kind] / MB} MB.`, "FILE_TOO_LARGE");
        const name = crypto.randomUUID() + info.ext;
        await fs.rename(tmp, path.join(config.uploadDir, name));
        const url = `/uploads/${name}`;
        const mimeType = kind === "AUDIO" && detected.mime.startsWith("video/") ? detected.mime.replace("video/", "audio/") : detected.mime;
        const rec = await prisma.upload.create({ data: { userId: me(req).id, url, kind, mimeType, size: req.file.size } });
        res.status(201).json({ id: rec.id, url, kind, size: rec.size, mimeType });
    }
    catch (e) {
        await fs.rm(tmp, { force: true });
        throw e;
    }
});
/** Throw unless `url` is an upload owned by `userId` of one of the allowed kinds. */
export async function assertOwnUpload(userId, url, kinds) {
    const rec = await prisma.upload.findUnique({ where: { url } });
    if (!rec || rec.userId !== userId)
        throw badRequest("Media must be a file you uploaded");
    if (!kinds.includes(rec.kind))
        throw badRequest(`Expected ${kinds.join(" or ").toLowerCase()} media`);
    return rec;
}
//# sourceMappingURL=uploads.js.map