# Google Play release — TilawaSpace (مجتمع تلاوة)

Everything needed to publish `com.tilawaspace.app` on Google Play: signing, the store listing (Arabic + English),
graphics, and the answers to Play Console's policy forms.

---

## 1. Signing (upload key)

Google Play uses **Play App Signing**: Google keeps the final app-signing key; we sign uploads with an *upload key*.

The upload keystore (`tilawaspace-upload.jks`, alias `upload`) is **never committed** (`*.jks` and `keystore.properties`
are git-ignored). Keep it and its password in a password manager with a backup.

Add these repository secrets (GitHub → Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 tilawaspace-upload.jks` (macOS: `base64 -i tilawaspace-upload.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | key password (same as the keystore password for PKCS12) |

Then every **Mobile apps** workflow run produces a signed `androidApp-release.aab`
(artifact `tilawaspace-android-1.0.<run>`). Upload that `.aab` to Play.

> The version lives in `apps/mobile/version.properties` (first release: **1.0.1, code 1**). Raise `versionCode` by 1 before every Play upload.

Local builds instead: create `apps/mobile/keystore.properties`
(`storeFile=…`, `storePassword=…`, `keyAlias=upload`, `keyPassword=…`) and run `./gradlew :androidApp:bundleRelease`.

**Google sign-in:** after the first upload, copy the **App signing key SHA-1 / SHA-256** from
Play Console → Test and release → App integrity, and add them (plus the upload key's) to the Android app in Firebase.

---

## 2. Store listing

**Category:** Education · **Tags:** Education, Religion, Books & reference
**Contact email:** the support address · **Website:** https://tilawaspace.com
**Privacy policy:** https://tilawaspace.com/privacy
**Account deletion URL:** https://tilawaspace.com/delete-account

### العربية (ar) — default language

**اسم التطبيق (30 حرفًا كحد أقصى)**
```
مجتمع تلاوة - القرآن والصلاة
```

**وصف مختصر (80 حرفًا كحد أقصى)**
```
شارك تلاوتك واحصل على تقييم معلمين موثّقين، مع المصحف ومواقيت الصلاة والأذكار
```

**الوصف الكامل**
```
مجتمع تلاوة هو مجتمع أهل القرآن: مكان واحد تشارك فيه تلاوتك، وتتعلم على يد معلمين موثّقين، وتجعل القرآن رفيقك كل يوم.

🎙 شارك تلاوتك
• سجّل تلاوتك بالصوت أو الفيديو مباشرة من التطبيق، أو ارفع تسجيلًا جاهزًا.
• احصل على ملاحظات بنّاءة وتقييم لتجويدك من معلمين ومراجعين موثّقين.
• تفاعل مع تلاوات الآخرين بالإعجاب والتعليق والتقييم، وتابع القرّاء والمعلمين.

📖 المصحف الكامل
• المصحف بالرسم العثماني مع البحث في السور والآيات.
• استمع بأصوات كبار القرّاء آيةً آية، ويستمر التشغيل في الخلفية مع التحكم من الإشعار وشاشة القفل.
• حفظ موضع القراءة والعودة إليه في أي وقت.
• القرآن بدون إنترنت: حمّل نص المصحف وتلاوات السور على جهازك لتقرأ وتستمع حتى بدون اتصال، ومواقيت الصلاة تعمل أيضًا بدون إنترنت.

🕌 رفيق العبادة
• مواقيت الصلاة حسب موقعك أو مدينتك، مع تنبيه الأذان في وقته حتى والتطبيق مغلق.
• اتجاه القبلة بالبوصلة.
• الأذكار والأدعية مع عدّاد للتكرار، وذكر اليوم وآية اليوم.
• حاسبة الزكاة لكل الأنواع: المال، والذهب والفضة، والتجارة، والزروع، والأنعام.
• أدوات الشاشة الرئيسية (Widgets): مواقيت الصلاة مع العدّ التنازلي، وذكر أو دعاء.

🎓 تعلّم وعلّم
• ابحث عن معلم قرآن أو حلقة أو دورة، مجانية أو مدفوعة.
• تابع حفظك وحضورك وشهاداتك.
• مساحة آمنة للأطفال يديرها ولي الأمر، بألعاب ومتابعة للسور.
• أدوات متكاملة للمعلمين والمراكز: الطلاب، والدروس، والتقييمات، والشهادات.

🤝 مجتمع آمن
• محتوى قرآني تعليمي فقط، مع إمكانية الإبلاغ عن أي محتوى أو حظر أي مستخدم.
• رسائل خاصة، وإشعارات فورية بالتفاعلات.
• يدعم العربية والإنجليزية، والوضع الليلي.

مجاني بالكامل وبدون إعلانات.
اتلُ. شارك. تعلّم. تواصل.
```

### English (en-US)

**App name**
```
TilawaSpace: Quran & Prayer
```

**Short description**
```
Share your Quran recitation, get feedback from verified teachers & prayer times
```

**Full description**
```
TilawaSpace is the Quran community: one place to share your recitation, learn from verified teachers and keep the Quran with you every day.

🎙 Share your recitation
• Record your recitation as audio or video right in the app, or upload a recording.
• Get constructive feedback and tajweed reviews from verified teachers and reviewers.
• Like, comment on and rate other recitations, and follow reciters and teachers.

📖 The full Quran
• The Mushaf in Uthmani script with surah and verse search.
• Listen to renowned reciters verse by verse; playback continues in the background with controls on the notification and lock screen.
• Your reading position is saved so you can pick up where you left off.
• Quran offline: download the text and surah recitations to read and listen with no connection — prayer times work offline too.

🕌 Your daily worship companion
• Prayer times for your location or city, with an adhan alert on time even when the app is closed.
• Qibla direction compass.
• Remembrances (azkar) and supplications with a repeat counter, plus a verse and remembrance of the day.
• Zakat calculator for every type: cash, gold and silver, trade goods, crops and livestock.
• Home-screen widgets: prayer times with a countdown, and a remembrance or supplication.

🎓 Learn and teach
• Find a Quran teacher, circle or course — free or paid.
• Follow your memorization, attendance and certificates.
• A safe kids' space managed by the parent, with games and surah tracking.
• Complete tools for teachers and centers: students, lessons, evaluations and certificates.

🤝 A safe community
• Educational Quran content only — report any content or block any user.
• Private messages and instant notifications.
• Arabic and English, with a dark mode.

Completely free, with no ads.
Recite. Share. Learn. Connect.
```

---

## 3. Graphics

| Asset | Size | File |
|---|---|---|
| App icon | 512 × 512 PNG (full square — Play rounds it) | `store/icon-512.png` |
| Feature graphic | 1024 × 500 | `store/feature-graphic-1024x500.png` (AR) · `store/feature-graphic-en-1024x500.png` (EN) |
| Phone screenshots | 1080 × 1920 (9:16), 7 images | `store/phone/01…07.png` |
| 7" tablet screenshots | 1200 × 1920 | `store/tablet-7/01…07.png` |
| 10" tablet screenshots | 1600 × 2560 | `store/tablet-10/01…07.png` |

Raw full-resolution app screenshots come from the CI job `play-shots` (add `[play]` to a commit message).

---

## 4. Play Console policy forms

### App content
- **Privacy policy:** https://tilawaspace.com/privacy
- **Ads:** No, the app does not contain ads.
- **App access:** Most features work without an account. For review, provide a test account
  (Login → email + password) so reviewers can post, comment and send messages.
- **Content rating (IARC):** Reference / Education. Users can interact and share content (user-generated content,
  moderated, with report and block). No violence, sexual content, gambling or drugs. Expected rating: **Everyone / PEGI 3**
  (UGC adds "Users Interact").
- **Target audience:** 13–15, 16–17, 18+. Do **not** select under-13 age groups: the kids' section is a tool managed
  by the parent from the parent's own account (children have no login, profile or messaging), so the app is not
  designed for children and does not join the Families program. If Play asks whether the app could appeal to children,
  answer honestly; the app has no ads and shares no data with third parties, which keeps it compliant either way.
- **News app:** No. **COVID-19:** No. **Government app:** No. **Financial features:** No (the zakat calculator only calculates).
- **Health:** No.

### Data safety
Data is encrypted in transit (HTTPS). Users can request deletion (in app: Settings → Security → Delete account;
web: https://tilawaspace.com/delete-account). No data is sold or shared with third parties for advertising.

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Name, email address, user IDs (username) | Yes | No | Account management, app functionality | Required for an account |
| Approximate & precise location | Yes (used on device for prayer times/Qibla; city may be saved to the profile if the user chooses) | No | App functionality | Optional |
| Photos and videos (posts, avatar, cover) | Yes | No | App functionality | Optional |
| Audio (voice recordings of recitations) | Yes | No | App functionality | Optional |
| Messages (in-app private messages) | Yes | No | App functionality | Optional |
| Other user-generated content (posts, comments) | Yes | No | App functionality | Optional |
| App interactions (likes, follows) | Yes | No | App functionality | — |
| Device or other IDs (push notification token) | Yes | No | App functionality (notifications) | Optional |
| Crash logs / diagnostics | No | — | — | — |

Third-party SDKs: Firebase Cloud Messaging (notification delivery) and Google Sign-In (optional login).

### Permissions declarations
- **Foreground service — media playback** (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`): plays Quran recitation the user
  started, continuing when the app is in the background or the screen is off, with media controls in the notification.
  Upload a short screen recording: open a surah → play → go home → the media notification shows the surah and controls.
- **Exact alarms** (`SCHEDULE_EXACT_ALARM`): the adhan alert must fire exactly at each prayer time. On Android 14+ the
  user grants it; without it the app falls back to inexact alarms. (`USE_EXACT_ALARM` is not used.)
- **Location** (foreground only, coarse/fine): prayer times and Qibla for the user's location; asked only when the user taps
  "Locate me". No background location.
- **Microphone** (`RECORD_AUDIO`): recording a recitation, only when the user taps record.
- **Notifications** (`POST_NOTIFICATIONS`): adhan alerts and social notifications; the user can turn them off.

### User-generated content requirements (all in place)
- Terms of use accepted on first launch (intro screen) and at sign-up.
- Report posts, comments and users; block users; moderation by the team.
- Account deletion in the app and on the web.

---

## 5. First release checklist

1. Add the four `ANDROID_KEYSTORE_*` secrets (and optionally `GOOGLE_SERVICES_JSON`, see `FIREBASE_SETUP.md`).
2. Run **Mobile apps** (push to `main` or *Run workflow*) and download the `tilawaspace-android-…` artifact → `androidApp-release.aab`.
3. Play Console → Create app (name above, Arabic default, App, Free).
4. Fill the store listing, graphics and the forms in section 4.
5. Test and release → **Internal testing** → upload the `.aab` → release notes:
   - ar: `الإصدار الأول من مجتمع تلاوة: شارك تلاوتك، المصحف الكامل، مواقيت الصلاة والأذان، القبلة، الأذكار، حاسبة الزكاة، والمعلمون.`
   - en: `First release of TilawaSpace: share your recitation, the full Quran, prayer times with adhan, Qibla, azkar, zakat calculator and teachers.`
6. New personal developer accounts: run a **closed test with at least 12 testers for 14 days**, then apply for production.
7. After the first upload: add the App-signing SHA-1/SHA-256 to Firebase (Google sign-in).
