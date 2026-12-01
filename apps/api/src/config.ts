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
  appUrl: env("APP_URL", "http://localhost:5173"),
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM ?? "TilawaSpace <no-reply@tilawaspace.com>",
  },
  /**
   * Development helper: return email verification codes in API responses so the flow
   * can be used without an email provider. Never enable in production.
   */
  emailDevShowCode: process.env.EMAIL_DEV_SHOW_CODE === "true" || (!isProd && !process.env.SMTP_HOST),
};
