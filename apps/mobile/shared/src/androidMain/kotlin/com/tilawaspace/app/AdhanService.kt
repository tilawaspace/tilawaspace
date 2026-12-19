package com.tilawaspace.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * Plays the full adhan at prayer time (like dedicated prayer apps): a foreground service with a
 * notification that has a "Stop" button. Plays on the alarm stream so it is heard even when media
 * volume is low. Source: the recording saved on the phone, else the website link, else the phone's
 * alarm sound. Stops by itself at the end, on "Stop", or when the notification is swiped away.
 */
class AdhanService : Service() {
    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null
    private var focus: AudioFocusRequest? = null
    private var isFajr = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) { android.util.Log.i("TilawaAdhan", "stop requested"); stopSelf(); return START_NOT_STICKY }
        val title = intent?.getStringExtra("title") ?: ""
        isFajr = title.contains("الفجر") || title.contains("Fajr", ignoreCase = true)
        val body = intent?.getStringExtra("body") ?: ""
        ensureChannel(this)
        val stop = PendingIntent.getService(this, 8101, Intent(this, AdhanService::class.java).setAction(ACTION_STOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val ar = arabic()
        val n = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(AndroidPlatform.notificationIcon(this))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            // Tapping the notification anywhere stops the adhan (like an alarm clock); swiping it away too.
            .setContentIntent(stop)
            .setDeleteIntent(stop)
            .addAction(0, if (ar) "إيقاف الأذان" else "Stop adhan", stop)
            .setOngoing(false)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
        runCatching {
            ServiceCompat.startForeground(this, NOTIFICATION_ID, n, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        }.onFailure {
            // Not allowed at this moment: the adhan still sounds through its notification channel.
            runCatching {
                val alt = NotificationCompat.Builder(this, soundChannel(this, title))
                    .setSmallIcon(AndroidPlatform.notificationIcon(this)).setContentTitle(title).setContentText(body)
                    .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                    .addAction(0, if (ar) "إيقاف الأذان" else "Stop adhan", stopAllPi(this))
                    .setDeleteIntent(stopAllPi(this))
                    .setContentIntent(stopAllPi(this)).setAutoCancel(true).build()
                getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID + 1, alt)
            }
            stopSelf(); return START_NOT_STICKY
        }
        play()
        return START_NOT_STICKY
    }

    /**
     * Volume down stops the adhan; nothing else does (power button, volume up, headset buttons): volume up
     * makes it louder. It also stops from the notification's "Stop adhan" button, a tap on it, or a swipe.
     */
    private var keys: android.content.BroadcastReceiver? = null
    private var startedAt = 0L

    private fun listenForKeys() {
        if (keys != null) return
        startedAt = System.currentTimeMillis()
        val r = object : android.content.BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                // Ignore the first moment (the alarm arriving can move the volume by itself).
                if (System.currentTimeMillis() - startedAt < 1500) return
                // Only the volume of the adhan's own stream going down.
                val stream = i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1)
                val now = i.getIntExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", -1)
                val before = i.getIntExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", -1)
                if (stream == adhanStream && now >= 0 && before >= 0 && now < before) stopSelf()
            }
        }
        val f = android.content.IntentFilter().apply { addAction("android.media.VOLUME_CHANGED_ACTION") }
        runCatching {
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(r, f, Context.RECEIVER_EXPORTED) else @Suppress("UnspecifiedRegisterReceiverFlag") registerReceiver(r, f)
            keys = r
        }
        // Volume keys: while the adhan plays it is the active media session with its own (remote) volume, so the
        // system hands the volume keys to it (screen on or off): down stops the adhan, up turns it up.
        runCatching {
            session = android.support.v4.media.session.MediaSessionCompat(this, "tilawa-adhan").apply {
                setCallback(object : android.support.v4.media.session.MediaSessionCompat.Callback() {
                    override fun onPause() = stopSelf()
                    override fun onStop() = stopSelf()
                    override fun onPlay() = stopSelf()
                    // Headset / Bluetooth buttons: ignored (the adhan keeps playing).
                    override fun onMediaButtonEvent(mediaButtonEvent: Intent?): Boolean = true
                })
                setPlaybackState(
                    android.support.v4.media.session.PlaybackStateCompat.Builder()
                        .setActions(android.support.v4.media.session.PlaybackStateCompat.ACTION_STOP or android.support.v4.media.session.PlaybackStateCompat.ACTION_PAUSE or android.support.v4.media.session.PlaybackStateCompat.ACTION_PLAY_PAUSE)
                        .setState(android.support.v4.media.session.PlaybackStateCompat.STATE_PLAYING, 0, 1f).build(),
                )
                setPlaybackToRemote(object : androidx.media.VolumeProviderCompat(VOLUME_CONTROL_RELATIVE, 10, 5) {
                    override fun onAdjustVolume(direction: Int) {
                        if (System.currentTimeMillis() - startedAt < 1000) return
                        if (direction < 0) stopSelf()
                        else if (direction > 0) runCatching {
                            (getSystemService(Context.AUDIO_SERVICE) as AudioManager)
                                .adjustStreamVolume(adhanStream, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI)
                        }
                    }
                })
                isActive = true
            }
        }
    }
    private var session: android.support.v4.media.session.MediaSessionCompat? = null
    /** The volume stream the adhan plays on (alarm, or media when the alarm volume is off). */
    private var adhanStream = AudioManager.STREAM_ALARM

    private fun play() {
        playing.value = true
        listenForKeys()
        // One adhan at a time: a second start replaces the first cleanly (never two sounds together).
        stopPlayer()
        if (wake?.isHeld != true) {
            wake = (getSystemService(Context.POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tilawa:adhan").apply { acquire(10 * 60_000L) }
        }
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        // Alarm volume (heard on silent/vibrate, like an alarm clock). If the alarm volume is all the way
        // down but media isn't, use the media volume instead so the adhan is never silent.
        val alarmMuted = runCatching { am.getStreamVolume(AudioManager.STREAM_ALARM) == 0 && am.getStreamVolume(AudioManager.STREAM_MUSIC) > 0 }.getOrDefault(false)
        adhanStream = if (alarmMuted) AudioManager.STREAM_MUSIC else AudioManager.STREAM_ALARM
        val attrs = AudioAttributes.Builder().setUsage(if (alarmMuted) AudioAttributes.USAGE_MEDIA else AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
        if (Build.VERSION.SDK_INT >= 26 && focus == null) {
            focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).build().also { am.requestAudioFocus(it) }
        }
        val prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        // Fajr always plays its Fajr adhan ("الصلاة خير من النوم"); the alert titles are ours ("…صلاة الفجر" / "…for Fajr").
        val adhan = (if (isFajr) listOf(prefs.getString("fajrFile", null), prefs.getString("fajrUrl", null)) else emptyList()) +
            listOf(prefs.getString("file", null), prefs.getString("url", null))
        // Then the adhan that ships inside the app (works offline, even before any download), and the phone's
        // alarm sound only if nothing else can be played at all.
        val sources = adhan.filterNotNull().distinct().map { Uri.parse(it) } +
            listOfNotNull(bundled(this, isFajr)) +
            listOfNotNull(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
        start(sources, attrs)
    }

    private fun stopPlayer() {
        val p = player ?: return
        player = null
        runCatching { p.setOnErrorListener(null); p.setOnCompletionListener(null); if (p.isPlaying) p.stop() }
        p.release()
    }

    /** Try each source in turn until one plays. Once a sound has started, an error just ends it (no second sound). */
    private fun start(sources: List<Uri>, attrs: AudioAttributes) {
        val uri = sources.firstOrNull() ?: run { stopSelf(); return }
        val mp = MediaPlayer()
        player = mp
        var started = false
        fun next() { if (player === mp) { stopPlayer(); if (started) stopSelf() else start(sources.drop(1), attrs) } }
        // A source that doesn't start within a few seconds (slow or no internet for a voice that isn't
        // downloaded yet) is skipped: the adhan inside the app plays instead — never silence.
        val local = uri.scheme == null || uri.scheme == "file" || uri.scheme == "android.resource" || uri.scheme == "content"
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ if (player === mp && !started) { android.util.Log.w("TilawaAdhan", "source too slow: $uri"); next() } }, if (local) 5_000 else 8_000)
        runCatching {
            mp.setAudioAttributes(attrs)
            mp.setDataSource(this, uri)
            mp.setOnPreparedListener { if (player === mp) { started = true; it.start() } }
            mp.setOnCompletionListener { if (player === mp) stopSelf() }
            mp.setOnErrorListener { _, _, _ -> next(); true }
            mp.prepareAsync()
        }.onFailure { next() }
    }

    override fun onDestroy() {
        playing.value = false
        keys?.let { runCatching { unregisterReceiver(it) } }; keys = null
        session?.let { runCatching { it.isActive = false; it.release() } }; session = null
        stopPlayer()
        if (Build.VERSION.SDK_INT >= 26) focus?.let { (getSystemService(Context.AUDIO_SERVICE) as AudioManager).abandonAudioFocusRequest(it) }
        runCatching { if (wake?.isHeld == true) wake?.release() }
        super.onDestroy()
    }

    companion object {
        /** True while the adhan is sounding (the app shows a big "Stop" banner). */
        val playing = kotlinx.coroutines.flow.MutableStateFlow(false)

        /** Stop the adhan from anywhere: the service, and the adhan-sound notifications (fallback). */
        fun stopAll(ctx: Context) {
            android.util.Log.i("TilawaAdhan", "stop all")
            runCatching { ctx.startService(Intent(ctx, AdhanService::class.java).setAction(ACTION_STOP)) }
            runCatching { ctx.stopService(Intent(ctx, AdhanService::class.java)) }
            val nm = ctx.getSystemService(NotificationManager::class.java)
            runCatching { nm.cancel(NOTIFICATION_ID + 1) }
            for (i in 0 until 100) runCatching { nm.cancel(8000 + i) }
            playing.value = false
        }

        internal const val PREFS = "adhan_sound"
        private const val CHANNEL = "adhan_play"
        private const val NOTIFICATION_ID = 8100
        private const val ACTION_STOP = "com.tilawaspace.ADHAN_STOP"

        /** The adhan channel itself is silent: the recording is the sound. */
        private fun ensureChannel(ctx: Context) {
            if (Build.VERSION.SDK_INT < 26) return
            val nm = ctx.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(CHANNEL) != null) return
            val ar = arabic()
            nm.createNotificationChannel(NotificationChannel(CHANNEL, if (ar) "الأذان" else "Adhan", NotificationManager.IMPORTANCE_HIGH).apply {
                description = if (ar) "تشغيل الأذان بالصوت عند دخول وقت الصلاة" else "Plays the adhan when each prayer time begins"
                setSound(null, null)
                enableVibration(true)
            })
        }

        /** Broadcast that stops every adhan sound and removes its notifications (works without the service). */
        fun stopAllPi(ctx: Context): PendingIntent = PendingIntent.getBroadcast(ctx, 8102,
            Intent(ctx, AdhanReceiver::class.java).setAction(AdhanReceiver.STOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        fun isFull(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("full", true)

        fun isSunrise(title: String) = title.contains("الشروق") || title.contains("Sunrise", ignoreCase = true)

        private fun isFajrTitle(title: String) = title.contains("الفجر") || title.contains("Fajr", ignoreCase = true)

        /** The adhan recording that ships in the app (res/raw): Mishary Alafasy, and his Fajr adhan at Fajr. */
        fun bundled(ctx: Context, fajr: Boolean): Uri? {
            val id = ctx.resources.getIdentifier(if (fajr) "adhan_fajr_default" else "adhan_default", "raw", ctx.packageName)
            return if (id == 0) null else Uri.parse("android.resource://${ctx.packageName}/$id")
        }

        /**
         * Fallback when the system won't start the adhan service from the background: a notification channel
         * whose own sound is the bundled adhan, played on the alarm stream (heard on silent/vibrate too, like an
         * alarm clock). Returns the channel id to post on.
         */
        fun soundChannel(ctx: Context, title: String): String {
            val fajr = isFajrTitle(title)
            val id = if (fajr) "adhan_sound_fajr_v1" else "adhan_sound_v1"
            if (Build.VERSION.SDK_INT < 26) return id
            val nm = ctx.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(id) == null) {
                val ar = arabic()
                nm.createNotificationChannel(NotificationChannel(id, if (fajr) (if (ar) "أذان الفجر" else "Fajr adhan") else (if (ar) "صوت الأذان" else "Adhan sound"), NotificationManager.IMPORTANCE_HIGH).apply {
                    description = if (ar) "يُستخدم إذا لم يسمح الهاتف بتشغيل الأذان في الخلفية" else "Used when the phone doesn't allow the adhan to start in the background"
                    setSound(bundled(ctx, fajr), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    enableVibration(true)
                    setBypassDnd(false)
                })
            }
            return id
        }

        /**
         * Starts the adhan; false when the system refused (then the caller falls back to the adhan notification).
         * Android 12+ only lets an app start this from the background when the alarm was exact.
         */
        fun start(ctx: Context, title: String, body: String): Boolean = runCatching {
            val i = Intent(ctx, AdhanService::class.java).putExtra("title", title).putExtra("body", body)
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
        }.isSuccess
    }
}

private fun arabic() = runCatching { com.tilawaspace.app.data.AppState.lang.value == "ar" }.getOrDefault(true)
