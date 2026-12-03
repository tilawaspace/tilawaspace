package com.tilawaspace.app

import android.Manifest
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import org.json.JSONObject

/**
 * Methods the website can call as `window.TilawaAndroid.*` when it runs inside the app.
 * Results of asynchronous calls come back through `window.__tilawaNative.resolve(id, value, error)`.
 * Only pages of our own site get answers.
 */
class WebBridge(private val activity: MainActivity) {

    private var pendingNotificationCallback: String? = null

    private fun onMain(block: () -> Unit) = activity.runOnUiThread(block)

    /** Runs [block] only when the current page belongs to tilawaspace.com. */
    private fun ownSite(block: () -> Unit) = onMain {
        if (activity.isOwnSite(android.net.Uri.parse(activity.web.url ?: ""))) block()
    }

    fun resolve(id: String, value: Any?, error: String? = null) = onMain {
        val v = when (value) {
            null -> "null"
            is String -> JSONObject.quote(value)
            is Boolean, is Number -> value.toString()
            else -> JSONObject.quote(value.toString())
        }
        val e = if (error == null) "null" else JSONObject.quote(error)
        activity.web.evaluateJavascript("window.__tilawaNative && window.__tilawaNative.resolve(${JSONObject.quote(id)}, $v, $e)", null)
    }

    /** The page finished loading: tell it which native features are available. */
    fun onPageReady() {
        activity.web.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('tilawa-native-ready'))", null,
        )
    }

    @JavascriptInterface
    fun appVersion(): String = BuildConfig.VERSION_NAME

    @JavascriptInterface
    fun features(): String = JSONObject()
        .put("googleSignIn", BuildConfig.HAS_FIREBASE)
        .put("push", BuildConfig.HAS_FIREBASE)
        .put("share", true)
        .toString()

    /** Native share sheet (navigator.share is not available in Android WebView). */
    @JavascriptInterface
    fun share(title: String?, text: String?, url: String?) = ownSite {
        val body = listOfNotNull(text?.takeIf { it.isNotBlank() }, url?.takeIf { it.isNotBlank() }).joinToString("\n")
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, body)
            if (!title.isNullOrBlank()) putExtra(Intent.EXTRA_SUBJECT, title)
        }
        activity.startActivity(Intent.createChooser(send, activity.getString(R.string.share_via)))
    }

    /** Opens a link outside the app (browser, WhatsApp, phone…). */
    @JavascriptInterface
    fun openExternal(url: String) = ownSite { activity.openOutside(android.net.Uri.parse(url)) }

    /** The site switched between light and dark: match the status bar. */
    @JavascriptInterface
    fun setTheme(dark: Boolean, background: String?) = onMain {
        val color = try { Color.parseColor(background ?: "") } catch (_: Exception) { if (dark) Color.parseColor("#18221E") else Color.WHITE }
        activity.applySiteTheme(dark, color)
    }

    /** Google account chooser → Firebase ID token for the site's /auth/google. */
    @JavascriptInterface
    fun googleSignIn(callbackId: String) = ownSite {
        if (!BuildConfig.HAS_FIREBASE) { resolve(callbackId, null, "unavailable"); return@ownSite }
        activity.lifecycleScope.launch {
            val result = GoogleAuth.idToken(activity)
            result.fold({ resolve(callbackId, it) }, { resolve(callbackId, null, it.message ?: "failed") })
        }
    }

    /** "granted" | "denied" | "default" — like the web Notification.permission. */
    @JavascriptInterface
    fun notificationPermission(): String = when {
        NotificationManagerCompat.from(activity).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || activity.hasPermission(Manifest.permission.POST_NOTIFICATIONS)) -> "granted"
        Build.VERSION.SDK_INT >= 33 && activity.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) -> "denied"
        else -> "default"
    }

    /** Ask for notification permission (Android 13+), answering "granted" or "denied". */
    @JavascriptInterface
    fun requestNotifications(callbackId: String) = ownSite {
        if (Build.VERSION.SDK_INT < 33 || activity.hasPermission(Manifest.permission.POST_NOTIFICATIONS)) {
            resolve(callbackId, if (NotificationManagerCompat.from(activity).areNotificationsEnabled()) "granted" else "denied")
            return@ownSite
        }
        pendingNotificationCallback = callbackId
        activity.notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
    }

    fun onNotificationPermission(granted: Boolean) {
        val id = pendingNotificationCallback ?: return
        pendingNotificationCallback = null
        resolve(id, if (granted) "granted" else "denied")
    }

    /** This device's push token (Firebase Cloud Messaging), registered by the site with /push/devices. */
    @JavascriptInterface
    fun pushToken(callbackId: String) = ownSite {
        if (!BuildConfig.HAS_FIREBASE) { resolve(callbackId, null, "unavailable"); return@ownSite }
        activity.lifecycleScope.launch {
            PushService.currentToken().fold({ resolve(callbackId, it) }, { resolve(callbackId, null, it.message ?: "failed") })
        }
    }
}
