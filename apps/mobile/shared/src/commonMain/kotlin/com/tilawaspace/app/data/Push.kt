package com.tilawaspace.app.data

import com.tilawaspace.app.PushPlatform
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.delete
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

const val APP_VERSION = "1.3.0"

/**
 * Push notifications (Firebase Cloud Messaging on Android and iPhone). The phone's token is
 * registered with the API for the signed-in member (POST /push/devices) and removed on sign-out.
 * Works once the Firebase files are added (androidApp/google-services.json,
 * iosApp/iosApp/GoogleService-Info.plist) — until then nothing is sent and nothing breaks.
 */
object Push {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    /** The latest FCM token of this phone (also remembered across launches). */
    var deviceToken: String?
        get() = AppState.pref("push.token")
        private set(v) = AppState.setPref("push.token", v)

    /** Called by the platform code whenever Firebase gives (or refreshes) the token. */
    fun onNewToken(token: String) {
        val changed = token != deviceToken
        deviceToken = token
        if (changed || AppState.pref("push.registered") != AppState.me.value?.id) register()
    }

    /** Ask the platform for a token (it calls [onNewToken]) and register it for the member. */
    fun register() {
        if (!AppState.signedIn) return
        PushPlatform.requestToken()
        val token = deviceToken ?: return
        scope.launch {
            runCatching {
                AppState.api.client.post("push/devices") {
                    AppState.token()?.let { bearerAuth(it) }
                    contentType(ContentType.Application.Json)
                    // Huawei phones without Google services: the token comes from Huawei Push Kit.
                    val platform = PushPlatform.name
                    setBody(body("token" to token, "platform" to platform, "provider" to (if (platform == "HUAWEI") "HMS" else "FCM"), "locale" to AppState.lang.value, "appVersion" to APP_VERSION))
                }.also { if (it.status.value in 200..299) AppState.setPref("push.registered", AppState.me.value?.id) }
            }
        }
    }

    fun unregister(authToken: String) {
        val token = deviceToken ?: return
        AppState.setPref("push.registered", null)
        scope.launch {
            runCatching {
                AppState.api.client.delete("push/devices") {
                    bearerAuth(authToken); contentType(ContentType.Application.Json); setBody(body("token" to token))
                }
            }
        }
    }
}

/**
 * Links opened from a notification tap (e.g. "/p/123", "/messages/abc"). The app navigates to the
 * matching screen as soon as it is on screen.
 */
object DeepLinks {
    private val _pending = MutableStateFlow<String?>(null)
    val pending: StateFlow<String?> = _pending
    fun open(link: String?) { if (!link.isNullOrBlank()) _pending.value = link }
    fun consumed() { _pending.value = null }
}
