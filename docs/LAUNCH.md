# Launch checklist

Everything below the line "already done" is handled in the code. Items in the first list need a decision or an account from you.

## Before opening to the public

- [ ] **Mailgun** — set `MAILGUN_API_KEY`, `MAILGUN_DOMAIN`, `MAILGUN_REGION` (`us`/`eu`) and `MAIL_FROM` (an address on the Mailgun domain), add Mailgun's SPF/DKIM/MX DNS records at Namecheap, then set `EMAIL_DEV_SHOW_CODE=false`. Without this, nobody can verify their email or reset a password in production. (SMTP variables still work as a fallback.)
- [ ] **Google sign-in** — Firebase console › Authentication › Sign-in method › enable **Google**; Authentication › Settings › **Authorized domains**: add `tilawaspace-dev.onrender.com` and `tilawaspace.com`.
- [ ] **Push notifications** — Firebase console › Project settings › Service accounts › *Generate new private key* → put the JSON (or its base64) in `FIREBASE_SERVICE_ACCOUNT`. Cloud Messaging › Web configuration › *Generate key pair* → `FIREBASE_VAPID_KEY`. Optional Huawei: `HMS_APP_ID`, `HMS_CLIENT_SECRET` from AppGallery Connect.
- [ ] **Analytics** — runs automatically in production builds (Firebase Analytics / GA4, measurement id `G-0N8D0ZGWFB`). View visitors and events in Firebase console › Analytics (or Admin › Push notifications › *Open Firebase Analytics*). Mark `sign_up`, `post_create`, `review_request` as key events if useful.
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

## Quran text, recitation audio and app link

- **Quran text** is bundled with the site (`apps/web/public/quran/1…114.json`): King Fahd Complex Madinah Mushaf, Hafs ʿan ʿAsim (Uthmani), verified letter by letter against the Tanzil Project text by `scripts/quran/build.mjs`. Never edit these files by hand; rebuild them with the script. The API test suite checks every surah's ayah count.
- **Recitation audio** streams verse by verse from everyayah.com, with cdn.islamic.network as an automatic fallback (both allowed in the CSP `media-src`).
- **Smart app link**: share `https://<your-domain>/app`. Phones are redirected to Google Play, App Store or AppGallery (Huawei); computers see all stores. Store links come from Admin › Links.
- **Uploads on Render's free plan are deleted on every redeploy** (no persistent disk). Players show "This recording is no longer available" for such posts. Use a persistent disk or object storage in production.

## Email delivery and sign-up protection

- **Order of delivery:** Mailgun → the host's SMTP (`SMTP_HOST`…) → the server's `sendmail` (`SENDMAIL_PATH`, or `/usr/sbin/sendmail` when present). If Mailgun answers with a limit/quota error (429/402/403), it is skipped for one hour and mail goes straight to the fallback. On a Namecheap host, set `SMTP_HOST/SMTP_USER/SMTP_PASS` to the hosting mailbox (e.g. `mail.yourdomain.com`, port 465) so the fallback is authenticated and lands in inboxes.
- **One account per inbox:** `m.waked301@gmail.com`, `mwaked301+1@gmail.com` and `mwaked301@googlemail.com` count as the same address (Gmail ignores dots; every provider ignores `+tags`).
- **Disposable emails:** blocked by a built-in list of throwaway domains; other unknown domains are checked once with the free Kickbox open API (`open.kickbox.com`, no key) and cached for a day. Big providers (Gmail, Yahoo, iCloud, Outlook/Hotmail, Proton…) are trusted and never sent to the API. If the API errors or hits its limit, the check is skipped for 10 minutes and sign-up continues normally.
