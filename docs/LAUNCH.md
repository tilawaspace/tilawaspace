# Launch checklist

Everything below the line "already done" is handled in the code. Items in the first list need a decision or an account from you.

## Before opening to the public

- [ ] **Email provider** — set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (Brevo, Resend, Zoho or Namecheap Private Email) and set `EMAIL_DEV_SHOW_CODE=false`. Without this, nobody can verify their email or reset a password in production.
- [ ] **Persistent media storage** — uploaded recordings/images live in `UPLOAD_DIR`. On a VPS mount a Docker volume (`-v tilawa-uploads:/app/apps/api/uploads`) and back it up. Render's free plan has no persistent disk (files vanish on redeploy). For growth, move to object storage + CDN.
- [ ] **Database backups** — enable daily PostgreSQL backups (managed DB, or `pg_dump` cron on the VPS).
- [ ] **Strong `JWT_SECRET`** — a long random value, never shared. Changing it signs everyone out.
- [ ] **Real links** — Admin → Links: replace the placeholder store and social URLs (empty = hidden).
- [ ] **Admin account** — create your real admin, then remove or change the password of the demo accounts (`SEED_DEMO=false` and don't seed production).
- [ ] **Domain + HTTPS** — required for microphone recording in browsers. Set `APP_URL` and `CORS_ORIGIN` to `https://tilawaspace.com`.
- [ ] **Legal review** — have the Terms of Use and Privacy Policy reviewed by a lawyer for your jurisdictions.
- [ ] **`CONTACT_INBOX`** (optional) — email address that receives a copy of every Contact-us message.

## Already done

- Email verification, password reset with session revocation, suspension with reason + appeal screen.
- Role hierarchy for moderation, audit log, last-admin protection.
- Secure uploads (byte-level type detection, size limits, ownership, sandboxed serving), rate limits on login/registration/uploads/contact/analytics.
- Security headers (strict CSP, nosniff, frame-ancestors none, referrer policy, microphone permission policy), gzip, long-term caching of hashed assets.
- Anonymous, cookie-less visitor statistics; no third-party trackers.
- 41 automated API scenario tests + browser end-to-end checks; `npm audit` reports 0 vulnerabilities.
