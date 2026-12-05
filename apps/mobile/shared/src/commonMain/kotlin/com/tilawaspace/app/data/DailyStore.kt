package com.tilawaspace.app.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.datetime.Clock

/**
 * Verse + remembrance of the day and the azkar, held in memory for the whole app and filled at once from
 * the copy saved on the phone — so the home card never blinks when it scrolls in and out of view and shows
 * at once on launch (also offline). The server refreshes it in the background, at most once an hour.
 */
object DailyStore {
    private const val AYAH_KEY = "daily.ayah.v1"
    private val _daily = MutableStateFlow<Daily?>(null)
    private val _ayahText = MutableStateFlow<String?>(null)
    private var restored = false
    private var lastFetch = 0L

    val daily: StateFlow<Daily?> get() { restore(); return _daily }
    /** Arabic text of the verse of the day. */
    val ayahText: StateFlow<String?> get() { restore(); return _ayahText }

    private fun restore() {
        if (restored) return
        restored = true
        if (Demo.on) return
        _daily.value = AppState.pref("daily.v1")?.let { runCatching { json.decodeFromString(Daily.serializer(), it) }.getOrNull() }
        val d = _daily.value
        _ayahText.value = AppState.pref(AYAH_KEY)?.takeIf { d != null && it.startsWith("${d.ayah.surah.number}:${d.ayah.ayah}|") }?.substringAfter('|')
    }

    /** Fetch a fresh copy when the saved one is older than an hour (or missing). */
    suspend fun refresh(force: Boolean = false) {
        restore()
        val now = Clock.System.now().toEpochMilliseconds()
        if (!force && _daily.value != null && now - lastFetch < 3_600_000) return
        lastFetch = now
        val d = runCatching { AppState.api.daily() }.getOrNull() ?: return
        _daily.value = d
        val key = "${d.ayah.surah.number}:${d.ayah.ayah}"
        if (_ayahText.value == null || AppState.pref(AYAH_KEY)?.startsWith("$key|") != true) {
            runCatching { QuranText.get(d.ayah.surah.number).ayahs.getOrNull(d.ayah.ayah - 1) }.getOrNull()?.let { txt ->
                _ayahText.value = txt
                if (!Demo.on) AppState.setPref(AYAH_KEY, "$key|$txt")
            }
        }
    }
}
