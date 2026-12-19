package com.tilawaspace.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import java.lang.ref.WeakReference

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        AndroidPlatform.context = applicationContext
        AndroidPlatform.activity = WeakReference(this)
        AndroidPlatform.ensurePushChannel(this)
        StoreSetup.install(applicationContext) // AppGallery build: Huawei Push Kit when Google services are missing
        // Opened from a notification: go to its screen.
        com.tilawaspace.app.data.DeepLinks.open(intent?.getStringExtra("link") ?: pushLink(intent))
        val route = intent?.getStringExtra("open")
        // In-app update and rating: Google Play (or the website's APK) / AppGallery, per build.
        StoreFeatures.start(this)
        setContent { App(route) }
    }

    override fun onResume() { super.onResume(); StoreFeatures.resume(this) }
    override fun onDestroy() { StoreFeatures.stop(); super.onDestroy() }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        com.tilawaspace.app.data.DeepLinks.open(intent.getStringExtra("link") ?: pushLink(intent))
    }

    /** A TV remote's (or headset's) media keys control the recitation on screen. */
    override fun onKeyDown(keyCode: Int, event: android.view.KeyEvent): Boolean {
        val handled = when (keyCode) {
            android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, android.view.KeyEvent.KEYCODE_HEADSETHOOK -> com.tilawaspace.app.data.RemoteKeys.playPause()
            android.view.KeyEvent.KEYCODE_MEDIA_PLAY -> com.tilawaspace.app.data.RemoteKeys.play()
            android.view.KeyEvent.KEYCODE_MEDIA_PAUSE -> com.tilawaspace.app.data.RemoteKeys.pause()
            android.view.KeyEvent.KEYCODE_MEDIA_STOP -> com.tilawaspace.app.data.RemoteKeys.stop()
            else -> false
        }
        return handled || super.onKeyDown(keyCode, event)
    }

    /** Huawei Push notifications open tilawaspace://open?link=/p/123 (the screen to show). */
    private fun pushLink(i: android.content.Intent?): String? =
        i?.data?.takeIf { it.scheme == "tilawaspace" && it.host == "open" }?.getQueryParameter("link")
}
