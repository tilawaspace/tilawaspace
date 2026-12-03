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
    actual fun play(url: String) { _playing.value = url }
    actual fun pause() { _playing.value = null }
    actual fun release() { _playing.value = null }
}
