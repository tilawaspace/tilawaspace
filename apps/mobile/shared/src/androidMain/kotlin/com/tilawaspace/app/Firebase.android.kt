package com.tilawaspace.app

import com.tilawaspace.app.data.userMessage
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
    actual val name: String = "ANDROID"

    actual fun requestToken() {
        val ctx = AndroidPlatform.context
        if (!firebaseReady(ctx)) return
        PrayerAlarms.requestPermission() // Android 13+: permission to show notifications
        runCatching { FirebaseMessaging.getInstance().token.addOnSuccessListener { Push.onNewToken(it) } }
    }
}

/** Receives pushes and token refreshes from Firebase Cloud Messaging. */
class TilawaMessagingService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = applicationContext
        Push.onNewToken(token)
    }

    /** In the background Android shows the notification itself; in the foreground we show it here. */
    override fun onMessageReceived(message: RemoteMessage) {
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = applicationContext
        val title = message.notification?.title ?: message.data["title"] ?: return
        val body = message.notification?.body ?: message.data["body"] ?: ""
        AndroidPlatform.ensurePushChannel(this)
        val open = packageManager.getLaunchIntentForPackage(packageName)?.apply {
            putExtra("link", message.data["link"])
            addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val id = (message.data["tag"] ?: message.messageId ?: title).hashCode()
        val pi = open?.let { PendingIntent.getActivity(this, id, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
        val n = NotificationCompat.Builder(this, "default")
            .setSmallIcon(AndroidPlatform.notificationIcon(this))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        runCatching { getSystemService(NotificationManager::class.java).notify(id, n) }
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

    /** Google sign-in in a secure browser tab (Firebase), used when the native sheet can't be used. */
    private fun browserSignIn(act: android.app.Activity, onResult: (String?, String?) -> Unit, cause: Throwable?) {
        MainScope().launch {
            try {
                val auth = FirebaseAuth.getInstance()
                val provider = com.google.firebase.auth.OAuthProvider.newBuilder("google.com").addCustomParameter("prompt", "select_account").build()
                val result = auth.pendingAuthResult?.await() ?: auth.startActivityForSignInWithProvider(act, provider).await()
                val token = result.user?.getIdToken(true)?.await()?.token
                onResult(token, if (token == null) failText(cause) else null)
            } catch (e: Exception) {
                android.util.Log.w("GoogleAuth", "Browser sign-in failed (${e::class.simpleName}): ${e.message}")
                val cancelled = e::class.simpleName.orEmpty().contains("WebException") && (e.message ?: "").contains("cancel", true)
                onResult(null, if (cancelled) null else failText(e))
            }
        }
    }

    actual fun signIn(onResult: (idToken: String?, error: String?) -> Unit) {
        val act = AndroidPlatform.activity?.get()
        val clientId = act?.let { webClientId(it) }
        if (act == null || clientId == null) { onResult(null, if (com.tilawaspace.app.data.AppState.lang.value != "en") "تسجيل الدخول بـ Google غير متاح حاليًا." else "Google sign-in isn't available right now."); return }
        MainScope().launch {
            try {
                val request = GetCredentialRequest.Builder()
                    .addCredentialOption(GetSignInWithGoogleOption.Builder(clientId).build())
                    .build()
                val cred = CredentialManager.create(act).getCredential(act, request).credential
                if (cred !is CustomCredential || cred.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                    onResult(null, if (com.tilawaspace.app.data.AppState.lang.value != "en") "تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى." else "Couldn't sign in with Google. Please try again."); return@launch
                }
                val google = GoogleIdTokenCredential.createFrom(cred.data)
                // The API accepts Firebase ID tokens: sign in to Firebase with the Google token first.
                val user = FirebaseAuth.getInstance().signInWithCredential(GoogleAuthProvider.getCredential(google.idToken, null)).await().user
                val token = user?.getIdToken(true)?.await()?.token
                onResult(token, if (token == null) (if (com.tilawaspace.app.data.AppState.lang.value != "en") "تعذّر تسجيل الدخول بـ Google. حاول مرة أخرى." else "Couldn't sign in with Google. Please try again.") else null)
            } catch (e: GetCredentialCancellationException) {
                onResult(null, null)
            } catch (e: Exception) {
                // The native sheet fails when Google doesn't know this install's signing key
                // (e.g. the Play-signed build before its SHA-1 reaches Google). Fall back to the
                // browser sign-in, which doesn't depend on the app's signing certificate.
                android.util.Log.w("GoogleAuth", "Credential Manager failed (${e::class.simpleName}): ${e.message}")
                browserSignIn(act, onResult, e)
            }
        }
    }

    actual fun signOut() {
        if (firebaseReady(AndroidPlatform.context)) runCatching { FirebaseAuth.getInstance().signOut() }
    }
}
