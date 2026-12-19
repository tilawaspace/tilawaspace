package com.tilawaspace.app

import android.content.Intent
import androidx.activity.ComponentActivity

/**
 * AppGallery build. Updates: once a newer version has been out for a few days (time for AppGallery's review),
 * it is offered and opens the app's page in AppGallery. Ratings: AppGallery's own in-app rating page
 * (AppGallery 11.3+); where it isn't available nothing is shown.
 */
object StoreFeatures {
    private const val APPGALLERY = "com.huawei.appmarket"

    fun start(a: ComponentActivity) {
        StoreCommon.checkPublished(a, 3) {
            StoreCommon.open(a, "appmarket://details?id=${a.packageName}", APPGALLERY, "https://appgallery.huawei.com/app/C${BuildConfig.HMS_APP_ID}")
        }
        com.tilawaspace.app.data.AppStore.showReview = {
            val i = Intent("com.huawei.appmarket.intent.action.guidecomment").setPackage(APPGALLERY)
            if (i.resolveActivity(a.packageManager) != null) runCatching { @Suppress("DEPRECATION") a.startActivityForResult(i, 1001) }
        }
    }

    fun resume(a: ComponentActivity) {}
    fun stop() {}
}
