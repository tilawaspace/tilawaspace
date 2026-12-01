# Development guide

## Stack

| Layer | Choice |
|---|---|
| API | Node.js 22, Express 5, TypeScript, Zod validation, JWT auth |
| Database | PostgreSQL 16 through Prisma ORM (`apps/api/prisma/schema.prisma`) |
| Website | React 19, Vite, React Router, TanStack Query. Arabic and English with full RTL/LTR support |
| Tests | Vitest and Supertest integration tests against a real PostgreSQL test database |
| Prayer times | [`adhan`](https://github.com/batoulapps/adhan-js), computed locally with no external API |

```
apps/
  api/            REST API (/api/v1). Also serves the built website in production
    prisma/       schema, migrations, demo seed
    src/modules/  auth, users, posts, directory, workspace, notifications, moderation, utilities, search, uploads
    tests/
  web/            React website
    src/pages/    feed, profiles, directory, workspace, learning, utilities, admin…
    src/lib/      api client, auth, i18n (ar/en)
docs/             API reference and this guide
```

## Getting started

Requires Node.js 22 or later and PostgreSQL 16. You can start PostgreSQL with `docker compose up -d`.

```bash
npm install
cp apps/api/.env.example apps/api/.env      # adjust DATABASE_URL if needed
npm run db:migrate                          # create tables
npm run db:seed                             # optional demo data
npm run dev:api                             # http://localhost:4000/api/v1
npm run dev:web                             # http://localhost:5173 (proxies /api and /uploads)
```

Demo accounts created by the seed all use the password `password123`:

| Username | Role |
|---|---|
| `admin` | Administrator (moderation dashboard) |
| `sheikh_ahmad` | Verified teacher with students, lessons and assessments |
| `ustadha_maryam` | Teacher (children) |
| `noor_center` | Quran center (institution account) |
| `omar`, `fatima`, `yusuf` | Members. Omar is Sheikh Ahmad's student; Fatima has a pending invitation |

## Tests

```bash
createdb tilawa_test                        # once
npm test
```

Tests run against `TEST_DATABASE_URL` (default `postgresql://tilawa:tilawa@localhost:5432/tilawa_test`). The setup refuses to run unless the database name contains "test", then applies migrations and truncates every table.

## Development deployment (Render)

The repository includes `render.yaml`, a Render Blueprint for a shared development/staging site:

1. Sign in at [render.com](https://render.com) with GitHub, and give Render access to this repository.
2. **New → Blueprint**, select this repository, then choose the branch to deploy.
3. Render creates the `tilawaspace-db` PostgreSQL database and the `tilawaspace-dev` web service, then builds the Dockerfile. The first build takes a few minutes.
4. Open the `https://tilawaspace-dev….onrender.com` URL shown on the service.

With `SEED_DEMO=true`, the demo accounts (password `password123`) are created on the first start, only while the database is empty. Existing data is never wiped. Set it to `false` once real people use the site.

Free-plan limits, which are fine for development:
- The service sleeps after about 15 minutes without visitors. The next visit takes up to a minute to wake it.
- Uploaded files are lost on every redeploy or restart, because there is no persistent disk.
- Render's free PostgreSQL databases expire after a limited period. Upgrade the plan, or recreate the database, to keep data.

Every push to the deployed branch redeploys automatically (`autoDeploy: true`).

## Email

Verification codes (and optional contact-form notifications to `CONTACT_INBOX`) are sent over SMTP. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM`; any provider works (Brevo, Resend, Zoho Mail, Namecheap Private Email…). Without SMTP, codes are printed in the API log and — when `EMAIL_DEV_SHOW_CODE=true` or outside production — shown on the verification screen. **Never enable `EMAIL_DEV_SHOW_CODE` in production.**

## Production

```bash
docker build -t tilawaspace .
docker run -p 4000:4000 -e DATABASE_URL=... -e JWT_SECRET=... -v tilawa-uploads:/app/apps/api/uploads tilawaspace
```

With `NODE_ENV=production` the API serves `apps/web/dist` on the same origin and applies database migrations at startup. `JWT_SECRET` is required in production.

Uploaded media is stored on local disk under `UPLOAD_DIR` and served at `/uploads`. For scale, replace the multer disk storage in `src/modules/uploads.ts` with object storage (S3, GCS or R2) behind a CDN.

## Design notes

- **Privacy and safety:** contact details are hidden unless the user opts in. Blocks hide content in both directions. A teacher's private notes on a student are never returned by student-facing endpoints. Every workspace query is scoped to the signed-in teacher's ID.
- **Trust:** recitation evaluations keep community and verified-teacher averages separate. Reputation is a transparent blend that never depends on payment. Reviews are limited to one per author per target, and new accounts must wait 24 hours before reviewing.
- **Certificates:** each certificate names the issuing teacher or institution, has a unique reference number and a public verification page, and states that TilawaSpace does not certify religious qualifications.
- **Quran text:** the platform stores surah and ayah references, never Quran text. Clients link to an established mushaf source (quran.com) to read and listen, which avoids any risk of serving incorrect text.
- **Notifications:** in-app notifications are stored and respect per-category preferences. `lib/notify.ts` is the hook point for push delivery (FCM, APNs, HMS Push Kit) and email.
