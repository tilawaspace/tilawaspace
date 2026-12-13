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
        setContent { App(route) }
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        com.tilawaspace.app.data.DeepLinks.open(intent.getStringExtra("link") ?: pushLink(intent))
    }

    /** Huawei Push notifications open tilawaspace://open?link=/p/123 (the screen to show). */
    private fun pushLink(i: android.content.Intent?): String? =
        i?.data?.takeIf { it.scheme == "tilawaspace" && it.host == "open" }?.getQueryParameter("link")
}
