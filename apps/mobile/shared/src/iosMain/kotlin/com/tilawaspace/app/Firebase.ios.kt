package com.tilawaspace.app

import com.tilawaspace.app.data.DeepLinks
import com.tilawaspace.app.data.Push

/** Implemented in Swift (iosApp/iOSApp.swift) with Firebase Messaging and Google Sign-In. */
interface IosServices {
    fun requestPush()
    /** Shows Google sign-in; the result comes back through [IosBridge.googleResult]. */
    fun googleSignIn()
    fun googleSignOut()
    /** Shows Apple's sign-in sheet; the result comes back through [IosBridge.appleResult]. */
    fun appleSignIn()
    /** WidgetCenter.reloadAllTimelines() (WidgetKit is Swift-only). */
    fun reloadWidgets()
}

/**
 * Connects the Swift side to the shared code. Swift sets [services] at launch when
 * GoogleService-Info.plist is present, and reports tokens, sign-in results and notification taps.
 */
object IosBridge {
    var services: IosServices? = null
        set(v) { field = v; v?.reloadWidgets() }
    /** Firebase is configured (GoogleService-Info.plist present): push and Google sign-in work. */
    var firebaseReady: Boolean = false
    private var pendingGoogle: ((String?, String?) -> Unit)? = null

    /** Firebase gave this iPhone's FCM token. */
    fun onPushToken(token: String) = Push.onNewToken(token)

    /** A notification was tapped. */
    fun openLink(link: String) = DeepLinks.open(link)

    /** Google sign-in finished: a Firebase ID token, or an error (both null = cancelled). */
    fun googleResult(token: String?, error: String?) {
        val cb = pendingGoogle
        pendingGoogle = null
        cb?.invoke(token, error)
    }

    private var pendingApple: ((AppleCredential?, String?) -> Unit)? = null

    /** Sign in with Apple finished: identity token + one-time code (+ name on the first sign-in), or an error (all null = cancelled). */
    fun appleResult(idToken: String?, authorizationCode: String?, fullName: String?, error: String?) {
        val cb = pendingApple
        pendingApple = null
        cb?.invoke(idToken?.let { AppleCredential(it, authorizationCode, fullName) }, error)
    }

    internal fun startApple(cb: (AppleCredential?, String?) -> Unit) {
        val s = services ?: run { cb(null, "Sign in with Apple is not available"); return }
        pendingApple = cb
        s.appleSignIn()
    }

    internal fun startGoogle(cb: (String?, String?) -> Unit) {
        val s = services ?: run { cb(null, "Google sign-in is not set up yet"); return }
        pendingGoogle = cb
        s.googleSignIn()
    }
}

actual object PushPlatform {
    actual val name: String = "IOS"
    actual fun requestToken() { if (IosBridge.firebaseReady) IosBridge.services?.requestPush() }
}

actual object GoogleAuth {
    actual val available: Boolean get() = IosBridge.firebaseReady && IosBridge.services != null
    actual fun signIn(onResult: (idToken: String?, error: String?) -> Unit) = IosBridge.startGoogle(onResult)
    actual fun signOut() { IosBridge.services?.googleSignOut() }
}

actual object AppleAuth {
    actual val available: Boolean get() = IosBridge.services != null
    actual fun signIn(onResult: (AppleCredential?, String?) -> Unit) = IosBridge.startApple(onResult)
}

actual object TasbihStore {
    private const val GROUP = "group.com.tilawaspace.app"
    actual fun read(): String? = platform.Foundation.NSUserDefaults(suiteName = GROUP).stringForKey("tasbih")
    actual fun write(json: String) {
        platform.Foundation.NSUserDefaults(suiteName = GROUP).setObject(json, forKey = "tasbih")
        IosBridge.services?.reloadWidgets()
    }
}

@androidx.compose.runtime.Composable
actual fun KeepScreenOn() {
    androidx.compose.runtime.DisposableEffect(Unit) {
        platform.UIKit.UIApplication.sharedApplication.idleTimerDisabled = true
        onDispose { platform.UIKit.UIApplication.sharedApplication.idleTimerDisabled = false }
    }
}

/** Widget data goes to the App Group shared with the widget extension (iosApp/iosWidget). */
actual object Widgets {
    private const val GROUP = "group.com.tilawaspace.app"
    actual fun savePrayerTimes(json: String) = save("prayer", json)
    actual fun saveAzkar(json: String) = save("azkar", json)
    private fun save(key: String, json: String) {
        platform.Foundation.NSUserDefaults(suiteName = GROUP).setObject(json, forKey = key)
        IosBridge.services?.reloadWidgets()
    }
    actual fun raw(key: String): String? = platform.Foundation.NSUserDefaults(suiteName = GROUP).stringForKey(key)
    actual fun putRaw(key: String, json: String) { platform.Foundation.NSUserDefaults(suiteName = GROUP).setObject(json, forKey = key) }
    actual fun refreshAll() { IosBridge.services?.reloadWidgets() }
}

actual fun isTv(): Boolean = false
