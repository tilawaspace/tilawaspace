import path from "node:path";
function env(name, fallback) {
    const v = process.env[name] ?? fallback;
    if (v === undefined)
        throw new Error(`Missing environment variable ${name}`);
    return v;
}
const isProd = process.env.NODE_ENV === "production";
if (isProd && !process.env.JWT_SECRET)
    throw new Error("JWT_SECRET must be set in production");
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
    /** Mailgun (preferred email provider). Region "eu" uses api.eu.mailgun.net. */
    mailgun: {
        apiKey: process.env.MAILGUN_API_KEY,
        domain: process.env.MAILGUN_DOMAIN,
        region: (process.env.MAILGUN_REGION ?? "us").toLowerCase() === "eu" ? "eu" : "us",
    },
    mailFrom: process.env.MAIL_FROM ?? "TilawaSpace <no-reply@tilawaspace.com>",
    mailReplyTo: process.env.MAIL_REPLY_TO,
    firebase: {
        projectId: process.env.FIREBASE_PROJECT_ID ?? "tilawaspace-2cd4f",
        /** Service-account JSON (raw or base64) used to send FCM pushes. Login does not need it. */
        serviceAccount: process.env.FIREBASE_SERVICE_ACCOUNT,
    },
    /**
     * Sign in with Apple. Login only needs the client ids (the iPhone app's bundle id).
     * The key (team id, key id, .p8 text) lets the API revoke Apple's tokens when a member deletes the account.
     */
    apple: {
        clientIds: (process.env.APPLE_CLIENT_IDS ?? "com.tilawaspace.app").split(",").map((s) => s.trim()).filter(Boolean),
        teamId: process.env.APPLE_TEAM_ID,
        keyId: process.env.APPLE_SIGNIN_KEY_ID,
        /** Text of AuthKey_XXXX.p8 (raw, with \\n for newlines, or base64). */
        privateKey: process.env.APPLE_SIGNIN_PRIVATE_KEY,
    },
    /** Huawei Push Kit, for Huawei devices without Google services. */
    hms: {
        appId: process.env.HMS_APP_ID,
        clientId: process.env.HMS_CLIENT_ID ?? process.env.HMS_APP_ID,
        clientSecret: process.env.HMS_CLIENT_SECRET,
    },
    /**
     * Development helper: return email verification codes in API responses so the flow
     * can be used without an email provider. Never enable in production.
     */
    emailDevShowCode: process.env.EMAIL_DEV_SHOW_CODE === "true" || (!isProd && !process.env.SMTP_HOST && !process.env.MAILGUN_API_KEY),
};
//# sourceMappingURL=config.js.map