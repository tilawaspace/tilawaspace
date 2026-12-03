package com.tilawaspace.app

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** Set by MainActivity. */
@SuppressLint("StaticFieldLeak")
object AndroidPlatform {
    lateinit var context: Context
}

actual fun shareText(text: String) {
    val send = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, text) }
    AndroidPlatform.context.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

actual fun openUrl(url: String) {
    AndroidPlatform.context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) = BackHandler(enabled, onBack)

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    private var player: MediaPlayer? = null
    private var loaded: String? = null

    actual fun play(url: String) {
        val p = player
        if (p != null && loaded == url) { p.start(); _playing.value = url; return }
        release()
        loaded = url
        _playing.value = url
        player = MediaPlayer().apply {
            setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            setDataSource(url)
            setOnPreparedListener { it.start() }
            setOnCompletionListener { _playing.value = null }
            setOnErrorListener { _, _, _ -> _playing.value = null; true }
            prepareAsync()
        }
    }

    actual fun pause() { runCatching { player?.pause() }; _playing.value = null }

    actual fun release() {
        runCatching { player?.release() }
        player = null; loaded = null; _playing.value = null
    }
}
