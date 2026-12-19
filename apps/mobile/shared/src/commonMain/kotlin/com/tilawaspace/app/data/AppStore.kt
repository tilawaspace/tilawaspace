package com.tilawaspace.app.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * The app store's two in-app features, with the platform doing the store-specific part:
 *
 * - **Updates**: the platform finds a newer version (Google Play's in-app update, or the website's / AppGallery's
 *   version for the other builds) and posts it in [update]; the app shows a short dialog.
 * - **Rating**: asked only at a good moment, never at launch or in the middle of something: after the person has
 *   finished something worthwhile (a story book, a game, a tasbih round, a surah), has used the app on several days
 *   for at least three days, and was not asked in the last 90 days. Never while kids mode is on (a child holds the
 *   phone). The store decides whether its sheet actually appears (Google Play limits it); we never ask whether
 *   they like the app first.
 */
object AppStore {
    data class Update(
        /** Downloaded already (Google Play flexible update): "restart to finish". Otherwise: "update now". */
        val ready: Boolean,
        val versionName: String? = null,
        val go: () -> Unit,
    )

    private val _update = MutableStateFlow<Update?>(null)
    val update: StateFlow<Update?> = _update

    /** Set by the platform; shows the store's rating sheet (or page). */
    var showReview: (() -> Unit)? = null

    private fun now() = kotlinx.datetime.Clock.System.now().toEpochMilliseconds()
    private const val DAY = 24L * 60 * 60 * 1000

    fun offerUpdate(u: Update) {
        // "Later" waits three days before the same offer comes back (a downloaded update is always offered).
        val snoozed = AppState.pref("update.later")?.toLongOrNull() ?: 0L
        if (!u.ready && now() - snoozed < 3 * DAY) return
        _update.value = u
    }

    /** For a store's own update dialog (Google Play): at most once every three days. */
    fun mayAskUpdate(): Boolean {
        val last = AppState.pref("update.later")?.toLongOrNull() ?: 0L
        if (now() - last < 3 * DAY) return false
        AppState.setPref("update.later", now().toString())
        return true
    }

    fun later() { AppState.setPref("update.later", now().toString()); _update.value = null }
    fun accept() { val u = _update.value ?: return; _update.value = null; u.go() }

    /** Called once per app start: counts the days the app was used. */
    fun appOpened() {
        val t = now()
        if (AppState.pref("rate.first") == null) AppState.setPref("rate.first", t.toString())
        val day = (t / DAY).toString()
        if (AppState.pref("rate.lastDay") != day) {
            AppState.setPref("rate.lastDay", day)
            AppState.setPref("rate.days", ((AppState.pref("rate.days")?.toIntOrNull() ?: 0) + 1).toString())
        }
    }

    /** Something worthwhile was just finished. Asks for a rating when the time is right (see above). */
    fun goodMoment() {
        val moments = (AppState.pref("rate.moments")?.toIntOrNull() ?: 0) + 1
        AppState.setPref("rate.moments", moments.toString())
        if (KidsLock.active.value != null) return
        val t = now()
        val first = AppState.pref("rate.first")?.toLongOrNull() ?: t
        val days = AppState.pref("rate.days")?.toIntOrNull() ?: 0
        val asked = AppState.pref("rate.asked")?.toLongOrNull() ?: 0L
        if (t - first < 3 * DAY || days < 4 || moments < 3 || t - asked < 90 * DAY) return
        val show = showReview ?: return
        AppState.setPref("rate.asked", t.toString())
        AppState.setPref("rate.moments", "0")
        show()
    }
}
