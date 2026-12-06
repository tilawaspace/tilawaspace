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
    /** [fajr]: the recording played at Fajr — it must say "As-salatu khayrun min an-nawm". */
    data class Voice(val id: String, val ar: String, val en: String, val fajr: String = FAJR)

    val voices = listOf(
        Voice("makkah", "أذان الحرم المكي", "Masjid al-Haram (Makkah)"),
        Voice("madinah", "أذان المسجد النبوي", "Al-Masjid an-Nabawi (Madinah)"),
        Voice("egypt", "أذان مصري — عبد الباسط عبد الصمد", "Egyptian — Abdul Basit Abdus Samad", fajr = "egypt-fajr"),
        Voice("mishary", "مشاري راشد العفاسي", "Mishary Rashid Alafasy", fajr = "mishary-fajr"),
        Voice("turkish", "أذان تركي", "Turkish adhan"),
    )

    /** The general Fajr adhan, for voices without their own Fajr recording. */
    const val FAJR = "fajr"

    fun fajrOf(id: String) = voices.firstOrNull { it.id == id }?.fajr ?: FAJR

    fun url(id: String) = "$SITE/adhan/$id.mp3"
    private fun file(id: String) = "adhan/$id.mp3"

    var voice: String
        get() = AppState.pref("adhan.voice")?.takeIf { v -> voices.any { it.id == v } } ?: voices.first().id
        set(v) { AppState.setPref("adhan.voice", v); apply() }

    /** true: the full adhan plays with sound; false: a notification with the phone's sound. */
    var full: Boolean
        get() = AppState.pref("adhan.mode") != "notify"
        set(v) { AppState.setPref("adhan.mode", if (v) null else "notify"); apply() }

    fun isDownloaded(id: String) = LocalFiles.exists(file(id))

    /** For "listen": the copy on the phone when there is one (instant, offline), else the website. */
    fun previewUrl(id: String) = if (isDownloaded(id)) LocalFiles.url(file(id)) else url(id)

    private val _downloading = MutableStateFlow<String?>(null)
    val downloading: StateFlow<String?> = _downloading

    /** The voice whose recordings (adhan + its Fajr adhan) are being saved right now, for the loading shown on its row. */
    private val _downloadingVoice = MutableStateFlow<String?>(null)
    val downloadingVoice: StateFlow<String?> = _downloadingVoice

    /** Keep the chosen recording (and the Fajr adhan) on the phone so they play offline; safe to call often. */
    suspend fun ensureDownloaded(id: String = voice): Boolean {
        if (isDownloaded(id) && isDownloaded(fajrOf(id))) return true
        _downloadingVoice.value = id
        try {
            val ok = download(id)
            download(fajrOf(id)) // Fajr always has its own adhan
            return ok
        } finally { if (_downloadingVoice.value == id) _downloadingVoice.value = null }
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
        val fajr = fajrOf(id)
        PrayerAlarms.setSound(full, local(id), url(id), local(fajr), url(fajr))
    }
}
