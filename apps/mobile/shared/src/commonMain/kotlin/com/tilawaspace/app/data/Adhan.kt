package com.tilawaspace.app.data

import com.tilawaspace.app.LocalFiles
import com.tilawaspace.app.PrayerAlarms
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * The adhan heard at prayer time: the member picks a voice (preview first) and whether the full adhan
 * plays with sound or only a notification. Recordings live on the website (/adhan/{id}.mp3, the same
 * files the site plays) and the chosen one is downloaded once so the adhan works without internet.
 */
object Adhan {
    data class Voice(val id: String, val ar: String, val en: String)

    val voices = listOf(
        Voice("makkah", "أذان الحرم المكي", "Masjid al-Haram (Makkah)"),
        Voice("madinah", "أذان المسجد النبوي", "Al-Masjid an-Nabawi (Madinah)"),
        Voice("turkish", "أذان تركي", "Turkish adhan"),
    )

    /** Fajr has its own adhan (with "As-salatu khayrun min an-nawm"). */
    const val FAJR = "fajr"

    fun url(id: String) = "$SITE/adhan/$id.mp3"
    private fun file(id: String) = "adhan/$id.mp3"

    var voice: String
        get() = AppState.pref("adhan.voice")?.takeIf { v -> voices.any { it.id == v } } ?: voices.first().id
        set(v) { AppState.setPref("adhan.voice", v); apply() }

    /** true: the full adhan plays with sound; false: a notification with the phone's sound. */
    var full: Boolean
        get() = AppState.pref("adhan.mode") != "notify"
        set(v) { AppState.setPref("adhan.mode", if (v) null else "notify"); apply() }

    /** Use the dedicated Fajr adhan at Fajr (on by default). */
    var fajrSpecial: Boolean
        get() = AppState.pref("adhan.fajr") != "0"
        set(v) { AppState.setPref("adhan.fajr", if (v) null else "0"); apply() }

    fun isDownloaded(id: String) = LocalFiles.exists(file(id))

    private val _downloading = MutableStateFlow<String?>(null)
    val downloading: StateFlow<String?> = _downloading

    /** Keep the chosen recording (and the Fajr adhan) on the phone so they play offline; safe to call often. */
    suspend fun ensureDownloaded(id: String = voice): Boolean {
        val ok = download(id)
        if (fajrSpecial) download(FAJR)
        return ok
    }

    private suspend fun download(id: String): Boolean {
        if (isDownloaded(id)) return true
        _downloading.value = id
        return try {
            val bytes = AppState.api.download(url(id))
            if (bytes.size < 20_000) false else { LocalFiles.write(file(id), bytes); apply(); true }
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            false
        } finally { _downloading.value = null }
    }

    /** Tell the alarm side which sound to use (local file first, the website link as a fallback). */
    fun apply() {
        val id = voice
        fun local(v: String) = if (isDownloaded(v)) LocalFiles.url(file(v)) else null
        PrayerAlarms.setSound(full, local(id), url(id), if (fajrSpecial) local(FAJR) else null, if (fajrSpecial) url(FAJR) else null)
    }
}
