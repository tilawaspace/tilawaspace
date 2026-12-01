import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { config } from "../config.js";
import { badRequest } from "../lib/errors.js";
import { requireAuth } from "../middleware/auth.js";

/**
 * Media uploads. Files are stored on local disk under UPLOAD_DIR and served at /uploads.
 * In production, swap the storage engine for object storage (S3/GCS/R2) behind a CDN.
 */
export const uploadsRouter = Router();

const ALLOWED: Record<string, "AUDIO" | "VIDEO" | "IMAGE"> = {
  "audio/mpeg": "AUDIO",
  "audio/mp3": "AUDIO",
  "audio/mp4": "AUDIO",
  "audio/x-m4a": "AUDIO",
  "audio/aac": "AUDIO",
  "audio/ogg": "AUDIO",
  "audio/wav": "AUDIO",
  "audio/x-wav": "AUDIO",
  "audio/webm": "AUDIO",
  "video/mp4": "VIDEO",
  "video/webm": "VIDEO",
  "video/quicktime": "VIDEO",
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
  "image/webp": "IMAGE",
  "image/gif": "IMAGE",
};

const EXT: Record<string, string> = {
  "audio/mpeg": ".mp3", "audio/mp3": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a", "audio/aac": ".aac",
  "audio/ogg": ".ogg", "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/webm": ".webm",
  "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov",
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
};

fs.mkdirSync(config.uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    // Never trust the client filename: generate a random name with an extension from the MIME type.
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + EXT[file.mimetype.split(";")[0]]),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED[file.mimetype.split(";")[0]]) cb(null, true);
    else cb(badRequest(`Unsupported file type: ${file.mimetype}`));
  },
});

uploadsRouter.post("/", requireAuth, upload.single("file"), (req, res) => {
  if (!req.file) throw badRequest("No file uploaded (field name: file)");
  const mime = req.file.mimetype.split(";")[0];
  res.status(201).json({
    url: `/uploads/${path.basename(req.file.filename)}`,
    kind: ALLOWED[mime],
    size: req.file.size,
    mimeType: mime,
  });
});
