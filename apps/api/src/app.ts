import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { errorHandler, notFoundHandler } from "./lib/errors.js";
import { authRouter } from "./modules/auth.js";
import { usersRouter } from "./modules/users.js";
import { postsRouter } from "./modules/posts.js";
import { directoryRouter } from "./modules/directory.js";
import { notificationsRouter } from "./modules/notifications.js";
import { adminRouter, moderationRouter } from "./modules/moderation.js";
import { certificatesPublicRouter, learningRouter, workspaceRouter } from "./modules/workspace.js";
import { utilitiesRouter } from "./modules/utilities.js";
import { uploadsRouter } from "./modules/uploads.js";
import { searchRouter } from "./modules/search.js";
import { geoRouter } from "./modules/geo.js";
import { contactRouter } from "./modules/contact.js";
import { requireVerifiedForWrites } from "./middleware/auth.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  if (!config.isTest) app.use(morgan(config.isProd ? "combined" : "dev"));

  app.use("/uploads", express.static(config.uploadDir, { maxAge: "7d", fallthrough: false }));

  const api = express.Router();
  api.get("/health", (_req, res) => res.json({ status: "ok", name: "TilawaSpace API", version: "0.1.0" }));
  api.use(requireVerifiedForWrites);
  api.use("/auth", authRouter);
  api.use("/geo", geoRouter);
  api.use("/", contactRouter);
  api.use("/users", usersRouter);
  api.use("/posts", postsRouter);
  api.use("/notifications", notificationsRouter);
  api.use("/workspace", workspaceRouter);
  api.use("/learning", learningRouter);
  api.use("/certificates", certificatesPublicRouter);
  api.use("/uploads", uploadsRouter);
  api.use("/search", searchRouter);
  api.use("/admin", adminRouter);
  api.use("/", moderationRouter);
  api.use("/", directoryRouter);
  api.use("/", utilitiesRouter);
  api.use(notFoundHandler);
  app.use("/api/v1", api);

  // Serve the built website from the same origin when available (single-server deployment).
  const webDist = path.resolve(process.env.WEB_DIST ?? path.join(process.cwd(), "../web/dist"));
  if (config.isProd && fs.existsSync(path.join(webDist, "index.html"))) {
    app.use(express.static(webDist, { maxAge: "1h", index: false }));
    app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(webDist, "index.html")));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
