# TilawaSpace Android app (Kotlin)

The full TilawaSpace website in a native Android app: every feature of the site works in the
app, and native code adds what a web page alone cannot do well on Android.

| Feature | How |
| --- | --- |
| Everything on the site (feed, recitations, reviews, Quran reader, prayer times, Qibla, kids, workspace, messages…) | The site itself, kept signed in |
| Google sign-in | Native account chooser (Credential Manager) → Firebase ID token → the site's `/auth/google` |
| Push notifications | Firebase Cloud Messaging; the site registers the phone as an `ANDROID` device |
| Posting photos, videos, audio | File chooser with gallery, files and the camera |
| Recording recitations | Microphone permission for the page's recorder |
| Prayer times / Qibla from the exact location | Location permission; the compass sensors work as on the web |
| Adhan and Quran audio | Can start without a first tap; keeps playing in the background |
| Downloading a post's image, audio or video | Android download manager → Downloads/TilawaSpace |
| Sharing | Native share sheet |
| tilawaspace.com links | Open in the app (App Links); other sites open in a browser tab |
| Notification taps | Open the right page in the app |
| Splash screen, offline screen, pull to refresh, back button, full-screen video, light/dark status bar | Native |

## Build

GitHub Actions (`.github/workflows/android.yml`) builds an APK and an AAB on every change under
`apps/android/`, or by hand from the Actions tab. Download them from the run's artifacts.

Locally: Android Studio (open `apps/android`) or `./gradlew assembleRelease` with the Android SDK.

## Turning on push notifications and Google sign-in

1. Firebase console → the TilawaSpace project → Add app → Android, package `com.tilawaspace.app`.
2. Add the SHA-1 and SHA-256 of the signing key (printed by the workflow) to that Android app.
3. Download `google-services.json`, then add it as the repository secret `GOOGLE_SERVICES_JSON`
   (base64: `base64 -w0 google-services.json`).
4. Re-run the workflow.

## Release signing (needed for Google Play)

Create a keystore once and keep it safe (losing it means you cannot update the app):

```
keytool -genkeypair -v -keystore tilawaspace.jks -alias tilawaspace -keyalg RSA -keysize 2048 -validity 10000
```

Add the secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 tilawaspace.jks`), `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

## App Links (open tilawaspace.com links in the app)

Set `ANDROID_CERT_SHA256` on the server to the signing certificate's SHA-256 (printed by the
workflow); the API then serves `/.well-known/assetlinks.json`.

## Download from the website

Run the workflow with **publish** checked: the APK is copied to `/downloads/tilawaspace.apk` and the
site is rebuilt. Then set `https://tilawaspace.com/downloads/tilawaspace.apk` in
Admin › Settings › Android APK.
