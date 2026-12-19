package com.tilawaspace.app

import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.InstallStateUpdatedListener
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.InstallStatus
import com.google.android.play.core.install.model.UpdateAvailability
import com.google.android.play.core.review.ReviewManagerFactory
import com.tilawaspace.app.data.AppStore
import com.tilawaspace.app.data.SITE

/**
 * Google Play build (also the website's APK).
 * - Installed from Google Play: Play's in-app update — a flexible update (downloads in the background while the
 *   app is used, then "Restart") at most every few days; an immediate one only for an update marked high priority
 *   or after a month without updating. Ratings use Play's in-app review sheet.
 * - Installed from the website: a newer website APK is offered (opens the download page). No rating prompt.
 */
object StoreFeatures {
    private var manager: AppUpdateManager? = null
    private var launcher: ActivityResultLauncher<IntentSenderRequest>? = null
    private val downloaded = InstallStateUpdatedListener { s ->
        if (s.installStatus() == InstallStatus.DOWNLOADED) offerRestart()
    }

    private fun offerRestart() { val m = manager ?: return; AppStore.offerUpdate(AppStore.Update(ready = true) { m.completeUpdate() }) }

    /** Called from onCreate (the result launcher must be registered before the activity starts). */
    fun start(a: ComponentActivity) {
        val fromPlay = StoreCommon.installer(a) == "com.android.vending"
        if (!fromPlay) {
            StoreCommon.checkPublished(a, 0) { StoreCommon.open(a, "$SITE/download-apk", null, "$SITE/download-apk") }
            return
        }
        launcher = a.registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { }
        val m = AppUpdateManagerFactory.create(a).also { manager = it }
        m.registerListener(downloaded)
        m.appUpdateInfo.addOnSuccessListener { info ->
            val l = launcher ?: return@addOnSuccessListener
            if (info.installStatus() == InstallStatus.DOWNLOADED) { offerRestart(); return@addOnSuccessListener }
            if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE) return@addOnSuccessListener
            val stale = info.clientVersionStalenessDays() ?: 0
            val urgent = info.updatePriority() >= 4 || stale >= 30
            when {
                urgent && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE) ->
                    m.startUpdateFlowForResult(info, l, AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE))
                info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE) && AppStore.mayAskUpdate() ->
                    m.startUpdateFlowForResult(info, l, AppUpdateOptions.defaultOptions(AppUpdateType.FLEXIBLE))
            }
        }
        AppStore.showReview = {
            val rm = ReviewManagerFactory.create(a)
            rm.requestReviewFlow().addOnCompleteListener { t -> if (t.isSuccessful && !a.isFinishing) rm.launchReviewFlow(a, t.result) }
        }
    }

    /** Back in the app: finish an immediate update that was interrupted, or offer the restart for a downloaded one. */
    fun resume(a: ComponentActivity) {
        val m = manager ?: return
        m.appUpdateInfo.addOnSuccessListener { info ->
            if (info.installStatus() == InstallStatus.DOWNLOADED) offerRestart()
            else if (info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS) launcher?.let {
                m.startUpdateFlowForResult(info, it, AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE))
            }
        }
    }

    fun stop() { manager?.unregisterListener(downloaded) }
}
