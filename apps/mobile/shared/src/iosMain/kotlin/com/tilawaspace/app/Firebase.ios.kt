package com.tilawaspace.app

import com.tilawaspace.app.data.DeepLinks
import com.tilawaspace.app.data.Push

/** Implemented in Swift (iosApp/iOSApp.swift) with Firebase Messaging and Google Sign-In. */
interface IosServices {
    fun requestPush()
    /** Shows Google sign-in; the result comes back through [IosBridge.googleResult]. */
    fun googleSignIn()
    fun googleSignOut()
}

/**
 * Connects the Swift side to the shared code. Swift sets [services] at launch when
 * GoogleService-Info.plist is present, and reports tokens, sign-in results and notification taps.
 */
object IosBridge {
    var services: IosServices? = null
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

    internal fun startGoogle(cb: (String?, String?) -> Unit) {
        val s = services ?: run { cb(null, "Google sign-in is not set up yet"); return }
        pendingGoogle = cb
        s.googleSignIn()
    }
}

actual object PushPlatform {
    actual val name: String = "IOS"
    actual fun requestToken() { IosBridge.services?.requestPush() }
}

actual object GoogleAuth {
    actual val available: Boolean get() = IosBridge.services != null
    actual fun signIn(onResult: (idToken: String?, error: String?) -> Unit) = IosBridge.startGoogle(onResult)
    actual fun signOut() { IosBridge.services?.googleSignOut() }
}
