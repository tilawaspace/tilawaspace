package com.tilawaspace.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import com.tilawaspace.app.data.AppStore
import com.tilawaspace.app.data.SITE

/** Parts of the in-app update shared by both store builds. */
internal object StoreCommon {
    /**
     * The website publishes the version of its APK (downloads/android.json). A newer one is offered with [open];
     * [minAgeDays] waits until a store has had time to publish the same version (AppGallery reviews each update).
     */
    fun checkPublished(a: Activity, minAgeDays: Int, open: () -> Unit) {
        Thread {
            runCatching {
                val c = java.net.URL("$SITE/downloads/android.json").openConnection() as java.net.HttpURLConnection
                c.connectTimeout = 8000; c.readTimeout = 8000
                val j = org.json.JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                val code = j.optInt("versionCode", 0)
                val name = j.optString("versionName").takeIf { it.isNotBlank() }
                val built = runCatching { java.time.Instant.parse(j.optString("builtAt")).toEpochMilli() }.getOrDefault(0L)
                val oldEnough = System.currentTimeMillis() - built >= minAgeDays * 24L * 3600 * 1000
                if (code > BuildConfig.VERSION_CODE && oldEnough) Handler(Looper.getMainLooper()).post {
                    if (!a.isFinishing) AppStore.offerUpdate(AppStore.Update(ready = false, versionName = name, go = open))
                }
            }
        }.start()
    }

    /** Opens [uri] (in [pkg] when it is installed), else [fallback] in the browser. */
    fun open(a: Activity, uri: String, pkg: String?, fallback: String) {
        val i = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (pkg != null) i.setPackage(pkg)
        runCatching { a.startActivity(i) }.onFailure {
            runCatching { a.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(fallback)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
    }

    fun installer(a: Activity): String? = runCatching {
        if (android.os.Build.VERSION.SDK_INT >= 30) a.packageManager.getInstallSourceInfo(a.packageName).installingPackageName
        else @Suppress("DEPRECATION") a.packageManager.getInstallerPackageName(a.packageName)
    }.getOrNull()
}
