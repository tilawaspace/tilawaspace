package com.tilawaspace.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build

class TilawaApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // The server sends Android pushes on the "default" channel.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel("default", getString(R.string.channel_default), NotificationManager.IMPORTANCE_HIGH).apply {
                description = getString(R.string.channel_default_desc)
                enableVibration(true)
            }
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }
}
