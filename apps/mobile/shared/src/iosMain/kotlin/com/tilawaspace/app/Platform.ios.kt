@file:OptIn(kotlinx.cinterop.ExperimentalForeignApi::class)

package com.tilawaspace.app

import androidx.compose.runtime.Composable
import androidx.compose.ui.window.ComposeUIViewController
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import platform.AVFAudio.AVAudioSession
import platform.AVFAudio.AVAudioSessionCategoryPlayback
import platform.AVFAudio.setActive
import platform.AVFoundation.AVPlayer
import platform.AVFoundation.pause
import platform.AVFoundation.play
import platform.Foundation.NSURL
import platform.UIKit.UIActivityViewController
import platform.UIKit.UIApplication
import platform.UIKit.UIViewController

/** Entry point used by the iOS app (iosApp/ContentView.swift). */
fun MainViewController(): UIViewController = ComposeUIViewController { App() }

private fun topController(): UIViewController? {
    var vc = UIApplication.sharedApplication.keyWindow?.rootViewController
    while (vc?.presentedViewController != null) vc = vc.presentedViewController
    return vc
}

actual fun shareText(text: String) {
    val sheet = UIActivityViewController(activityItems = listOf(text), applicationActivities = null)
    topController()?.presentViewController(sheet, animated = true, completion = null)
}

actual fun openUrl(url: String) {
    val u = NSURL.URLWithString(url) ?: return
    UIApplication.sharedApplication.openURL(u, options = emptyMap<Any?, Any>(), completionHandler = null)
}

/** iOS has no back button; screens use the top bar's back arrow. */
@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {}

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    private var player: AVPlayer? = null
    private var loaded: String? = null

    actual fun play(url: String) {
        // Play even when the silent switch is on, like other Quran apps.
        AVAudioSession.sharedInstance().setCategory(AVAudioSessionCategoryPlayback, error = null)
        AVAudioSession.sharedInstance().setActive(true, error = null)
        if (player == null || loaded != url) {
            val u = NSURL.URLWithString(url) ?: return
            player = AVPlayer(uRL = u)
            loaded = url
        }
        player?.play()
        _playing.value = url
    }

    actual fun pause() { player?.pause(); _playing.value = null }

    actual fun release() { player?.pause(); player = null; loaded = null; _playing.value = null }
}
