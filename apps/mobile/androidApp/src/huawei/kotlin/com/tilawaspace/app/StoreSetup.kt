package com.tilawaspace.app

import android.content.Context
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.huawei.hms.aaid.HmsInstanceId
import com.huawei.hms.push.HmsMessageService
import com.huawei.hms.push.RemoteMessage
import com.tilawaspace.app.data.Push

/**
 * AppGallery build: on Huawei phones without Google services, notifications come from Huawei Push Kit.
 * The token is registered with the API as provider HMS (the server sends through Push Kit).
 */
object StoreSetup {
    fun install(ctx: Context) {
        com.tilawaspace.app.data.AppState.isHuaweiBuild = true
        HmsBridge.requestToken = { c ->
            Thread {
                runCatching {
                    // Returns the token here, or later through TilawaHmsService.onNewToken (older EMUI).
                    val token = HmsInstanceId.getInstance(c.applicationContext).getToken(BuildConfig.HMS_APP_ID, "HCM")
                    if (!token.isNullOrBlank()) Handler(Looper.getMainLooper()).post { Push.onNewToken(token) }
                }.onFailure { android.util.Log.w("TilawaHms", "token: ${it.message}") }
            }.start()
        }
    }
}

/** Receives Huawei Push Kit tokens and data messages (notification messages are shown by the system). */
class TilawaHmsService : HmsMessageService() {
    override fun onNewToken(token: String?, bundle: Bundle?) = newToken(token)
    @Deprecated("Older Push Kit versions") override fun onNewToken(token: String?) = newToken(token)

    private fun newToken(token: String?) {
        if (token.isNullOrBlank()) return
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = applicationContext
        StoreSetup.install(applicationContext)
        Handler(Looper.getMainLooper()).post { Push.onNewToken(token) }
    }

    override fun onMessageReceived(message: RemoteMessage?) {
        val m = message ?: return
        val data = runCatching { org.json.JSONObject(m.data ?: "{}") }.getOrNull()
        val title = m.notification?.title ?: data?.optString("title")?.takeIf { it.isNotBlank() } ?: return
        val body = m.notification?.body ?: data?.optString("body").orEmpty()
        showPushNotification(this, title, body, data?.optString("link")?.takeIf { it.isNotBlank() }, data?.optString("tag")?.takeIf { it.isNotBlank() })
    }
}
