# TilawaSpace API (v1)

Base URL: `/api/v1`. All request and response bodies are JSON unless noted.
The same API is used by the website and will be used by the Android, iOS and Huawei apps.

## Conventions

- **Auth:** send `Authorization: Bearer <token>`. Get a token from `/auth/register` or `/auth/login`.
- **Pagination:** list endpoints accept `?limit=` (default 20) and `?cursor=` and return `{ data: [...], nextCursor }`. To get the next page, pass `nextCursor` back as `cursor`.
- **Errors:** `{ "error": { "code": "VALIDATION_ERROR" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | ..., "message": "...", "issues"?: [{ path, message }] } }`.
- **Scores:** recitation evaluations use 1–5; teacher assessments of students use 0–10.

Legend: 🔓 public · 🔑 signed in · 👳 teacher or institution · 🛡 moderator or admin

## Auth
| Method | Path | | Description |
|---|---|---|---|
| POST | `/auth/register` | 🔓 | `{ email, username, password, displayName, accountType?: PERSONAL\|INSTITUTION, gender?, country?, city?, locale? }` → `{ token, user }` |
| POST | `/auth/login` | 🔓 | `{ login (email or username), password }` → `{ token, user }` |
| GET | `/auth/me` | 🔑 | Current user, including teacher, institution and notification preferences |
| POST | `/auth/change-password` | 🔑 | `{ currentPassword, newPassword }` |
| POST | `/auth/verify-email` | 🔑 | `{ code }` (6 digits, valid 30 min, 5 attempts). Registration emails the code. Until verified, every write request except `/auth/*`, `/users/me` and `/contact` returns `403 EMAIL_NOT_VERIFIED` |
| POST | `/auth/forgot-password` | 🔓 | `{ email }` → always `{ ok: true }` (no account enumeration); emails a 6-digit reset code |
| POST | `/auth/reset-password` | 🔓 | `{ email, code, newPassword }`; signs out all existing sessions and marks the email verified |
| POST | `/auth/resend-verification` | 🔑 | New code (60s cooldown). In dev mode (`EMAIL_DEV_SHOW_CODE`), responses include `devCode` |

## Users & social graph
| Method | Path | | Description |
|---|---|---|---|
| GET | `/users` | 🔓 | Suggested people to follow |
| GET | `/users/:username` | 🔓 | Public profile with stats, `isFollowing` and the reputation breakdown. Contact details appear only if `showContact` is on |
| PATCH | `/users/me` | 🔑 | Update profile and privacy fields |
| PUT | `/users/me/notification-preferences` | 🔑 | `{ social?, reviews?, teaching?, email? }` |
| POST/DELETE | `/users/:id/follow` | 🔑 | Follow or unfollow |
| POST/DELETE | `/users/:id/block` | 🔑 | Block or unblock. Blocking hides content in both directions and removes follows |
| GET | `/users/:username/followers` · `/following` | 🔓 | Paginated lists |

## Posts, recitations & evaluations
| Method | Path | | Description |
|---|---|---|---|
| GET | `/posts` | 🔓 | Feed and explore. Filters: `scope=all\|following`, `sort=recent\|popular`, `type`, `surah`, `country`, `language`, `author` (username), `teachersOnly=true`, `q` |
| GET | `/posts/saved` | 🔑 | Bookmarked posts |
| POST | `/posts` | 🔑 | `{ type, content, mediaUrl?, mediaKind?, surahNumber?, ayahFrom?, ayahTo?, visibility?, evaluationEnabled? }`. A `RECITATION` requires audio or video and a surah. Ayah ranges are checked against the surah's ayah count |
| GET / PATCH / DELETE | `/posts/:id` | 🔓 / author | Read, edit (`content`, `visibility`, `evaluationEnabled`) or delete |
| POST/DELETE | `/posts/:id/like` · `/bookmark` | 🔑 | |
| GET/POST | `/posts/:id/comments` | 🔓/🔑 | `{ content, parentId? }` for replies |
| DELETE | `/posts/:postId/comments/:commentId` | 🔑 | Comment author, post author or a moderator |
| GET | `/posts/:id/evaluations` | 🔓 | List plus separate `summary.community` and `summary.teachers` averages |
| PUT / DELETE | `/posts/:id/evaluations` | 🔑 | Create or update your evaluation: `{ pronunciation, tajweed, makharij, fluency, memorization, overall, comment? }`. Self-evaluation is rejected. Reviews from verified teachers are flagged `isTeacherReview` |

## Directory: teachers, institutions, reviews, opportunities
| Method | Path | | Description |
|---|---|---|---|
| PUT / DELETE | `/teachers/me` | 🔑 | Create or update the teacher profile (this upgrades the account), or switch it off |
| GET | `/teachers` | 🔓 | Filters: `q, country, city, specialization, mode, language, ageGroup, gender, free, maxPrice, verified, sort` |
| PUT | `/institutions/me` | 🔑 institution | Address, website, `socialLinks`, programs, registration info |
| GET | `/institutions` | 🔓 | Filters: `q, country, city` |
| GET / PUT / DELETE | `/users/:id/reviews` | 🔓/🔑 | Reviews of teachers and institutions: `{ rating 1–5, comment? }`, one per author. New accounts must wait 24h |
| GET | `/opportunities` | 🔓 | Filters: `q, type, country, city, free, online, author` |
| GET | `/opportunities/:id` | 🔓 | |
| POST / PATCH / DELETE | `/opportunities[/:id]` | 👳 | Publish or manage learning opportunities |

## Teacher workspace (`/workspace`, 👳 only, always scoped to the signed-in teacher)
| Method | Path | Description |
|---|---|---|
| GET | `/workspace/dashboard` | Student counts, upcoming lessons, this month's attendance rate, recent assessments, Student of the Month |
| GET/POST/PATCH/DELETE | `/workspace/groups[/:id]` | Student groups (halaqas) |
| GET | `/workspace/students` | Filters: `status, groupId, q` |
| POST | `/workspace/students` | With `{ username }` it sends an invitation the member must accept. With `{ studentName }` it creates an offline student record |
| GET/PATCH/DELETE | `/workspace/students/:id` | Full record: progress, assessments, attendance, certificates. Teachers cannot activate a member's invitation themselves |
| POST/DELETE | `/workspace/students/:id/progress[/:pid]` | `{ kind: NEW\|REVISION, surahNumber, ayahFrom, ayahTo, date?, note? }` |
| POST/DELETE | `/workspace/students/:id/assessments[/:aid]` | `{ type, date?, memorization?, recitation?, tajweed?, revision?, commitment? (0–10), comment? }` |
| GET | `/workspace/students/:id/reports/:YYYY-MM` | Monthly report with automatic recommendations |
| GET/POST | `/workspace/lessons` | Create with `{ title, startsAt, durationMin, recurrence: NONE\|WEEKLY, occurrences, groupId? \| enrollmentId?, location?, onlineUrl? }`. Students are notified |
| GET/PATCH/DELETE | `/workspace/lessons/:id` | Changing the time or cancelling notifies students |
| POST | `/workspace/lessons/:id/remind` | Send a reminder |
| PUT | `/workspace/lessons/:id/attendance` | `{ records: [{ enrollmentId, status: PRESENT\|ABSENT\|LATE\|EXCUSED, note? }] }`. Absent students are notified |
| GET/PUT | `/workspace/student-of-month[/:YYYY-MM]` | `{ enrollmentId, reason? }` |
| GET/POST | `/workspace/certificates` | `{ enrollmentId, type, title, description }` → certificate with a unique `refNumber` |
| POST | `/workspace/certificates/:id/revoke` | |

## Student side (`/learning`, 🔑)
| Method | Path | Description |
|---|---|---|
| GET | `/learning/enrollments` | Your invitations and teachers. The teacher's private notes are never included |
| POST | `/learning/enrollments/:id/respond` | `{ accept: boolean }` |
| POST | `/learning/enrollments/:id/leave` | |
| GET | `/learning/enrollments/:id` | Your progress, assessments, attendance and upcoming lessons |
| GET | `/learning/enrollments/:id/reports/:YYYY-MM` | Your monthly report |
| GET | `/learning/certificates` | Your certificates |
| GET | `/certificates/:ref` | 🔓 Public verification of a certificate |

## Notifications (🔑)
`GET /notifications` (`?unread=true`) · `GET /notifications/unread-count` · `POST /notifications/read` (`{ ids? }`, or omit `ids` to mark all as read).

Types: `FOLLOW, LIKE, COMMENT, REPLY, EVALUATION, REVIEW, INVITATION, INVITATION_ACCEPTED, INVITATION_DECLINED, LESSON_SCHEDULED, LESSON_UPDATED, LESSON_CANCELLED, LESSON_REMINDER, ABSENCE, ASSESSMENT, CERTIFICATE, STUDENT_OF_MONTH`.

Suspended accounts: every authenticated request returns `403 ACCOUNT_SUSPENDED` with `details: { reason, bannedAt }` (login too, but only after a correct password). Changing or resetting the password revokes all other sessions.

## Moderation & admin
| Method | Path | | Description |
|---|---|---|---|
| POST | `/reports` | 🔑 | `{ targetType: POST\|COMMENT\|USER\|REVIEW\|OPPORTUNITY, targetId, reason, details? }` |
| GET | `/admin/stats` | 🛡 | Visitors (today/7/30 days, page views), members by category/status/country/gender, new & active members, content and teaching totals, moderation queues, 30-day daily series |
| GET | `/admin/users` | 🛡 | `?category=ALL\|PERSONAL\|TEACHER\|INSTITUTION\|VERIFIED\|BANNED\|UNVERIFIED_EMAIL\|STAFF&q=` |
| POST | `/admin/users/:id/ban` · `/unban` | 🛡 | `{ reason }` (shown to the member). Role hierarchy: never yourself, only strictly lower roles |
| GET / DELETE | `/admin/posts[/:id]` | 🛡 | List with `q, type, hidden, author`; permanent delete closes open reports |
| GET | `/admin/verifications?status=` · POST `/admin/verifications/:id/review` | 🛡 | `{ approve, note }` — a note is required to reject; you cannot review your own request |
| GET | `/admin/audit` | 🛡 | Moderation/administration activity log |
| PUT | `/admin/settings/links` | 👑 admin | App store + social links (`https://` only, empty = hidden) |
| GET | `/admin/reports` | 🛡 | `?status=OPEN\|RESOLVED\|DISMISSED`, with a preview of each target |
| POST | `/admin/reports/:id/resolve` | 🛡 | `{ action: HIDE\|DISMISS }`. HIDE hides the content (or suspends a user) and closes duplicate reports |
| POST | `/admin/content/:type/:id/visibility` | 🛡 | `{ hidden }` |
| PATCH | `/admin/users/:id` | 🛡 | `{ isVerified?, teacherVerified?, role? (admins only; never your own; at least one admin always remains) }` |

## Quran & utilities (🔓)
`GET /quran/surahs` · `GET /quran/surahs/:n` · `GET /utilities/cities` · `GET /utilities/prayer-times?city=|lat=&lng=&tz=&method=&madhab=&date=` (includes the Hijri date and Qibla bearing) · `GET /utilities/qibla?lat=&lng=` · `GET /utilities/hijri` · `GET /utilities/daily` (verse-of-the-day reference and azkar).

## Verification requests, analytics & site settings
`GET /verification-requests/me` 🔑 · `POST /verification-requests` 🔑 `{ kind: INDIVIDUAL|TEACHER|INSTITUTION, details (≥20 chars), links?, documentUrl? (own image upload) }` — one pending request at a time.

`POST /analytics/visit` 🔓 `{ path }` — anonymous daily-unique counting (keyed hash of day+IP+UA, IPs never stored; bots and Do-Not-Track ignored).

`GET /settings/public` 🔓 → `{ links: { social, apps }, uploadLimitsMb }`.

## Private messages (`/conversations`, 🔑)
| Method | Path | Description |
|---|---|---|
| POST | `/conversations` | `{ userId }` → `{ id }` — opens the one conversation for that pair (creates it if allowed) |
| GET | `/conversations?folder=inbox\|requests` | List with the other member, last visible message, unread count |
| GET | `/conversations/unread-count` | `{ inbox, requests }` (conversations with unread messages) |
| GET | `/conversations/:id` | Meta: other member, `accepted`, `otherAccepted`, `otherLastReadAt` (read receipts), `canSend` + `reason` |
| GET | `/conversations/:id/messages?before=&after=&limit=` | Newest-first pages (`before` cursor), or messages newer than `after` (polling) |
| POST | `/conversations/:id/messages` | `{ body?, mediaUrl?, mediaKind? }` — text and/or own upload (image/audio/video). 40/min |
| POST | `/conversations/:id/read` · `/accept` | Mark read · accept a message request |
| DELETE | `/conversations/:id` | Delete for me (history hidden; new messages bring it back) |
| DELETE | `/conversations/messages/:messageId` | Unsend my message (shown as "deleted" to both) |

Rules: never yourself, suspended accounts or across a block. The recipient's `messagePrivacy` (`EVERYONE`/`FOLLOWING`/`NOBODY`, set via `PATCH /users/me`) controls who may start a conversation; teacher–student and recitation-review pairs are always allowed. Conversations from people the recipient does not follow arrive as **requests**; the sender may send at most 3 messages until accepted (replying accepts). Messages can be reported (`targetType: "MESSAGE"`) only by the other participant; moderators see only the reported message. Profiles include `canMessage`.

## Recitation review — تسميع ومراجعة (`/review`, 🔑)
| Method | Path | Description |
|---|---|---|
| GET / PUT | `/review/reviewers/me` | Reviewer settings: `{ isAvailable, services: [HIFZ_TEST, REVISION, CORRECTION], audience: ALL\|MALE\|FEMALE, languages, maxOpen (1–30), note }`. Teachers and verified members only |
| GET | `/review/reviewers?service=&language=&q=` | Available reviewers compatible with the viewer's gender, with `completed`, `rating`, `isFull` |
| POST | `/review/requests` | `{ reviewerId, service, surahNumber, ayahFrom?, ayahTo?, message? }` |
| GET | `/review/requests?as=member\|reviewer&status=open\|closed\|all` | My requests (only the two parties can ever see a request) |
| GET | `/review/requests/:id` | One request |
| POST | `/review/requests/:id/accept` · `/decline {reason?}` | Reviewer |
| POST | `/review/requests/:id/cancel` | Member (before submitting) |
| POST | `/review/requests/:id/submit` | Member: `{ recordingUrl, recordingKind: AUDIO\|VIDEO, note? }` (own upload) |
| POST | `/review/requests/:id/feedback` | Reviewer: `{ overall 0–10, memorization?, tajweed?, fluency?, feedbackText?, feedbackAudioUrl?, mistakes: [{ ayah, type, note? }] }` — text or audio required; mistakes must be inside the requested ayah range |
| POST | `/review/requests/:id/resubmit` | Reviewer asks for a new recording `{ note }` (max 3 attempts) |
| POST | `/review/requests/:id/rate` | Member rates once `{ rating 1–5, thanks? }` |
| GET | `/review/summary` | Counts needing action (badges) |

Lifecycle `PENDING → ACCEPTED → SUBMITTED → COMPLETED` (+ `DECLINED`, `CANCELLED`, `EXPIRED`: unanswered after 7 days, or no recording 14 days after acceptance). Limits: 3 open requests per member, one open request per reviewer pair, reviewer capacity `maxOpen`, audience (brothers/sisters only) enforced. Every transition notifies the other party (`REVIEW_*` notifications).

## Kids — أطفالي (`/kids`, 🔑 parent account)
Children are profiles owned by a parent: no login, no public profile, no messaging. Every route checks the child belongs to the caller (otherwise 404).

| Method | Path | Description |
|---|---|---|
| GET / POST | `/kids/children` | List (with stars, streak, memorized, linked teachers) / create `{ name, birthYear?, gender?, avatar?, goal? }` — under 18, max 10 per parent |
| GET / PATCH / DELETE | `/kids/children/:id` | Delete unlinks (never deletes) teachers' records |
| GET | `/kids/children/:id/overview` | Linked teachers with progress, assessments, attendance this month, upcoming lessons, certificates (teachers' private notes are never included) |
| GET | `/kids/children/:id/enrollments/:eid/reports/:YYYY-MM` | Monthly report |
| DELETE | `/kids/children/:id/enrollments/:eid` | Stop following a teacher's record |
| GET / PUT | `/kids/children/:id/surahs[/:n]` | Memorized-surah checklist `{ status: LEARNING\|MEMORIZED\|null }` (5 stars per memorized surah) |
| GET / POST | `/kids/children/:id/games` | Record `{ game: SURAH_ORDER\|AYAH_COUNT\|NEXT_SURAH\|MEMORY_MATCH, score, total }` — stars computed by the server; returns rewards and newly earned badges |
| GET | `/kids/invitations` · POST `/kids/invitations/:enrollmentId/respond` | Teacher invitations: `{ accept, childId? \| newChild? }` |
| GET / PUT | `/kids/pin` | Kids-mode PIN (4–6 digits; changing it requires the account password) |
| POST | `/kids/pin/verify` | `{ pin }` — 5 wrong attempts lock it for 15 minutes |

Teachers: `POST /workspace/students` accepts `guardianUsername` for an offline student; `POST /workspace/students/:id/guardian { username }` invites a parent; `DELETE /workspace/students/:id/guardian` stops sharing. Linked parents receive the student's lesson, assessment, absence, Student-of-the-Month and certificate notifications (with `data.childId`), and teacher ↔ parent may message each other.

## Locations & contact
`GET /geo/countries` 🔓 → `[{ code, en, ar }]` (all ISO 3166 countries) · `GET /geo/countries/:code/cities?q=&limit=` 🔓 → city names (GeoNames places with population ≥ 1,000), sorted by population. Countries are stored by English name; the API also accepts ISO codes on register/profile update.

`POST /contact` 🔓 `{ name, email, subject: GENERAL|SUPPORT|REPORT|TEACHERS|PARTNERSHIP|SUGGESTION, message }` · `GET /admin/messages?handled=` 🛡 · `PATCH /admin/messages/:id` 🛡 `{ handled }`.

## Search & uploads
`GET /search?q=` 🔓 returns people, posts, opportunities and surahs.
`POST /uploads` 🔑 (verified email) takes `multipart/form-data` with a `file` field and returns `{ id, url, kind, size, mimeType }`. The real type is detected from the file's bytes (JPEG/PNG/WEBP/GIF, MP3/WAV/OGG/AAC/M4A/WEBM, MP4/WEBM/MOV); anything else — including SVG/HTML or disguised files — is rejected. Limits: images 10 MB, audio 60 MB, video `MAX_UPLOAD_MB`; 60 uploads/hour per user. `mediaUrl` (posts), `avatarUrl`/`coverUrl` and verification documents must be the caller's own uploads of the right kind. Files are served with `nosniff` and a sandboxed CSP.

## Sign in with Google (Firebase Authentication)

The client signs in with Firebase (`signInWithPopup` + `GoogleAuthProvider`) and sends the Firebase **ID token**; the API verifies it against Google's public keys (issuer `https://securetoken.google.com/<projectId>`, provider `google.com`).

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/google` `{ idToken }` | Linked account → `{ token, user }`. Same **Google-verified** email → links Google and signs in. Otherwise `{ needsProfile: true, signupToken, profile }` (token valid 30 min). Suspended → 403 `ACCOUNT_SUSPENDED`. |
| POST | `/auth/google/complete` | `{ signupToken, username, displayName, accountType?, gender?, country?, city?, locale? }` → 201 `{ token, user }`. Email is verified, no password yet (`user.hasPassword=false`). |
| POST | `/auth/google/link` 🔑 | `{ idToken }` link Google to the signed-in account (409 if linked elsewhere). |
| POST | `/auth/google/unlink` 🔑 | Requires a password to be set first. |
| POST | `/auth/change-password` 🔑 | `currentPassword` is not needed while `hasPassword=false`. |

## Push notifications (all platforms)

Devices register a token; the server sends through **FCM HTTP v1** (web, Android, iOS via APNs) or **Huawei Push Kit** (`provider: "HMS"`). Dead tokens are removed automatically. Every in-app notification and every new private message is also pushed (respecting the member's preferences), in the device's language.

| Method | Path | Notes |
|---|---|---|
| GET | `/push/config` | `{ web: { enabled, vapidKey } }` for the website. |
| POST | `/push/devices` 🔑 | `{ token, platform: WEB\|ANDROID\|IOS\|HUAWEI, provider?: FCM\|HMS, locale?, appVersion? }`. Upsert; a token belongs to whoever registered it last. Max 20 devices per member. Call on every app start / sign-in (tokens rotate). |
| DELETE | `/push/devices` 🔑 | `{ token }` — call on sign-out. |
| GET / DELETE | `/push/devices[/:id]` 🔑 | List / remove own devices. |
| PUT | `/users/me/notification-preferences` 🔑 | adds `push` (master), `messages`, `announcements`. |

Push payload (`data`, all strings): `title`, `body`, `link` (site path such as `/review/abc`), `type` (`FOLLOW`, `MESSAGE`, `ANNOUNCEMENT`…), optional `image`, `tag`, `notificationId`/`conversationId`/`campaignId`. Mobile apps should open `link` in the matching screen; Huawei notifications open `tilawaspace://open?link=…`.

Admin (🔑 ADMIN): `GET /admin/push/overview`, `POST /admin/push/audience` (count), `GET|POST /admin/push/campaigns` (`titleAr`, `bodyAr`, `titleEn?`, `bodyEn?`, `link?`, `imageUrl?`, `inApp`, `scheduledAt?`, `audience: { kind: all|filtered|users, platforms, roles, accountTypes, genders, countries, locales, teachersOnly, reviewersOnly, parentsOnly, verifiedOnly, activeWithinDays, usernames }`), `POST /admin/push/campaigns/:id/cancel`, `POST /admin/push/test` (own devices only). Scheduled campaigns are sent by the server every 30 s; banned members are never targeted.
