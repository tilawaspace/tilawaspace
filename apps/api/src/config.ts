import path from "node:path";

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing environment variable ${name}`);
  return v;
}

const isProd = process.env.NODE_ENV === "production";
if (isProd && !process.env.JWT_SECRET) throw new Error("JWT_SECRET must be set in production");

export const config = {
  isProd,
  isTest: process.env.NODE_ENV === "test",
  port: Number(env("PORT", "4000")),
  jwtSecret: env("JWT_SECRET", "dev-secret-change-me"),
  jwtExpiresIn: env("JWT_EXPIRES_IN", "30d"),
  corsOrigin: env("CORS_ORIGIN", "http://localhost:5173").split(","),
  uploadDir: path.resolve(env("UPLOAD_DIR", "uploads")),
  maxUploadMb: Number(env("MAX_UPLOAD_MB", "100")),
};
