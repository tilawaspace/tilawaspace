# TilawaSpace mobile apps (Kotlin Multiplatform)

One codebase, two native apps: **Android** and **iPhone**. The screens are written once in
**Compose Multiplatform** (`shared/src/commonMain`) and run natively on both; platform code lives in
`androidMain` / `iosMain`. The apps talk to the same API as the website (`https://tilawaspace.com/api/v1`).

```
shared/      shared code: data (Ktor + kotlinx.serialization), state, screens, theme, strings (ar/en)
androidApp/  Android app (Kotlin) — MainActivity hosts App()
iosApp/      iPhone app (SwiftUI shell) — ContentView hosts MainViewController(); project.yml for XcodeGen
```

## Phase 1 (this version)

Sign in · create account · email verification · home feed (ranked "for you" + following) with
paging and pull-to-refresh · post page with comments · like / save / share · recitation audio ·
new post (text, type, visibility) · profiles with follow · notifications (paging, mark read, delete)
· settings (Arabic/English with right-to-left, light/dark theme) · remembered sign-in.

## Phase 2

- **Quran reader** (`QuranScreens.kt`): 114 surahs with search and "continue reading", Madinah Mushaf
  text (Amiri), adjustable size, ayah-by-ayah recitation by 7 reciters (same sources as the website,
  with a fallback source), basmala, follows the reciting ayah, mini player across the app, keeps
  playing in the background (Android foreground service · iOS `UIBackgroundModes: audio`).
- **Prayer times** (`PrayerScreens.kt`, `data/Prayer.kt`): city list or phone location, Asr
  calculation, next prayer countdown, **adhan alerts while the app is closed** — 10 days ahead,
  refreshed each time the app opens (Android `AlarmManager` + re-armed after reboot · iOS local
  notifications).
- **Qibla compass**: true-north heading (rotation sensor + magnetic declination · CoreLocation).
- **Posting media**: photo (re-encoded to upright JPEG), audio file, or in-app recording (AAC/m4a);
  recitation posts with surah and ayah range and evaluations.
- **Live counters**: likes/comments/evaluations of posts on screen refresh every 15 s.
- Bottom tabs: Home · Quran · Post · Prayer · Profile (notifications bell on Home).
- Launch routes for testing: Android `am start … --es open quran|prayer|surah:36|qibla|compose`,
  iOS `simctl launch … -open <route>`.

Next: Google sign-in and push notifications (need Firebase config), video, teachers, opportunities,
search, messages, recitation reviews, kids mode, teacher workspace.

## Build

- Android: `./gradlew :androidApp:assembleDebug` (Android Studio with the KMP plugin, or CI)
- iPhone (on a Mac): `cd iosApp && xcodegen generate && open iosApp.xcodeproj`
- Shared code only (no Android SDK): `./gradlew -PnoAndroid :shared:desktopTest`

CI: `.github/workflows/mobile.yml` builds the APK/AAB on every change and the iPhone app on demand.

## iPhone releases (TestFlight)

`.github/workflows/ios-release.yml` builds, signs and uploads the iPhone app to App Store Connect / TestFlight.
It never submits for review or releases publicly — that stays a manual click in App Store Connect.

- Push to `main` with changes under `apps/mobile/` → new TestFlight build of the version in `ios-version.properties`.
- New version: change `iosVersionName` in `ios-version.properties`, or push a tag: `git tag v1.0.1 && git push origin v1.0.1`.
- Build numbers are picked automatically (always higher than the last upload).
- Skip one push: put `[skip ios]` in the commit message.
- Secrets needed: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (App Store Connect API key, Admin role), `APPLE_TEAM_ID`.
