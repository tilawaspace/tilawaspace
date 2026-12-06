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
        if (intent?.action == ACTION_STOP) { stopSelf(); return START_NOT_STICKY }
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
            .build()
        runCatching {
            ServiceCompat.startForeground(this, NOTIFICATION_ID, n, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        }.onFailure {
            // Not allowed at this moment: the adhan still sounds through its notification channel.
            runCatching {
                val alt = NotificationCompat.Builder(this, soundChannel(this, title))
                    .setSmallIcon(AndroidPlatform.notificationIcon(this)).setContentTitle(title).setContentText(body)
                    .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setContentIntent(AndroidPlatform.launchIntent(this)).setAutoCancel(true).build()
                getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID + 1, alt)
            }
            stopSelf(); return START_NOT_STICKY
        }
        play()
        return START_NOT_STICKY
    }

    /** Power button (screen off) or a volume button stops the adhan, like an alarm clock. */
    private var keys: android.content.BroadcastReceiver? = null
    private var startedAt = 0L

    private fun listenForKeys() {
        if (keys != null) return
        startedAt = System.currentTimeMillis()
        val r = object : android.content.BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                // Ignore the first moment (the screen may turn on/off by itself as the alarm arrives).
                android.util.Log.i("TilawaAdhan", "key: ${i.action}")
                if (System.currentTimeMillis() - startedAt < 1500) return
                stopSelf()
            }
        }
        val f = android.content.IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction("android.media.VOLUME_CHANGED_ACTION")
        }
        runCatching {
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(r, f, Context.RECEIVER_EXPORTED) else @Suppress("UnspecifiedRegisterReceiverFlag") registerReceiver(r, f)
            keys = r
        }
        // Volume keys: while the adhan plays it is the active media session with its own (remote) volume, so the
        // system hands the volume keys to it (screen on or off) — any press stops the adhan. Headset buttons too.
        runCatching {
            session = android.support.v4.media.session.MediaSessionCompat(this, "tilawa-adhan").apply {
                setCallback(object : android.support.v4.media.session.MediaSessionCompat.Callback() {
                    override fun onPause() = stopSelf()
                    override fun onStop() = stopSelf()
                    override fun onPlay() = stopSelf()
                    override fun onMediaButtonEvent(mediaButtonEvent: Intent?): Boolean { stopSelf(); return true }
                })
                setPlaybackState(
                    android.support.v4.media.session.PlaybackStateCompat.Builder()
                        .setActions(android.support.v4.media.session.PlaybackStateCompat.ACTION_STOP or android.support.v4.media.session.PlaybackStateCompat.ACTION_PAUSE or android.support.v4.media.session.PlaybackStateCompat.ACTION_PLAY_PAUSE)
                        .setState(android.support.v4.media.session.PlaybackStateCompat.STATE_PLAYING, 0, 1f).build(),
                )
                setPlaybackToRemote(object : androidx.media.VolumeProviderCompat(VOLUME_CONTROL_RELATIVE, 10, 5) {
                    override fun onAdjustVolume(direction: Int) { android.util.Log.i("TilawaAdhan", "volume key $direction"); if (System.currentTimeMillis() - startedAt > 1000) stopSelf() }
                })
                isActive = true
            }
        }
        // Backup: any change of a volume level (the alarm volume moved) also stops it.
        runCatching {
            val obs = object : android.database.ContentObserver(android.os.Handler(mainLooper)) {
                override fun onChange(selfChange: Boolean) { android.util.Log.i("TilawaAdhan", "volume setting changed"); if (System.currentTimeMillis() - startedAt > 1500) stopSelf() }
            }
            contentResolver.registerContentObserver(android.provider.Settings.System.CONTENT_URI, true, obs)
            volumeObserver = obs
        }
    }
    private var session: android.support.v4.media.session.MediaSessionCompat? = null
    private var volumeObserver: android.database.ContentObserver? = null

    private fun play() {
        playing.value = true
        listenForKeys()
        // One adhan at a time: a second start replaces the first cleanly (never two sounds together).
        stopPlayer()
        if (wake?.isHeld != true) {
            wake = (getSystemService(Context.POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tilawa:adhan").apply { acquire(10 * 60_000L) }
        }
        val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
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
        android.util.Log.i("TilawaAdhan", "stopped")
        playing.value = false
        keys?.let { runCatching { unregisterReceiver(it) } }; keys = null
        session?.let { runCatching { it.isActive = false; it.release() } }; session = null
        volumeObserver?.let { runCatching { contentResolver.unregisterContentObserver(it) } }; volumeObserver = null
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

        fun isFull(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("full", true)

        private fun isFajrTitle(title: String) = title.contains("الفجر") || title.contains("Fajr", ignoreCase = true)

        /** The adhan recording that ships in the app (res/raw): Makkah, and the Fajr adhan at Fajr. */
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
