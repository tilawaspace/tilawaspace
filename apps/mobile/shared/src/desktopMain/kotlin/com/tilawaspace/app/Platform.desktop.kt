package com.tilawaspace.app

import androidx.compose.ui.graphics.asSkiaBitmap
import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.awt.Desktop
import java.net.URI

// Desktop target: only for compiling and previewing the shared screens.
actual fun shareText(text: String) { println("share: $text") }
actual fun shareAyahImage(text: String, surahNameAr: String, ayahNum: Int) { shareText("$text\n\nسورة $surahNameAr — الآية ${com.tilawaspace.app.data.arabicDigits(ayahNum)}\nTilawaSpace") }
actual fun openUrl(url: String) { runCatching { Desktop.getDesktop().browse(URI(url)) } }

@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {}

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    private val _loaded = MutableStateFlow<String?>(null)
    actual val loadedUrl: StateFlow<String?> = _loaded
    actual fun play(url: String, onDone: (ok: Boolean) -> Unit) { _playing.value = url; _loaded.value = url }
    actual fun setNext(url: String?) {}
    actual fun positionMs(): Long = 0
    actual fun durationMs(): Long = 0
    actual fun seekTo(ms: Long) {}
    actual fun setSpeed(speed: Float) {}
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
    actual val needsCalibration: kotlinx.coroutines.flow.StateFlow<Boolean> = kotlinx.coroutines.flow.MutableStateFlow(false)
    private val _heading = MutableStateFlow<Double?>(null)
    actual val heading: StateFlow<Double?> = _heading
    actual fun start(lat: Double, lng: Double) {}
    actual fun stop() {}
}

actual object PrayerAlarms {
    actual fun requestPermission() {}
    actual fun schedule(alerts: List<PrayerAlert>) { println("prayer alerts: ${alerts.size}") }
    actual fun cancelAll() {}
    actual fun setSound(full: Boolean, file: String?, url: String?, fajrFile: String?, fajrUrl: String?) {}
    actual val adhanPlaying: kotlinx.coroutines.flow.StateFlow<Boolean> = kotlinx.coroutines.flow.MutableStateFlow(false)
    actual fun stopAdhan() {}
    actual fun notificationsEnabled(): Boolean = true
    actual fun openNotificationSettings() {}
    actual fun exactAllowed(): Boolean = true
    actual fun requestExact() {}
    actual fun batteryRestricted(): Boolean = false
    actual fun openBatterySettings() {}
    actual fun test(fajr: Boolean, seconds: Int) {}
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
actual fun VideoPlayer(url: String, modifier: androidx.compose.ui.Modifier, paused: Boolean, onLoading: (Boolean) -> Unit) {
    androidx.compose.runtime.LaunchedEffect(url) { onLoading(false) }
    androidx.compose.material3.TextButton(onClick = { openUrl(url) }, modifier = modifier) { androidx.compose.material3.Text("▶ $url") }
}

actual fun encodeJpeg(bitmap: androidx.compose.ui.graphics.ImageBitmap, quality: Int): ByteArray =
    org.jetbrains.skia.Image.makeFromBitmap(bitmap.asSkiaBitmap())
        .encodeToData(org.jetbrains.skia.EncodedImageFormat.JPEG, quality)?.bytes ?: ByteArray(0)

actual object Widgets {
    actual fun savePrayerTimes(json: String) {}
    actual fun saveAzkar(json: String) {}
    actual fun raw(key: String): String? = null
    actual fun putRaw(key: String, json: String) {}
    actual fun refreshAll() {}
}

actual suspend fun placeName(lat: Double, lng: Double, lang: String): String? = null

actual object TasbihStore {
    private var saved: String? = null
    actual fun read(): String? = saved
    actual fun write(json: String) { saved = json }
}

@androidx.compose.runtime.Composable
actual fun KeepScreenOn() {}

actual fun isTv(): Boolean = false

@Composable
actual fun rememberCameraLauncher(onResult: (ByteArray?) -> Unit): () -> Unit = { onResult(null) }

actual object AppleAuth {
    actual val available: Boolean = false
    actual fun signIn(onResult: (AppleCredential?, String?) -> Unit) { onResult(null, "Sign in with Apple is only on iPhone") }
}
