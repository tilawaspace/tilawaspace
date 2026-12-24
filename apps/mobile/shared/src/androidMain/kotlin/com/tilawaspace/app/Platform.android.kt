package com.tilawaspace.app

import android.Manifest
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.cancel
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.CoroutineScope
import com.tilawaspace.app.data.sharedAudio
import com.tilawaspace.app.data.MediaInfo
import androidx.media.app.NotificationCompat.MediaStyle
import android.support.v4.media.session.PlaybackStateCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.MediaMetadataCompat
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.Location
import android.location.LocationManager
import android.media.AudioAttributes
import android.media.ExifInterface
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.compose.runtime.remember
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.lang.ref.WeakReference

/** Set by MainActivity. */
@SuppressLint("StaticFieldLeak")
object AndroidPlatform {
    lateinit var context: Context
    var activity: WeakReference<Activity>? = null
    /** The app's monochrome notification icon (androidApp/res/drawable/ic_notification). */
    internal fun notificationIcon(ctx: Context): Int =
        ctx.resources.getIdentifier("ic_notification", "drawable", ctx.packageName).takeIf { it != 0 } ?: android.R.drawable.ic_popup_reminder
    internal fun launchIntent(ctx: Context): PendingIntent? =
        ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let {
            PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        }
}

actual fun shareText(text: String) {
    val send = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, text) }
    AndroidPlatform.context.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

actual fun shareAyahImage(text: String, surahNameAr: String, ayahNum: Int) {
    val ctx = AndroidPlatform.context
    val w = 1200; val h = 630
    val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
    val c = android.graphics.Canvas(bmp)
    val grad = android.graphics.LinearGradient(0f, 0f, 0f, h.toFloat(), intArrayOf(0xFF0A3D2E.toInt(), 0xFF0F5F4A.toInt(), 0xFF0A3D2E.toInt()), null, android.graphics.Shader.TileMode.CLAMP)
    val bg = android.graphics.Paint().apply { shader = grad }
    c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), bg)
    val gold = android.graphics.Paint().apply { color = 0xFFC9A24A.toInt(); style = android.graphics.Paint.Style.STROKE; strokeWidth = 4f; isAntiAlias = true }
    c.drawRect(24f, 24f, (w - 24).toFloat(), (h - 24).toFloat(), gold)
    c.drawRect(32f, 32f, (w - 32).toFloat(), (h - 32).toFloat(), gold)
    val bismillah = android.graphics.Paint().apply { color = 0xFFC9A24A.toInt(); textSize = 28f; textAlign = android.graphics.Paint.Align.CENTER; isAntiAlias = true; typeface = android.graphics.Typeface.create("serif", android.graphics.Typeface.NORMAL) }
    c.drawText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", w / 2f, 80f, bismillah)
    val ayahPaint = android.graphics.Paint().apply { color = 0xFFFFFFFF.toInt(); textSize = 42f; textAlign = android.graphics.Paint.Align.CENTER; isAntiAlias = true; typeface = android.graphics.Typeface.create("serif", android.graphics.Typeface.NORMAL) }
    val lines = mutableListOf<String>()
    val words = text.split(" ")
    var line = ""
    for (word in words) {
        val test = if (line.isEmpty()) word else "$line $word"
        if (ayahPaint.measureText(test) > w - 120) { lines.add(line); line = word } else line = test
    }
    if (line.isNotEmpty()) lines.add(line)
    val lineH = 56f
    val startY = (h / 2f) - (lines.size * lineH / 2f) + 20f
    for ((i, l) in lines.withIndex()) c.drawText(l, w / 2f, startY + i * lineH, ayahPaint)
    val info = android.graphics.Paint().apply { color = 0xFFC9A24A.toInt(); textSize = 24f; textAlign = android.graphics.Paint.Align.CENTER; isAntiAlias = true }
    c.drawText("سورة $surahNameAr — الآية ${com.tilawaspace.app.data.arabicDigits(ayahNum)}", w / 2f, (h - 60).toFloat(), info)
    val mark = android.graphics.Paint().apply { color = 0x66FFFFFF.toInt(); textSize = 18f; textAlign = android.graphics.Paint.Align.CENTER; isAntiAlias = true }
    c.drawText("TilawaSpace", w / 2f, (h - 36).toFloat(), mark)
    val file = java.io.File(ctx.cacheDir, "ayah_share.png")
    file.outputStream().use { bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
    bmp.recycle()
    val uri = androidx.core.content.FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", file)
    val send = Intent(Intent.ACTION_SEND).apply { type = "image/png"; putExtra(Intent.EXTRA_STREAM, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK) }
    ctx.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

actual fun openUrl(url: String) {
    runCatching { AndroidPlatform.context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) = BackHandler(enabled, onBack)

// ---------------------------------------------------------------- Audio playback

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    private val _loaded = MutableStateFlow<String?>(null)
    actual val loadedUrl: StateFlow<String?> = _loaded
    private var loaded: String? = null
        set(v) { field = v; _loaded.value = v }
    private var nextUrl: String? = null
    private var speed = 1f
    /** Called when the loaded track ends (true) or fails (false). Replaced by each play(). */
    private var onDone: ((Boolean) -> Unit)? = null
    private val main = android.os.Handler(android.os.Looper.getMainLooper())

    /**
     * ExoPlayer (Media3) with a two-item playlist: the track and the one that follows. It plays the next item
     * with no gap at all — it removes the silence MP3 encoders add at both ends of a file, which the old
     * MediaPlayer chain played as a short pause and a click between ayahs.
     */
    private var exo: androidx.media3.exoplayer.ExoPlayer? = null
    private fun player(): androidx.media3.exoplayer.ExoPlayer = exo ?: androidx.media3.exoplayer.ExoPlayer.Builder(AndroidPlatform.context)
        .setLooper(android.os.Looper.getMainLooper())
        .setLoadControl(androidx.media3.exoplayer.DefaultLoadControl.Builder()
            .setBufferDurationsMs(30_000, 50_000, 500, 1_500)
            .build())
        .setAudioAttributes(androidx.media3.common.AudioAttributes.Builder().setUsage(androidx.media3.common.C.USAGE_MEDIA).setContentType(androidx.media3.common.C.AUDIO_CONTENT_TYPE_SPEECH).build(), false)
        .setWakeMode(androidx.media3.common.C.WAKE_MODE_NETWORK)
        .build().also { p ->
            exo = p
            p.addListener(object : androidx.media3.common.Player.Listener {
                override fun onMediaItemTransition(item: androidx.media3.common.MediaItem?, reason: Int) {
                    if (reason != androidx.media3.common.Player.MEDIA_ITEM_TRANSITION_REASON_AUTO) return
                    val url = item?.mediaId
                    while (p.currentMediaItemIndex > 0) p.removeMediaItem(0)
                    loaded = url; nextUrl = null
                    if (p.playWhenReady) _playing.value = url
                    onDone?.invoke(true)
                }
                override fun onPlaybackStateChanged(state: Int) {
                    if (state == androidx.media3.common.Player.STATE_ENDED) finished(true)
                }
                override fun onPlayerError(error: androidx.media3.common.PlaybackException) {
                    val d = p.duration
                    val pos = p.currentPosition
                    if (nextUrl != null && d > 0 && pos < d - 800) {
                        // The queued next track failed while the current one still plays: drop it
                        // and let the current track finish, then the callback retries with fallback sources.
                        while (p.mediaItemCount > p.currentMediaItemIndex + 1) p.removeMediaItem(p.mediaItemCount - 1)
                        nextUrl = null
                        p.prepare(); p.seekTo(pos); p.play()
                        return
                    }
                    if (nextUrl != null && d > 0) { nextUrl = null; finished(true) } else finished(false)
                }
            })
        }

    private fun item(url: String) = androidx.media3.common.MediaItem.Builder().setUri(url).setMediaId(url).build()
    private fun onMain(block: () -> Unit) { if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) block() else main.post(block) }

    actual fun play(url: String, onDone: (ok: Boolean) -> Unit) = onMain {
        val ctx = AndroidPlatform.context
        this.onDone = onDone
        val p = player()
        if (loaded == url && p.mediaItemCount > 0 && p.playbackState != androidx.media3.common.Player.STATE_ENDED) {
            // Same track (resume, or the next track that has already taken over).
            if (!p.playWhenReady) p.play()
            _playing.value = url; PlaybackService.start(ctx); return@onMain
        }
        loaded = url; nextUrl = null
        _playing.value = url
        PlaybackService.start(ctx)
        p.setMediaItem(item(url))
        p.setPlaybackSpeed(speed)
        p.prepare()
        p.play()
    }

    /** Prepare [url] to follow the current track without any gap (null clears it). */
    actual fun setNext(url: String?) = onMain {
        if (url == nextUrl) return@onMain
        val p = exo ?: return@onMain
        while (p.mediaItemCount > p.currentMediaItemIndex + 1) p.removeMediaItem(p.mediaItemCount - 1)
        nextUrl = url
        if (url != null && p.mediaItemCount > 0) p.addMediaItem(item(url))
    }

    private fun finished(ok: Boolean) {
        val done = onDone
        _playing.value = null
        stopPlayer()
        done?.invoke(ok)
        // The callback may have started the next ayah; stop the service only when nothing plays.
        if (_playing.value == null) PlaybackService.stop(AndroidPlatform.context)
    }

    private fun stopPlayer() {
        exo?.let { runCatching { it.stop(); it.clearMediaItems() } }
        loaded = null; nextUrl = null
    }

    actual fun positionMs(): Long = runCatching { exo?.currentPosition?.coerceAtLeast(0L) }.getOrNull() ?: 0L
    actual fun durationMs(): Long = runCatching { exo?.duration?.takeIf { it != androidx.media3.common.C.TIME_UNSET && it > 0 } }.getOrNull() ?: 0L
    actual fun seekTo(ms: Long) = onMain {
        exo?.seekTo(ms)
        PlaybackService.refresh()
    }
    actual fun setSpeed(speed: Float) = onMain {
        this.speed = speed
        exo?.setPlaybackSpeed(speed)
    }

    actual fun pause() = onMain {
        exo?.pause()
        // The service stays, showing a paused notification with a play button.
        _playing.value = null
    }

    actual fun release() = onMain {
        stopPlayer(); _playing.value = null
        exo?.release(); exo = null
        PlaybackService.stop(AndroidPlatform.context)
    }
}
/**
 * Foreground service that keeps the recitation playing while the app is in the background.
 * Its media notification (and the lock screen) shows the surah, ayah and reciter, with play/pause, next/previous and close.
 */
class PlaybackService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var session: MediaSessionCompat? = null
    private var foreground = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = true
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager::class.java)
                .createNotificationChannel(NotificationChannel(CHANNEL, if (isArabic()) "التلاوة" else "Recitation", NotificationManager.IMPORTANCE_LOW))
        }
        session = MediaSessionCompat(this, "tilawa").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() = MediaInfo.play()
                override fun onPause() = MediaInfo.pause()
                override fun onSkipToNext() = MediaInfo.next()
                override fun onSkipToPrevious() = MediaInfo.previous()
                override fun onStop() = MediaInfo.stop()
                // Dragging the seek bar in the notification / lock screen.
                override fun onSeekTo(pos: Long) { sharedAudio.seekTo(pos); show(MediaInfo.info.value, sharedAudio.playingUrl.value != null) }
            })
            isActive = true
        }
        // Start in the foreground right away (required within a few seconds of startForegroundService).
        show(MediaInfo.info.value, true)
        scope.launch {
            combine(MediaInfo.info, sharedAudio.playingUrl, com.tilawaspace.app.data.KidsQuran.state) { info, url, kidsState -> Triple(info, url != null, kidsState?.playing == true) }.collect { (info, sharedPlaying, kidsPlaying) -> show(info, sharedPlaying || kidsPlaying) }
        }
        // The length is only known once a track is ready, and each ayah is its own track: keep the seek bar in step.
        scope.launch {
            var lastDur = -1L
            while (true) {
                kotlinx.coroutines.delay(700)
                val d = sharedAudio.durationMs()
                if (d != lastDur || refreshAsked) { lastDur = d; refreshAsked = false; show(MediaInfo.info.value, sharedAudio.playingUrl.value != null) }
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_TOGGLE -> MediaInfo.toggle()
            ACTION_NEXT -> MediaInfo.next()
            ACTION_PREV -> MediaInfo.previous()
            ACTION_STOP -> { MediaInfo.stop(); stopSelf() }
            ACTION_DISMISS -> stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun action(a: String, code: Int): PendingIntent =
        PendingIntent.getService(this, code, Intent(this, PlaybackService::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun show(info: MediaInfo.Info?, playing: Boolean) {
        val ar = isArabic()
        val title = info?.title ?: if (ar) "مجتمع تلاوة" else "TilawaSpace"
        val sub = info?.subtitle ?: if (ar) "التلاوة قيد التشغيل" else "Recitation playing"
        val quran = info?.quran == true
        session?.setMetadata(
            MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, sub)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, if (ar) "مجتمع تلاوة" else "TilawaSpace")
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, (if (com.tilawaspace.app.data.KidsQuran.state.value?.playing == true) com.tilawaspace.app.data.KidsQuran.durationMs() else sharedAudio.durationMs()).takeIf { it > 0 } ?: -1L)
                .build(),
        )
        val kidsActive = com.tilawaspace.app.data.KidsQuran.state.value?.playing == true
        var actions = PlaybackStateCompat.ACTION_PLAY or PlaybackStateCompat.ACTION_PAUSE or PlaybackStateCompat.ACTION_PLAY_PAUSE or PlaybackStateCompat.ACTION_STOP or PlaybackStateCompat.ACTION_SEEK_TO
        if (quran) actions = actions or PlaybackStateCompat.ACTION_SKIP_TO_NEXT or PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
        val posMs = if (kidsActive) com.tilawaspace.app.data.KidsQuran.positionMs() else sharedAudio.positionMs()
        session?.setPlaybackState(
            PlaybackStateCompat.Builder().setActions(actions)
                .setState(if (playing) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED, posMs, if (playing) 1f else 0f)
                .build(),
        )
        val b = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(AndroidPlatform.notificationIcon(this))
            .setContentTitle(title)
            .setContentText(sub)
            .setSubText(if (ar) "مجتمع تلاوة" else "TilawaSpace")
            .setContentIntent(AndroidPlatform.launchIntent(this))
            .setDeleteIntent(action(ACTION_DISMISS, 5))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(playing)
            .setSilent(true)
        if (quran) b.addAction(android.R.drawable.ic_media_previous, if (ar) "السابقة" else "Previous", action(ACTION_PREV, 1))
        b.addAction(
            if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
            if (playing) (if (ar) "إيقاف مؤقت" else "Pause") else (if (ar) "تشغيل" else "Play"),
            action(ACTION_TOGGLE, 2),
        )
        if (quran) b.addAction(android.R.drawable.ic_media_next, if (ar) "التالية" else "Next", action(ACTION_NEXT, 3))
        b.addAction(android.R.drawable.ic_menu_close_clear_cancel, if (ar) "إغلاق" else "Close", action(ACTION_STOP, 4))
        b.setStyle(
            MediaStyle().setMediaSession(session?.sessionToken)
                .setShowActionsInCompactView(*(if (quran) intArrayOf(0, 1, 2) else intArrayOf(0))),
        )
        val n = b.build()
        if (playing) {
            runCatching {
                if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
                else startForeground(ID, n)
                foreground = true
            }.onFailure { if (!foreground) stopSelf() }
        } else {
            // Paused: keep the notification (with a play button) but let the user swipe it away.
            if (foreground) {
                if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_DETACH) else @Suppress("DEPRECATION") stopForeground(false)
                foreground = false
            }
            runCatching { getSystemService(NotificationManager::class.java).notify(ID, n) }
        }
    }

    override fun onDestroy() {
        scope.cancel()
        session?.release(); session = null
        runCatching { getSystemService(NotificationManager::class.java).cancel(ID) }
        running = false
        super.onDestroy()
    }

    companion object {
        private const val CHANNEL = "playback"
        private const val ID = 7001
        private const val ACTION_TOGGLE = "tilawa.media.TOGGLE"
        private const val ACTION_NEXT = "tilawa.media.NEXT"
        private const val ACTION_PREV = "tilawa.media.PREV"
        private const val ACTION_STOP = "tilawa.media.STOP"
        private const val ACTION_DISMISS = "tilawa.media.DISMISS"
        private var running = false
        @Volatile private var refreshAsked = false
        /** Redraw the notification (after a seek, so the bar shows the new position). */
        fun refresh() { refreshAsked = true }
        fun start(ctx: Context) {
            if (running) return
            running = runCatching { ContextCompat.startForegroundService(ctx, Intent(ctx, PlaybackService::class.java)) }.isSuccess
        }
        fun stop(ctx: Context) {
            if (!running) return
            running = false
            runCatching { ctx.stopService(Intent(ctx, PlaybackService::class.java)) }
        }
    }
}

internal fun isArabic() = com.tilawaspace.app.data.AppState.lang.value == "ar"

// ---------------------------------------------------------------- Recording

actual class AudioRecorder actual constructor() {
    private var recorder: MediaRecorder? = null
    private var file: File? = null

    actual fun start(): Boolean {
        val ctx = AndroidPlatform.context
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return false
        cancel()
        val f = File(ctx.cacheDir, "recording-${System.currentTimeMillis()}.m4a")
        return runCatching {
            @Suppress("DEPRECATION")
            val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(ctx) else MediaRecorder()
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioEncodingBitRate(128_000)
            r.setAudioSamplingRate(44_100)
            r.setOutputFile(f.absolutePath)
            r.prepare()
            r.start()
            recorder = r; file = f
        }.onFailure { f.delete() }.isSuccess
    }

    actual fun stop(): ByteArray? {
        val r = recorder ?: return null
        val f = file
        val ok = runCatching { r.stop() }.isSuccess
        runCatching { r.release() }
        recorder = null; file = null
        val bytes = if (ok) f?.takeIf { it.exists() && it.length() > 0 }?.readBytes() else null
        f?.delete()
        return bytes
    }

    actual fun cancel() {
        runCatching { recorder?.stop() }
        runCatching { recorder?.release() }
        recorder = null
        file?.delete(); file = null
    }
}

@Composable
actual fun rememberMicrophonePermission(onResult: (Boolean) -> Unit): () -> Unit {
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { onResult(it) }
    return {
        if (ContextCompat.checkSelfPermission(AndroidPlatform.context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) onResult(true)
        else launcher.launch(Manifest.permission.RECORD_AUDIO)
    }
}

@Composable
actual fun rememberCameraLauncher(onResult: (ByteArray?) -> Unit): () -> Unit {
    val ctx = AndroidPlatform.context
    val uri = remember {
        val file = java.io.File(ctx.cacheDir, "camera_photo.jpg")
        androidx.core.content.FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", file)
    }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        if (ok) {
            runCatching { ctx.contentResolver.openInputStream(uri)?.readBytes() }.getOrNull()?.let { onResult(it) } ?: onResult(null)
        } else onResult(null)
    }
    val permLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) launcher.launch(uri)
        else onResult(null)
    }
    return {
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) launcher.launch(uri)
        else permLauncher.launch(Manifest.permission.CAMERA)
    }
}

// ---------------------------------------------------------------- Compass

actual class Compass actual constructor() {
    private val _heading = MutableStateFlow<Double?>(null)
    actual val heading: StateFlow<Double?> = _heading
    private val _calibrate = MutableStateFlow(false)
    actual val needsCalibration: StateFlow<Boolean> = _calibrate
    private val listeners = mutableListOf<SensorEventListener>()
    private var declination = 0f

    /**
     * Heading of the phone from the rotation matrix (device → earth: x east, y north, z up), tilt-compensated:
     * lying flat it follows the top edge, held upright it follows where the back of the phone faces, and it
     * blends smoothly in between (the plain azimuth from getOrientation flips when the phone is raised).
     */
    private fun headingOf(r: FloatArray): Double {
        val up = kotlin.math.abs(r[7].toDouble())                       // how upright the phone is
        val w = ((up - 0.6) / 0.3).coerceIn(0.0, 1.0)
        val x = (1 - w) * r[1] + w * -r[2]
        val y = (1 - w) * r[4] + w * -r[5]
        return Math.toDegrees(kotlin.math.atan2(x, y))
    }

    /** Screen turned to landscape: the top of the screen is no longer the top of the phone. */
    private fun screenRotation(): Int = runCatching {
        @Suppress("DEPRECATION")
        (AndroidPlatform.context.getSystemService(Context.WINDOW_SERVICE) as android.view.WindowManager).defaultDisplay.rotation * 90
    }.getOrDefault(0)

    actual fun start(lat: Double, lng: Double) {
        stop()
        val sm = AndroidPlatform.context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        // Magnetic north → true north (World Magnetic Model built into Android).
        declination = GeomagneticField(lat.toFloat(), lng.toFloat(), 0f, System.currentTimeMillis()).declination
        val rot = FloatArray(9)
        // Smoothed as a unit vector, so there's no jump across north and no lag spikes.
        var sx: Double? = null
        var sy = 0.0
        fun publish() {
            val deg = (headingOf(rot) + screenRotation() + declination + 720) % 360
            val rad = Math.toRadians(deg)
            val px = sx
            if (px == null) { sx = kotlin.math.sin(rad); sy = kotlin.math.cos(rad) }
            else { sx = px + (kotlin.math.sin(rad) - px) * 0.18; sy += (kotlin.math.cos(rad) - sy) * 0.18 }
            _heading.value = (Math.toDegrees(kotlin.math.atan2(sx!!, sy)) + 360) % 360
        }
        // Best: the fused rotation vector (gyroscope + accelerometer + magnetometer). Then the geomagnetic one
        // (no gyroscope). Last: accelerometer + magnetometer ourselves (older / cheaper phones).
        val fused = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) ?: sm.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR)
        val accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        val magnet = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
        if (fused == null && (accel == null || magnet == null)) { _heading.value = null; return }
        if (fused != null) {
            val l = object : SensorEventListener {
                override fun onSensorChanged(e: SensorEvent) { SensorManager.getRotationMatrixFromVector(rot, e.values); publish() }
                override fun onAccuracyChanged(s: Sensor?, accuracy: Int) {}
            }
            sm.registerListener(l, fused, SensorManager.SENSOR_DELAY_GAME); listeners += l
        }
        val gravity = FloatArray(3); val geo = FloatArray(3); var hasG = false; var hasM = false
        if (magnet != null) {
            // The magnetometer's accuracy is the standard "needs calibration" signal (also used with the fused sensor).
            val l = object : SensorEventListener {
                override fun onSensorChanged(e: SensorEvent) {
                    _calibrate.value = e.accuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW
                    if (fused != null) return
                    for (i in 0..2) geo[i] = if (hasM) geo[i] + (e.values[i] - geo[i]) * 0.25f else e.values[i]
                    hasM = true
                    if (hasG && SensorManager.getRotationMatrix(rot, null, gravity, geo)) publish()
                }
                override fun onAccuracyChanged(s: Sensor?, accuracy: Int) { _calibrate.value = accuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW }
            }
            sm.registerListener(l, magnet, if (fused != null) SensorManager.SENSOR_DELAY_UI else SensorManager.SENSOR_DELAY_GAME); listeners += l
        }
        if (fused == null && accel != null) {
            val l = object : SensorEventListener {
                override fun onSensorChanged(e: SensorEvent) {
                    for (i in 0..2) gravity[i] = if (hasG) gravity[i] + (e.values[i] - gravity[i]) * 0.2f else e.values[i]
                    hasG = true
                }
                override fun onAccuracyChanged(s: Sensor?, accuracy: Int) {}
            }
            sm.registerListener(l, accel, SensorManager.SENSOR_DELAY_GAME); listeners += l
        }
    }

    actual fun stop() {
        val sm = AndroidPlatform.context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        listeners.forEach { sm.unregisterListener(it) }
        listeners.clear()
    }
}

// ---------------------------------------------------------------- Prayer alarms

actual object PrayerAlarms {
    private const val PREFS = "prayer_alarms"
    internal const val CHANNEL = "adhan"

    actual fun requestPermission() {
        val act = AndroidPlatform.activity?.get() ?: return
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(act, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) act.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 41)
    }

    actual fun schedule(alerts: List<PrayerAlert>) {
        val ctx = AndroidPlatform.context
        cancelAll()
        val arr = JSONArray()
        alerts.forEach { a -> arr.put(JSONObject().put("at", a.at).put("title", a.title).put("body", a.body).put("adhan", a.adhan)) }
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("alerts", arr.toString()).apply()
        reschedule(ctx)
    }

    actual fun setSound(full: Boolean, file: String?, url: String?, fajrFile: String?, fajrUrl: String?) {
        AndroidPlatform.context.getSharedPreferences(AdhanService.PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean("full", full).putString("file", file).putString("url", url)
            .putString("fajrFile", fajrFile).putString("fajrUrl", fajrUrl).apply()
    }

    actual fun cancelAll() {
        val ctx = AndroidPlatform.context
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val count = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt("count", 0)
        for (i in 0 until maxOf(count, 80)) {
            pending(ctx, i, null, PendingIntent.FLAG_NO_CREATE)?.let { am.cancel(it); it.cancel() }
        }
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("alerts").putInt("count", 0).apply()
    }

    private fun pending(ctx: Context, i: Int, extras: Intent?, flag: Int): PendingIntent? {
        val intent = (extras ?: Intent()).setClass(ctx, AdhanReceiver::class.java).setAction("com.tilawaspace.ADHAN.$i")
        return PendingIntent.getBroadcast(ctx, 9000 + i, intent, flag or PendingIntent.FLAG_IMMUTABLE)
    }

    /** (Re)arm the stored alerts that are still in the future — also called after a reboot. */
    internal fun reschedule(ctx: Context) {
        val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val arr = JSONArray(prefs.getString("alerts", "[]") ?: "[]")
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val now = System.currentTimeMillis()
        var i = 0
        for (k in 0 until arr.length()) {
            val o = arr.getJSONObject(k)
            val at = o.getLong("at")
            if (at <= now) continue
            val extras = Intent().putExtra("title", o.getString("title")).putExtra("body", o.getString("body")).putExtra("id", i).putExtra("adhan", o.optBoolean("adhan", true))
            val pi = pending(ctx, i, extras, PendingIntent.FLAG_UPDATE_CURRENT) ?: continue
            arm(ctx, am, at, pi, adhan = o.optBoolean("adhan", true) && !AdhanService.isSunrise(o.getString("title")))
            i++
        }
        prefs.edit().putInt("count", i).apply()
    }

    /**
     * Arm one alert. The adhan uses an alarm-clock alarm (setAlarmClock) — the same kind as the clock app:
     * never delayed by Doze or battery savers (also on Xiaomi/Samsung…), and it lets the app start the adhan
     * service from the background. Other alerts use an exact alarm. Without the "Alarms & reminders"
     * permission, the closest allowed (inexact) alarm — the adhan then sounds through its notification.
     */
    internal fun arm(ctx: Context, am: AlarmManager, at: Long, pi: PendingIntent, adhan: Boolean) {
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        val ok = exact && runCatching {
            if (adhan) am.setAlarmClock(AlarmManager.AlarmClockInfo(at, AndroidPlatform.launchIntent(ctx)), pi)
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }.isSuccess
        if (!ok) runCatching { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi) }
    }

    internal fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(CHANNEL) != null) return
        val ch = NotificationChannel(CHANNEL, if (isArabicSafe()) "مواقيت الصلاة" else "Prayer times", NotificationManager.IMPORTANCE_HIGH).apply {
            description = if (isArabicSafe()) "تنبيه عند دخول وقت كل صلاة" else "An alert when each prayer time begins"
            setSound(
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build(),
            )
            enableVibration(true)
        }
        nm.createNotificationChannel(ch)
    }

    private fun isArabicSafe() = runCatching { isArabic() }.getOrDefault(true)

    actual val adhanPlaying: StateFlow<Boolean> get() = AdhanService.playing
    actual fun stopAdhan() = AdhanService.stopAll(AndroidPlatform.context)

    actual fun notificationsEnabled(): Boolean = runCatching {
        androidx.core.app.NotificationManagerCompat.from(AndroidPlatform.context).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(AndroidPlatform.context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
    }.getOrDefault(true)

    actual fun openNotificationSettings() {
        val ctx = AndroidPlatform.activity?.get() ?: AndroidPlatform.context
        val i = if (Build.VERSION.SDK_INT >= 26) Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, ctx.packageName)
            else Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName))
        runCatching { ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    actual fun exactAllowed(): Boolean =
        Build.VERSION.SDK_INT < 31 || (AndroidPlatform.context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).canScheduleExactAlarms()

    actual fun requestExact() {
        if (Build.VERSION.SDK_INT < 31) return
        val ctx = AndroidPlatform.activity?.get() ?: AndroidPlatform.context
        val i = Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + ctx.packageName))
        runCatching { ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            .onFailure { runCatching { ctx.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
    }

    actual fun batteryRestricted(): Boolean = runCatching {
        val pm = AndroidPlatform.context.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
        pm.isIgnoringBatteryOptimizations(AndroidPlatform.context.packageName).not()
    }.getOrDefault(false)

    actual fun openBatterySettings() {
        val ctx = AndroidPlatform.activity?.get() ?: AndroidPlatform.context
        runCatching { ctx.startActivity(Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            .onFailure { runCatching { ctx.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
    }

    /** A real alarm (same receiver, same service) a few seconds from now. */
    actual fun test(fajr: Boolean, seconds: Int) {
        val ctx = AndroidPlatform.context
        val ar = isArabicSafe()
        val title = if (ar) (if (fajr) "تجربة: حان الآن موعد أذان الفجر" else "تجربة: حان الآن موعد الأذان") else (if (fajr) "Test: time for the Fajr adhan" else "Test: time for the adhan")
        val extras = Intent().putExtra("title", title).putExtra("body", "TilawaSpace").putExtra("id", 99)
        val intent = extras.setClass(ctx, AdhanReceiver::class.java).setAction("com.tilawaspace.ADHAN.test")
        val pi = PendingIntent.getBroadcast(ctx, 8999, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val at = System.currentTimeMillis() + seconds * 1000L
        arm(ctx, am, at, pi, adhan = true)
    }
}

/** Shows the prayer alert; also re-arms alerts after the phone restarts. */
class AdhanReceiver : BroadcastReceiver() {
    companion object { const val STOP = "com.tilawaspace.ADHAN_STOP_ALL" }
    override fun onReceive(ctx: Context, intent: Intent) {
        if (!AndroidPlatform.isReady()) AndroidPlatform.context = ctx.applicationContext
        when (intent.action) {
            STOP -> AdhanService.stopAll(ctx)
            Intent.ACTION_BOOT_COMPLETED, "android.intent.action.MY_PACKAGE_REPLACED",
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" -> PrayerAlarms.reschedule(ctx)
            else -> {
                // Prayer time: the home-screen widget moves on to the next prayer right now.
                runCatching { ctx.sendBroadcast(Intent("com.tilawaspace.app.PRAYER_WIDGET_TICK").setClassName(ctx.packageName, "com.tilawaspace.app.PrayerWidget")) }
                runCatching { ctx.sendBroadcast(Intent("com.tilawaspace.app.PRAYER_SKY_WIDGET_TICK").setClassName(ctx.packageName, "com.tilawaspace.app.PrayerSkyWidget")) }
                val title = intent.getStringExtra("title") ?: ""
                val body = intent.getStringExtra("body") ?: ""
                // Full adhan with sound (default) through the foreground service. If the system refuses to
                // start it from the background, the adhan still sounds: a notification whose channel sound is
                // the bundled adhan recording (alarm stream). A plain alert only when the full adhan is off.
                if (AdhanService.isSunrise(title)) {
                    // Sunrise: a plain reminder with the normal notification sound, never the adhan.
                    PrayerAlarms.ensureChannel(ctx)
                    val n = NotificationCompat.Builder(ctx, PrayerAlarms.CHANNEL)
                        .setSmallIcon(AndroidPlatform.notificationIcon(ctx))
                        .setContentTitle(title).setContentText(body)
                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                        .setCategory(NotificationCompat.CATEGORY_REMINDER)
                        .setContentIntent(AndroidPlatform.launchIntent(ctx))
                        .setAutoCancel(true).build()
                    runCatching { ctx.getSystemService(NotificationManager::class.java).notify(8000 + intent.getIntExtra("id", 0), n) }
                    return
                }
                // This prayer may be set to "notification only" (the person's choice per prayer).
                val full = AdhanService.isFull(ctx) && intent.getBooleanExtra("adhan", true)
                if (full && AdhanService.start(ctx, title, body)) return
                val channel = if (full) AdhanService.soundChannel(ctx, title) else { PrayerAlarms.ensureChannel(ctx); PrayerAlarms.CHANNEL }
                val stopPi = PendingIntent.getBroadcast(ctx, 8102, Intent(ctx, AdhanReceiver::class.java).setAction(AdhanReceiver.STOP), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                val n = NotificationCompat.Builder(ctx, channel)
                    // "Stop adhan" only when this notification really plays the adhan (not for a notification only).
                    .apply { if (full) addAction(0, if (runCatching { isArabic() }.getOrDefault(true)) "إيقاف الأذان" else "Stop adhan", stopPi).setDeleteIntent(stopPi) }
                    .setSmallIcon(AndroidPlatform.notificationIcon(ctx))
                    .setContentTitle(intent.getStringExtra("title") ?: "")
                    .setContentText(intent.getStringExtra("body") ?: "")
                    .setStyle(NotificationCompat.BigTextStyle().bigText(intent.getStringExtra("body") ?: ""))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setCategory(NotificationCompat.CATEGORY_ALARM)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setContentIntent(if (full) stopPi else AndroidPlatform.launchIntent(ctx))
                    .setAutoCancel(true)
                    .build()
                runCatching { ctx.getSystemService(NotificationManager::class.java).notify(8000 + intent.getIntExtra("id", 0), n) }
            }
        }
    }
}

fun AndroidPlatform.isReady() = runCatching { context }.isSuccess

// ---------------------------------------------------------------- Location

@Composable
actual fun rememberLocationRequest(onResult: (Pair<Double, Double>?) -> Unit): () -> Unit {
    // Step 2: location switched off on the phone → the system dialog turns it on without leaving the app.
    val enableLocation = rememberLauncherForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { res ->
        if (res.resultCode == Activity.RESULT_OK) currentLocation(onResult) else onResult(null)
    }
    fun ensureLocationOn() {
        val act = AndroidPlatform.activity?.get()
        val gmsOk = runCatching {
            com.google.android.gms.common.GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(AndroidPlatform.context) == com.google.android.gms.common.ConnectionResult.SUCCESS
        }.getOrDefault(false)
        if (act == null || !gmsOk) {
            // No Google Play services (e.g. Huawei): open the location settings when it is off.
            val lm = AndroidPlatform.context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val on = runCatching { lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) }.getOrDefault(true)
            if (on) currentLocation(onResult)
            else {
                runCatching { AndroidPlatform.context.startActivity(Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                onResult(null)
            }
            return
        }
        val request = com.google.android.gms.location.LocationSettingsRequest.Builder()
            .addLocationRequest(com.google.android.gms.location.LocationRequest.Builder(com.google.android.gms.location.Priority.PRIORITY_BALANCED_POWER_ACCURACY, 10_000).build())
            .setAlwaysShow(true)
            .build()
        com.google.android.gms.location.LocationServices.getSettingsClient(act).checkLocationSettings(request)
            .addOnSuccessListener { currentLocation(onResult) }
            .addOnFailureListener { e ->
                if (e is com.google.android.gms.common.api.ResolvableApiException) {
                    runCatching { enableLocation.launch(androidx.activity.result.IntentSenderRequest.Builder(e.resolution).build()) }.onFailure { onResult(null) }
                } else currentLocation(onResult)
            }
    }
    // Step 1: permission.
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        if (granted.values.any { it }) ensureLocationOn() else onResult(null)
    }
    return {
        val ctx = AndroidPlatform.context
        val has = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (has) ensureLocationOn()
        else permission.launch(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION))
    }
}

@SuppressLint("MissingPermission")
private fun currentLocation(onResult: (Pair<Double, Double>?) -> Unit) {
    val ctx = AndroidPlatform.context
    // Fused location (Google Play services) first: quick and accurate; the platform LocationManager otherwise.
    val fused = runCatching { com.google.android.gms.location.LocationServices.getFusedLocationProviderClient(ctx) }.getOrNull()
    if (fused != null) {
        runCatching {
            fused.getCurrentLocation(com.google.android.gms.location.Priority.PRIORITY_BALANCED_POWER_ACCURACY, null)
                .addOnSuccessListener { loc -> if (loc != null) onResult(loc.latitude to loc.longitude) else platformLocation(onResult) }
                .addOnFailureListener { platformLocation(onResult) }
        }.onFailure { platformLocation(onResult) }
    } else platformLocation(onResult)
}

@SuppressLint("MissingPermission")
private fun platformLocation(onResult: (Pair<Double, Double>?) -> Unit) {
    val ctx = AndroidPlatform.context
    val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    val providers = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER, LocationManager.PASSIVE_PROVIDER)
        .filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }
    val last: Location? = providers.mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }.maxByOrNull { it.time }
    // A fix from the last hour is accurate enough for prayer times.
    if (last != null && System.currentTimeMillis() - last.time < 3_600_000) { onResult(last.latitude to last.longitude); return }
    val provider = providers.firstOrNull { it != LocationManager.PASSIVE_PROVIDER }
    if (provider == null) { onResult(last?.let { it.latitude to it.longitude }); return }
    runCatching {
        if (Build.VERSION.SDK_INT >= 30) {
            lm.getCurrentLocation(provider, null, ContextCompat.getMainExecutor(ctx)) { loc ->
                val l = loc ?: last
                onResult(l?.let { it.latitude to it.longitude })
            }
        } else {
            @Suppress("DEPRECATION")
            lm.requestSingleUpdate(provider, { loc: Location -> onResult(loc.latitude to loc.longitude) }, ctx.mainLooper)
        }
    }.onFailure { onResult(last?.let { it.latitude to it.longitude }) }
}

// ---------------------------------------------------------------- Photos

actual fun imageToJpeg(bytes: ByteArray, maxSide: Int): ByteArray? = runCatching {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    if (bounds.outWidth <= 0) return@runCatching null
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
    val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return@runCatching null
    val rotation = when (ExifInterface(ByteArrayInputStream(bytes)).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
        ExifInterface.ORIENTATION_ROTATE_90 -> 90f
        ExifInterface.ORIENTATION_ROTATE_180 -> 180f
        ExifInterface.ORIENTATION_ROTATE_270 -> 270f
        else -> 0f
    }
    val scale = minOf(1f, maxSide.toFloat() / maxOf(decoded.width, decoded.height))
    val m = Matrix().apply { postScale(scale, scale); postRotate(rotation) }
    val out = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, m, true)
    ByteArrayOutputStream().use { os -> out.compress(Bitmap.CompressFormat.JPEG, 85, os); os.toByteArray() }
}.getOrNull()

// ---------------------------------------------------------------- Video

@Composable
actual fun VideoPlayer(url: String, modifier: androidx.compose.ui.Modifier, paused: Boolean, onLoading: (Boolean) -> Unit) {
    androidx.compose.ui.viewinterop.AndroidView(
        factory = { ctx ->
            android.widget.VideoView(ctx).apply {
                val controls = android.widget.MediaController(ctx)
                controls.setAnchorView(this)
                setMediaController(controls)
                setVideoURI(Uri.parse(url))
                onLoading(true)
                setOnPreparedListener { mp ->
                    mp.isLooping = false; onLoading(false); if (!paused) start()
                    // Waiting for more data mid-video.
                    mp.setOnInfoListener { _, what, _ ->
                        when (what) {
                            android.media.MediaPlayer.MEDIA_INFO_BUFFERING_START -> onLoading(true)
                            android.media.MediaPlayer.MEDIA_INFO_BUFFERING_END, android.media.MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START -> onLoading(false)
                        }
                        false
                    }
                }
                // Stop the spinner; the system shows its "can't play" message.
                setOnErrorListener { _, _, _ -> onLoading(false); false }
                // Other audio (a recitation) stops while the video plays.
                sharedAudioPause()
            }
        },
        // Scrolled out of view → pause.
        update = { v -> if (paused && v.isPlaying) v.pause() },
        onRelease = { it.stopPlayback() },
        modifier = modifier,
    )
}

private fun sharedAudioPause() = runCatching { com.tilawaspace.app.data.sharedAudio.pause() }

actual fun encodeJpeg(bitmap: androidx.compose.ui.graphics.ImageBitmap, quality: Int): ByteArray =
    ByteArrayOutputStream().use { os -> bitmap.asAndroidBitmap().compress(Bitmap.CompressFormat.JPEG, quality, os); os.toByteArray() }

// ---------------------------------------------------------------- Place name (reverse geocoding)

actual suspend fun placeName(lat: Double, lng: Double, lang: String): String? = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
    runCatching {
        if (!android.location.Geocoder.isPresent()) return@runCatching null
        val g = android.location.Geocoder(AndroidPlatform.context, java.util.Locale(lang))
        val list: List<android.location.Address>? = if (Build.VERSION.SDK_INT >= 33) {
            kotlinx.coroutines.withTimeoutOrNull(8000) {
                kotlinx.coroutines.suspendCancellableCoroutine { cont ->
                    g.getFromLocation(lat, lng, 1, object : android.location.Geocoder.GeocodeListener {
                        override fun onGeocode(addresses: MutableList<android.location.Address>) { if (cont.isActive) cont.resumeWith(Result.success(addresses)) }
                        override fun onError(errorMessage: String?) { if (cont.isActive) cont.resumeWith(Result.success(null)) }
                    })
                }
            }
        } else {
            @Suppress("DEPRECATION") g.getFromLocation(lat, lng, 1)
        }
        val a = list?.firstOrNull() ?: return@runCatching null
        shortPlace(a.subLocality, a.locality ?: a.subAdminArea, a.adminArea, a.countryName)
    }.getOrNull()
}
