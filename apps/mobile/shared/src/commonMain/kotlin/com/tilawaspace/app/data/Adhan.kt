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
    /**
     * Every voice comes with its Fajr adhan by the same muezzin ("{id}-fajr", with
     * "As-salatu khayrun min an-nawm"), so the voice heard at Fajr is the one the member chose.
     */
    data class Voice(val id: String, val ar: String, val en: String) {
        val fajr: String get() = "$id-fajr"
    }

    val voices = listOf(
        Voice("alafasy", "مشاري راشد العفاسي", "Mishary Rashid Alafasy"),
        Voice("abdulbasit", "عبد الباسط عبد الصمد", "Abdul Basit Abdus Samad"),
        Voice("nabawi", "أذان المسجد النبوي", "Al-Masjid an-Nabawi (Madinah)"),
        Voice("toubar", "نصر الدين طوبار", "Nasreddine Toubar"),
        Voice("raheq", "إبراهيم جبر أبو رحيق", "Ibrahim Jabr Abu Raheeq"),
        Voice("trablsi", "أحمد الطرابلسي", "Ahmad Al-Trabulsi"),
        Voice("mejlad", "أحمد نواف المجلد", "Ahmad Nawaf Al-Mejlad"),
        Voice("kuwait", "أذان الكويت", "Kuwait adhan"),
    )

    /** Voices of earlier versions → the voice that replaces them (same muezzin where there is one). */
    private val renamed = mapOf("mishary" to "alafasy", "egypt" to "abdulbasit", "madinah" to "nabawi")

    /** Fajr for my own voice when I haven't recorded my own Fajr adhan: the first voice's. */
    val FAJR: String get() = voices.first().fajr

    /** The person's own recording ("my voice"), and optionally their own Fajr recording. */
    const val MINE = "mine"
    const val MINE_FAJR = "mine-fajr"

    fun fajrOf(id: String) = if (id == MINE) (if (AppState.pref("adhan.mineFajr.id") != null) MINE_FAJR else FAJR)
        else (voices.firstOrNull { it.id == id } ?: voices.first()).fajr

    fun url(id: String) = when (id) {
        MINE -> mediaUrl(AppState.pref("adhan.mine.url")) ?: "$SITE/adhan/${voices.first().id}.mp3"
        MINE_FAJR -> mediaUrl(AppState.pref("adhan.mineFajr.url")) ?: "$SITE/adhan/$FAJR.mp3"
        else -> "$SITE/adhan/$id.mp3"
    }
    private fun file(id: String) = when (id) {
        MINE -> "adhan/mine-${AppState.pref("adhan.mine.id")}.m4a"
        MINE_FAJR -> "adhan/mine-${AppState.pref("adhan.mineFajr.id")}.m4a"
        else -> "adhan/$id.mp3"
    }
    fun mineFile(adhanId: String) = "adhan/mine-$adhanId.m4a"

    var voice: String
        get() = AppState.pref("adhan.voice")?.let { renamed[it] ?: it }
            ?.takeIf { v -> voices.any { it.id == v } || (v == MINE && AppState.pref("adhan.mine.id") != null) } ?: voices.first().id
        set(v) { AppState.setPref("adhan.voice", v); apply() }

    /** The id of the own recording used for the adhan (and for Fajr), if any. */
    fun mineId(): String? = AppState.pref("adhan.mine.id")
    fun mineFajrId(): String? = AppState.pref("adhan.mineFajr.id")

    /** Use one of my recordings at prayer time ([forFajr]: at Fajr only). Keeps a copy on the phone. */
    suspend fun useMine(a: VoiceAdhan, forFajr: Boolean): Boolean {
        val k = if (forFajr) "adhan.mineFajr" else "adhan.mine"
        AppState.setPref("$k.id", a.id); AppState.setPref("$k.url", a.url)
        if (!forFajr) AppState.setPref("adhan.voice", MINE)
        apply()
        return ensureDownloaded(MINE)
    }

    /** My recording was deleted: stop using it (back to the first voice / the general Fajr adhan). */
    fun forgetMine(adhanId: String) {
        if (mineId() == adhanId) {
            AppState.setPref("adhan.mine.id", null); AppState.setPref("adhan.mine.url", null)
            if (AppState.pref("adhan.voice") == MINE) AppState.setPref("adhan.voice", null)
        }
        if (mineFajrId() == adhanId) { AppState.setPref("adhan.mineFajr.id", null); AppState.setPref("adhan.mineFajr.url", null) }
        LocalFiles.delete(mineFile(adhanId))
        apply()
    }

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
            if (bytes.size < (if (id == MINE || id == MINE_FAJR) 2_000 else 20_000)) false else { LocalFiles.write(file(id), bytes); apply(); true }
        } catch (e: Exception) {
            if (e is kotlinx.coroutines.CancellationException) throw e
            false
        } finally { _downloading.value = null }
    }

    /** Tell the alarm side which sound to use (local file first, the website link as a fallback). */
    fun apply() {
        // Recordings of earlier versions, no longer offered: free the space on the phone.
        listOf("makkah", "madinah", "egypt", "egypt-fajr", "mishary", "mishary-fajr", "turkish", "fajr")
            .forEach { old -> if (LocalFiles.exists("adhan/$old.mp3")) runCatching { LocalFiles.delete("adhan/$old.mp3") } }
        val id = voice
        fun local(v: String) = if (isDownloaded(v)) LocalFiles.url(file(v)) else null
        val fajr = fajrOf(id)
        PrayerAlarms.setSound(full, local(id), url(id), local(fajr), url(fajr))
    }
}
