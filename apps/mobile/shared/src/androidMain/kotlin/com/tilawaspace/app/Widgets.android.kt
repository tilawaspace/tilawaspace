package com.tilawaspace.app

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent

/** Widget data lives in "widgets" shared preferences; the providers are in androidApp. */
actual object Widgets {
    const val PREFS = "widgets"

    actual fun savePrayerTimes(json: String) {
        save("prayer", json, "com.tilawaspace.app.PrayerWidget")
        refresh(AndroidPlatform.context, "com.tilawaspace.app.PrayerSkyWidget")
    }
    actual fun saveAzkar(json: String) = save("azkar", json, "com.tilawaspace.app.AzkarWidget")

    actual fun raw(key: String): String? = AndroidPlatform.context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(key, null)
    actual fun putRaw(key: String, json: String) {
        AndroidPlatform.context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(key, json).commit()
    }
    actual fun refreshAll() {
        val ctx = AndroidPlatform.context
        listOf("com.tilawaspace.app.PrayerWidget", "com.tilawaspace.app.PrayerSkyWidget", "com.tilawaspace.app.AzkarWidget", TasbihStore.PROVIDER).forEach { refresh(ctx, it) }
    }

    private fun save(key: String, json: String, provider: String) {
        val ctx = AndroidPlatform.context
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(key, json).apply()
        refresh(ctx, provider)
    }

    /** Ask a widget provider to redraw all its widgets. */
    fun refresh(ctx: Context, provider: String) {
        val cn = ComponentName(ctx.packageName, provider)
        val ids = runCatching { AppWidgetManager.getInstance(ctx).getAppWidgetIds(cn) }.getOrNull() ?: return
        if (ids.isEmpty()) return
        ctx.sendBroadcast(Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).setComponent(cn).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids))
    }
}

actual object TasbihStore {
    const val KEY = "tasbih"
    const val PROVIDER = "com.tilawaspace.app.TasbihWidget"
    actual fun read(): String? = AndroidPlatform.context.getSharedPreferences(Widgets.PREFS, Context.MODE_PRIVATE).getString(KEY, null)
    actual fun write(json: String) {
        val ctx = AndroidPlatform.context
        // commit (not apply): the widget may read it a moment later in another process step.
        ctx.getSharedPreferences(Widgets.PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).commit()
        Widgets.refresh(ctx, PROVIDER)
    }
}

@androidx.compose.runtime.Composable
actual fun KeepScreenOn() {
    val view = androidx.compose.ui.platform.LocalView.current
    androidx.compose.runtime.DisposableEffect(view) {
        view.keepScreenOn = true
        onDispose { view.keepScreenOn = false }
    }
}

actual fun isTv(): Boolean = runCatching {
    val ctx = AndroidPlatform.context
    val ui = ctx.getSystemService(android.content.Context.UI_MODE_SERVICE) as android.app.UiModeManager
    ui.currentModeType == android.content.res.Configuration.UI_MODE_TYPE_TELEVISION ||
        ctx.packageManager.hasSystemFeature(android.content.pm.PackageManager.FEATURE_LEANBACK)
}.getOrDefault(false)
