package com.tilawaspace.app

import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.awt.Desktop
import java.net.URI

// Desktop target: only for compiling and previewing the shared screens.
actual fun shareText(text: String) { println("share: $text") }
actual fun openUrl(url: String) { runCatching { Desktop.getDesktop().browse(URI(url)) } }

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {}

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    actual fun play(url: String, onDone: (ok: Boolean) -> Unit) { _playing.value = url }
    actual fun pause() { _playing.value = null }
    actual fun release() { _playing.value = null }
}

actual class AudioRecorder actual constructor() {
    actual fun start(): Boolean = false
    actual fun stop(): ByteArray? = null
    actual fun cancel() {}
}

@Composable
actual fun rememberMicrophonePermission(onResult: (Boolean) -> Unit): () -> Unit = { onResult(false) }

actual class Compass actual constructor() {
    private val _heading = MutableStateFlow<Double?>(null)
    actual val heading: StateFlow<Double?> = _heading
    actual fun start(lat: Double, lng: Double) {}
    actual fun stop() {}
}

actual object PrayerAlarms {
    actual fun requestPermission() {}
    actual fun schedule(alerts: List<Triple<Long, String, String>>) { println("prayer alerts: ${alerts.size}") }
    actual fun cancelAll() {}
}

@Composable
actual fun rememberLocationRequest(onResult: (Pair<Double, Double>?) -> Unit): () -> Unit = { onResult(null) }

actual fun imageToJpeg(bytes: ByteArray, maxSide: Int): ByteArray? = bytes

actual object PushPlatform {
    actual val name: String = "WEB"
    actual fun requestToken() {}
}

actual object GoogleAuth {
    actual val available: Boolean = false
    actual fun signIn(onResult: (idToken: String?, error: String?) -> Unit) { onResult(null, "Not available on desktop") }
    actual fun signOut() {}
}

@Composable
actual fun VideoPlayer(url: String, modifier: androidx.compose.ui.Modifier) {
    androidx.compose.material3.TextButton(onClick = { openUrl(url) }, modifier = modifier) { androidx.compose.material3.Text("▶ $url") }
}
