package com.tilawaspace.app

import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.StateFlow

/** Platform-specific pieces (Android / iOS). */
expect fun shareText(text: String)

expect fun openUrl(url: String)

/** System back gesture/button (Android); no-op where the platform has none. */
@Composable
expect fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit)

/** Plays one recitation or audio post at a time. */
expect class AudioPlayer() {
    val playingUrl: StateFlow<String?>
    fun play(url: String)
    fun pause()
    fun release()
}
