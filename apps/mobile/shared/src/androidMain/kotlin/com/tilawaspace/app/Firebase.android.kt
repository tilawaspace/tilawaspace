package com.tilawaspace.app

import com.tilawaspace.app.data.userMessage
import com.tilawaspace.app.data.claimGoogleHandoff
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Push
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

/** True once androidApp/google-services.json was added (the Google Services plugin then sets Firebase up). */
private fun firebaseReady(ctx: Context) = runCatching { FirebaseApp.getApps(ctx).isNotEmpty() }.getOrDefault(false)

/** Channel used by pushed notifications ("default", as the API sends them). */
fun AndroidPlatform.ensurePushChannel(ctx: Context) {
    if (Build.VERSION.SDK_INT < 26) return
    val nm = ctx.getSystemService(NotificationManager::class.java)
    if (nm.getNotificationChannel("default") != null) return
    val ar = runCatching { AppState.lang.value == "ar" }.getOrDefault(true)
    nm.createNotificationChannel(NotificationChannel("default", if (ar) "الإشعارات" else "Notifications", NotificationManager.IMPORTANCE_HIGH))
}

actual object PushPlatform {
    /** "HUAWEI" when this phone gets its notifications from Huawei Push Kit (no Google services). */
    actual val name: String get() = if (usesHms()) "HUAWEI" else "ANDROID"

    /**
     * Google Play services present → Firebase (FCM). Otherwise, in the AppGallery build, Huawei Push Kit
     * (HMS) — set up by [HmsBridge] at start. Phones with both use FCM.
     */
    fun usesHms(): Boolean = HmsBridge.requestToken != null && !gmsAvailable(AndroidPlatform.context)

    actual fun requestToken() {
        val ctx = AndroidPlatform.context
        PrayerAlarms.requestPermission() // Android 13+: permission to show notifications
        if (usesHms()) { runCatching { HmsBridge.requestToken?.invoke(ctx) }; return }
        if (!firebaseReady(ctx)) return
        runCatching { FirebaseMessaging.getInstance().token.addOnSuccessListener { Push.onNewToken(it) } }
    }
}

/** Is Google Play services usable on this phone (not on Huawei phones sold without it)? */
fun gmsAvailable(ctx: Context): Boolean = runCatching {
    com.google.android.gms.common.GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(ctx) == com.google.android.gms.common.ConnectionResult.SUCCESS
}.getOrDefault(false)

/**
 * Huawei Push Kit hook. Only the AppGallery build (androidApp "huawei" flavor) sets it, so the Google Play
 * build carries no Huawei code. The flavor's HmsMessageService calls [Push.onNewToken] and [showPushNotification].
 */
object HmsBridge {
    /** Fetch the HMS token (in the background) and hand it to Push.onNewToken. */
    var requestToken: ((Context) -> Unit)? = null
}

/** A notification for a push received while the app is open (FCM or HMS). */
fun showPushNotification(ctx: Context, title: String, body: String, link: String?, tag: String?) {
    if (!AndroidPlatform.isReady()) AndroidPlatform.context = ctx.applicationContext
    AndroidPlatform.ensurePushChannel(ctx)
    val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.apply {
        putExtra("link", link)
        addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val id = (tag ?: title).hashCode()
    val pi = open?.let { PendingIntent.getActivity(ctx, id, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
    val n = NotificationCompat.Builder(ctx, "default")
        .setSmallIcon(AndroidPlatform.notificationIcon(ctx))
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(pi)
        .build()
    runCatching { ctx.getSystemService(NotificationManager::class.java).notify(id, n) }
}

/** Receives pushes and token refreshes from Firebase Cloud Messaging. */
class TilawaMessagingService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = applicationContext
        Push.onNewToken(token)
    }

    /** In the background Android shows the notification itself; in the foreground we show it here. */
    override fun onMessageReceived(message: RemoteMessage) {
        val title = message.notification?.title ?: message.data["title"] ?: return
        val body = message.notification?.body ?: message.data["body"] ?: ""
        showPushNotification(this, title, body, message.data["link"], message.data["tag"] ?: message.messageId)
    }
}

actual object GoogleAuth {
    /** Web client id generated from google-services.json (R.string.default_web_client_id). */
    private fun webClientId(ctx: Context): String? =
        ctx.resources.getIdentifier("default_web_client_id", "string", ctx.packageName).takeIf { it != 0 }?.let { ctx.getString(it) }

    actual val available: Boolean
        get() = runCatching { firebaseReady(AndroidPlatform.context) && webClientId(AndroidPlatform.context) != null }.getOrDefault(false)

    private fun failText(e: Throwable?): String {
        val ar = AppState.lang.value != "en"
        val m = e?.userMessage()
        return if (m == null || m.startsWith("حدث خطأ ما") || m.startsWith("Something went wrong"))
            (if (ar) "تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى." else "Couldn't sign in with Google. Please try again.")
        else m
    }

    private var bridgeJob: kotlinx.coroutines.Job? = null
    private const val TAB_REQUEST = 7531
    /** Set after an unfinished native attempt: the next tap goes straight to the website sign-in. */
    private var preferWebsite = false

    /** SHA-1 of the certificate this install is signed with (Play-signed vs. our key). */
    private fun signingSha1(ctx: Context): String = runCatching {
        val pm = ctx.packageManager
        val cert: ByteArray = if (Build.VERSION.SDK_INT >= 28) {
            pm.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_SIGNING_CERTIFICATES).signingInfo!!.apkContentsSigners[0].toByteArray()
        } else {
            @Suppress("DEPRECATION")
            pm.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_SIGNATURES).signatures!![0].toByteArray()
        }
        java.security.MessageDigest.getInstance("SHA-1").digest(cert).joinToString(":") { "%02X".format(it) }
    }.getOrDefault("?")

    /** Short, non-secret diagnostic shown on the website sign-in page: Google's error + this build's key. */
    private fun diagnostic(ctx: Context, e: Throwable?): String {
        val m = e?.message.orEmpty()
        val code = Regex("\\[(\\d+)]").find(m)?.groupValues?.get(1) ?: (e?.let { it::class.simpleName?.take(24) } ?: "-")
        return "$code·${signingSha1(ctx)}"
    }

    /**
     * Google sign-in on the website (tilawaspace.com/app-google), used when the phone's own
     * Google sheet can't sign in — e.g. the Play-signed build isn't recognised by Google yet,
     * which shows the account list and then silently "cancels". The page leaves the token on
     * the server under our challenge; only this app (holding the verifier) can claim it.
     */
    private fun websiteSignIn(act: android.app.Activity, onResult: (String?, String?) -> Unit, cause: Throwable? = null) {
        bridgeJob?.cancel()
        val rnd = ByteArray(32).also { java.security.SecureRandom().nextBytes(it) }
        val b64 = { b: ByteArray -> android.util.Base64.encodeToString(b, android.util.Base64.URL_SAFE or android.util.Base64.NO_PADDING or android.util.Base64.NO_WRAP) }
        val verifier = b64(rnd)
        val challenge = b64(java.security.MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray()))
        val url = "${com.tilawaspace.app.data.SITE}/app-google?c=$challenge&lang=${AppState.lang.value}&d=${android.net.Uri.encode(diagnostic(act, cause))}"
        // Inside the app: a Custom Tab sheet over the app (Google's approved in-app sign-in surface;
        // a WebView is refused by Google). Falls back to the browser when no Custom Tabs browser exists.
        val uri = android.net.Uri.parse(url)
        var inApp = false
        try {
            val h = (act.resources.displayMetrics.heightPixels * 0.9).toInt()
            val tab = androidx.browser.customtabs.CustomTabsIntent.Builder()
                .setShowTitle(true)
                .setUrlBarHidingEnabled(true)
                .setInitialActivityHeightPx(h, androidx.browser.customtabs.CustomTabsIntent.ACTIVITY_HEIGHT_ADJUSTABLE)
                .setToolbarCornerRadiusDp(16)
                .build()
            tab.intent.data = uri
            @Suppress("DEPRECATION")
            act.startActivityForResult(tab.intent, TAB_REQUEST)
            inApp = true
        } catch (e: Exception) {
            try {
                act.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (e2: Exception) {
                onResult(null, failText(e2)); return
            }
        }
        // Back in the app without finishing on the website → stop waiting shortly after.
        var backAt = 0L
        var left = false
        val cb = object : android.app.Application.ActivityLifecycleCallbacks {
            override fun onActivityPaused(a: android.app.Activity) { left = true }
            override fun onActivityResumed(a: android.app.Activity) { if (left) backAt = System.currentTimeMillis() }
            override fun onActivityCreated(a: android.app.Activity, b: android.os.Bundle?) {}
            override fun onActivityStarted(a: android.app.Activity) {}
            override fun onActivityStopped(a: android.app.Activity) {}
            override fun onActivitySaveInstanceState(a: android.app.Activity, b: android.os.Bundle) {}
            override fun onActivityDestroyed(a: android.app.Activity) {}
        }
        act.application.registerActivityLifecycleCallbacks(cb)
        bridgeJob = MainScope().launch {
            try {
                val until = System.currentTimeMillis() + 5 * 60_000
                while (System.currentTimeMillis() < until) {
                    kotlinx.coroutines.delay(1500)
                    val token = runCatching { AppState.api.claimGoogleHandoff(verifier) }.getOrNull()
                    if (token != null) {
                        // Close the sign-in sheet and bring the app back in front.
                        if (inApp) runCatching { act.finishActivity(TAB_REQUEST) }
                        else runCatching { act.startActivity(Intent(act, act.javaClass).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)) }
                        onResult(token, null); return@launch
                    }
                    if (backAt > 0 && System.currentTimeMillis() - backAt > 20_000) break
                }
                onResult(null, null)
            } finally {
                act.application.unregisterActivityLifecycleCallbacks(cb)
            }
        }
    }

    actual fun signIn(onResult: (idToken: String?, error: String?) -> Unit) {
        val act = AndroidPlatform.activity?.get()
        val clientId = act?.let { webClientId(it) }
        if (act == null || clientId == null) { onResult(null, if (com.tilawaspace.app.data.AppState.lang.value != "en") "تسجيل الدخول بـ Google غير متاح حاليًا." else "Google sign-in isn't available right now."); return }
        if (preferWebsite) { preferWebsite = false; websiteSignIn(act, onResult, null); return }
        // Phones without Google Play services (Huawei): Google's own sheet can't exist there.
        if (!gmsAvailable(act)) { websiteSignIn(act, onResult, null); return }
        MainScope().launch {
            try {
                val cm = CredentialManager.create(act)
                // 1) Google's account sheet at the bottom of the app (every Google account on the phone).
                // 2) If the phone has no account to offer it, Google's full sign-in dialog (add an account).
                // 3) Only if Google itself refuses (see below): the website sign-in in an in-app tab.
                val sheet = GetCredentialRequest.Builder()
                    .addCredentialOption(
                        GetGoogleIdOption.Builder()
                            .setServerClientId(clientId)
                            .setFilterByAuthorizedAccounts(false)
                            .setAutoSelectEnabled(false)
                            .build(),
                    ).build()
                val cred = try {
                    cm.getCredential(act, sheet).credential
                } catch (e: NoCredentialException) {
                    android.util.Log.i("GoogleAuth", "No account for the sheet, opening Google's dialog: ${e.message}")
                    cm.getCredential(act, GetCredentialRequest.Builder()
                        .addCredentialOption(GetSignInWithGoogleOption.Builder(clientId).build())
                        .build()).credential
                }
                if (cred !is CustomCredential || cred.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                    onResult(null, if (com.tilawaspace.app.data.AppState.lang.value != "en") "تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى." else "Couldn't sign in with Google. Please try again."); return@launch
                }
                val google = GoogleIdTokenCredential.createFrom(cred.data)
                // The API accepts Firebase ID tokens: sign in to Firebase with the Google token first.
                val user = FirebaseAuth.getInstance().signInWithCredential(GoogleAuthProvider.getCredential(google.idToken, null)).await().user
                val token = user?.getIdToken(true)?.await()?.token
                onResult(token, if (token == null) (if (com.tilawaspace.app.data.AppState.lang.value != "en") "تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى." else "Couldn't sign in with Google. Please try again.") else null)
            } catch (e: GetCredentialCancellationException) {
                // A real "back" from the member says "cancelled by the user"; Google's own
                // failures after an account is chosen (e.g. "[16] Account reauth failed", when
                // it doesn't recognise this build's signing key) arrive as a cancel too.
                val msg = e.message.orEmpty()
                android.util.Log.w("GoogleAuth", "Credential Manager cancel: $msg")
                if (msg.contains("user", true) && !msg.contains("reauth", true)) {
                    // Maybe a real "back", maybe Google failing quietly: never stay silent —
                    // say so, and send the next tap to the website sign-in, which always works.
                    preferWebsite = true
                    val ar = AppState.lang.value != "en"
                    onResult(null, if (ar) "لم يكتمل تسجيل الدخول بـ Google. اضغط الزر مرة أخرى للمتابعة عبر المتصفح." else "Google sign-in didn't finish. Tap the button again to continue in the browser.")
                } else websiteSignIn(act, onResult, e)
            } catch (e: Exception) {
                android.util.Log.w("GoogleAuth", "Credential Manager failed (${e::class.simpleName}): ${e.message}")
                websiteSignIn(act, onResult, e)
            }
        }
    }

    actual fun signOut() {
        if (firebaseReady(AndroidPlatform.context)) runCatching { FirebaseAuth.getInstance().signOut() }
    }
}

actual object AppleAuth {
    actual val available: Boolean = false
    actual fun signIn(onResult: (AppleCredential?, String?) -> Unit) { onResult(null, "Sign in with Apple is only on iPhone") }
}
