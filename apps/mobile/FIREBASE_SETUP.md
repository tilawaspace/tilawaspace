# Push notifications & Google sign-in — what to add

The code is in place on the server, Android and iPhone. Nothing is sent and the Google button stays
hidden until these files/keys exist, so the apps keep working without them.

Firebase project already used by the website: **tilawaspace-2cd4f** (server `FIREBASE_PROJECT_ID`).

## 1. Android
1. Firebase console → Project settings → *Add app* → Android, package **`com.tilawaspace.app`**.
2. Add the **SHA-1 and SHA-256** fingerprints of the release keystore (and your debug keystore):
   `keytool -list -v -keystore tilawaspace-release.jks -alias <alias>`
   (Google sign-in fails with "developer error" without them.)
3. Download **google-services.json**:
   - local builds: put it at `apps/mobile/androidApp/google-services.json`
   - CI / website APK: GitHub secret **`GOOGLE_SERVICES_JSON`** = `base64 -w0 google-services.json`

## 2. iPhone
1. Firebase console → *Add app* → iOS, bundle id **`com.tilawaspace.app`**.
2. Download **GoogleService-Info.plist**:
   - local: `apps/mobile/iosApp/iosApp/GoogleService-Info.plist`
   - CI: GitHub secret **`GOOGLE_SERVICE_INFO_PLIST`** = `base64 -i GoogleService-Info.plist`
   The build copies its `REVERSED_CLIENT_ID` into the app's URL schemes automatically (Google sign-in needs it).
3. Apple Developer → Keys → create an **APNs key (.p8)** → Firebase → Project settings → Cloud Messaging →
   *Apple app configuration* → upload it (Key ID + Team ID).
4. In Xcode the app has the Push Notifications entitlement (`iosApp.entitlements`); for App Store builds
   enable *Push Notifications* on the App ID in the Apple Developer portal.

## 3. Firebase Authentication
Firebase console → Authentication → Sign-in method → enable **Google** (already on if the website's
Google login works).

## 4. Server (sends the pushes)
Firebase → Project settings → Service accounts → *Generate new private key* → set on the server:
- `FIREBASE_SERVICE_ACCOUNT` = the JSON (raw or base64)
- `FIREBASE_PROJECT_ID=tilawaspace-2cd4f`

## How it works
- After sign-in the app asks for notification permission, gets its FCM token and registers it
  (`POST /api/v1/push/devices`, platform ANDROID / IOS). Sign-out removes it.
- Every in-app notification (likes, comments, follows, messages, reviews, lessons…) is also pushed;
  tapping it opens the matching screen (the push carries the link, e.g. `/p/<id>`, `/messages/<id>`).
- Google sign-in: Google account → Firebase Auth → Firebase ID token → `POST /api/v1/auth/google`
  (first time: choose a username → `/auth/google/complete`).
- Live updates while the app is open come from `/api/v1/realtime` (no Firebase needed): counters,
  comments, new posts, notifications, messages and read receipts.
