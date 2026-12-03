package com.tilawaspace.app

import android.app.PendingIntent
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import kotlinx.coroutines.tasks.await
import java.net.URL

/**
 * Push notifications from the TilawaSpace server (Firebase Cloud Messaging).
 * In the background Android shows them by itself; while the app is open we show them here.
 * Tapping one opens its link inside the app.
 */
class PushService : FirebaseMessagingService() {

    companion object {
        suspend fun currentToken(): Result<String> = runCatching { FirebaseMessaging.getInstance().token.await() }
    }

    override fun onNewToken(token: String) {
        // The site re-registers the token on its next visit (syncPush), so nothing to store here.
    }

    override fun onMessageReceived(message: RemoteMessage) {
        if (FirebaseApp.getApps(this).isEmpty()) return
        val data = message.data
        val title = message.notification?.title ?: data["title"] ?: return
        val body = message.notification?.body ?: data["body"] ?: ""
        val link = data["link"] ?: "/"
        val open = Intent(this, MainActivity::class.java).apply {
            putExtra("link", link)
            addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val pending = PendingIntent.getActivity(this, link.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val builder = NotificationCompat.Builder(this, "default")
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(ContextCompat.getColor(this, R.color.brand))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pending)
        (message.notification?.imageUrl?.toString() ?: data["image"])?.let { url -> loadImage(url)?.let { builder.setLargeIcon(it) } }
        try {
            NotificationManagerCompat.from(this).notify(data["tag"]?.hashCode() ?: System.currentTimeMillis().toInt(), builder.build())
        } catch (_: SecurityException) {
            // Notifications not allowed on this device.
        }
    }

    private fun loadImage(url: String): Bitmap? = try {
        if (!url.startsWith("https://")) null else URL(url).openStream().use { BitmapFactory.decodeStream(it) }
    } catch (_: Exception) { null }
}
