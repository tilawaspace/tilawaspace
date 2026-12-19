package com.tilawaspace.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import com.tilawaspace.app.data.DhikrReminder

/**
 * Android: one alarm at a time (the next reminder), re-armed each time it fires and after a restart.
 * The sound is the notification channel's own sound — the recited verse shipped in the app — so it plays
 * with the phone locked, on the notification volume (and stays quiet when the phone is on silent).
 */
actual object DhikrAlarms {
    internal const val PREFS = "dhikr_alarms"
    private const val REQ = 7700

    actual fun apply(on: Boolean, kind: String, everyMin: Int, fromHour: Int, toHour: Int) {
        val ctx = AndroidPlatform.context
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean("on", on).putString("kind", kind).putInt("every", everyMin)
            .putInt("from", fromHour).putInt("to", toHour).apply()
        if (on) PrayerAlarms.requestPermission()
        reschedule(ctx)
    }

    actual fun preview(kind: String) {
        val ctx = AndroidPlatform.context
        runCatching {
            player?.release()
            player = MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                setDataSource(ctx, sound(ctx, kind) ?: return)
                setOnCompletionListener { it.release(); if (player === it) player = null }
                setOnPreparedListener { it.start() }
                prepareAsync()
            }
        }
    }
    private var player: MediaPlayer? = null

    private fun pending(ctx: Context, flag: Int): PendingIntent? =
        PendingIntent.getBroadcast(ctx, REQ, Intent(ctx, DhikrReceiver::class.java).setAction("com.tilawaspace.DHIKR"), flag or PendingIntent.FLAG_IMMUTABLE)

    /** Arm the next reminder (or cancel when off). */
    internal fun reschedule(ctx: Context) {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        pending(ctx, PendingIntent.FLAG_NO_CREATE)?.let { am.cancel(it) }
        if (!p.getBoolean("on", false)) return
        val at = DhikrReminder.nextAt(System.currentTimeMillis(), p.getInt("every", 60), p.getInt("from", 8), p.getInt("to", 22))
        val pi = pending(ctx, PendingIntent.FLAG_UPDATE_CURRENT) ?: return
        PrayerAlarms.arm(ctx, am, at, pi, adhan = false)
    }

    /** The recited verse shipped in the app for [kind]. */
    internal fun sound(ctx: Context, kind: String): Uri? {
        val id = ctx.resources.getIdentifier(if (kind == "salah") "dhikr_salah" else "dhikr_zikr", "raw", ctx.packageName)
        return if (id == 0) null else Uri.parse("android.resource://${ctx.packageName}/$id")
    }

    /** One channel per sound (a channel's sound is fixed once created). */
    internal fun channel(ctx: Context, kind: String, ar: Boolean): String {
        // v2: the v1 channels could have been made without the recited verse (it was missing from release
        // builds), and a channel keeps the sound it was created with.
        val id = if (kind == "salah") "dhikr_salah_v2" else "dhikr_zikr_v2"
        if (Build.VERSION.SDK_INT < 26) return id
        val nm = ctx.getSystemService(NotificationManager::class.java)
        listOf("dhikr_salah_v1", "dhikr_zikr_v1").forEach { old -> if (nm.getNotificationChannel(old) != null) nm.deleteNotificationChannel(old) }
        if (nm.getNotificationChannel(id) == null) {
            val name = if (kind == "salah") (if (ar) "تذكير: صلِّ على محمد ﷺ" else "Reminder: blessings on the Prophet ﷺ") else (if (ar) "تذكير: اذكر الله" else "Reminder: remember Allah")
            nm.createNotificationChannel(NotificationChannel(id, name, NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = if (ar) "تذكير بالذكر كل فترة، من صفحة السبحة" else "A reminder every so often, set from the Tasbih page"
                setSound(sound(ctx, kind) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                    AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                enableVibration(false)
            })
        }
        return id
    }
}

/** The reminder's alarm: show it (with its sound) and arm the next one; also re-arms after a restart. */
class DhikrReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = ctx.applicationContext
        val p = ctx.getSharedPreferences(DhikrAlarms.PREFS, Context.MODE_PRIVATE)
        if (intent.action == "com.tilawaspace.DHIKR" && p.getBoolean("on", false)) {
            val n = p.getInt("count", 0)
            p.edit().putInt("count", n + 1).apply()
            val kind = DhikrReminder.kindAt(p.getString("kind", "both") ?: "both", n)
            val ar = runCatching { isArabic() }.getOrDefault(true)
            val (title, body) = DhikrReminder.text(kind, n, ar)
            val notif = NotificationCompat.Builder(ctx, DhikrAlarms.channel(ctx, kind, ar))
                .setSmallIcon(AndroidPlatform.notificationIcon(ctx))
                .setContentTitle(title).setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setContentIntent(AndroidPlatform.launchIntent(ctx))
                .setAutoCancel(true)
                .setTimeoutAfter(20 * 60_000L)
                .apply { if (Build.VERSION.SDK_INT < 26) setSound(DhikrAlarms.sound(ctx, kind)) }
                .build()
            runCatching { ctx.getSystemService(NotificationManager::class.java).notify(7701, notif) }
        }
        DhikrAlarms.reschedule(ctx)
    }
}
