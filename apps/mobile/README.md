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

Next phases: photo/audio/video upload and recording, Google sign-in and push notifications,
Quran reader with background audio, prayer times with automatic adhan alarms, Qibla compass,
teachers, opportunities, search, messages, recitation reviews, kids mode, teacher workspace.

## Build

- Android: `./gradlew :androidApp:assembleDebug` (Android Studio with the KMP plugin, or CI)
- iPhone (on a Mac): `cd iosApp && xcodegen generate && open iosApp.xcodeproj`
- Shared code only (no Android SDK): `./gradlew -PnoAndroid :shared:desktopTest`

CI: `.github/workflows/mobile.yml` builds the APK/AAB on every change and the iPhone app on demand.
