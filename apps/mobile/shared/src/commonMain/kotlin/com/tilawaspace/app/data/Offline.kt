package com.tilawaspace.app.data

import com.tilawaspace.app.LocalFiles
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Offline Quran: the full text (small, one tap) and each surah's recitation for the chosen reciter,
 * kept in the app's private storage. Reading and listening then work without internet.
 */
object Offline {
    fun textName(n: Int) = "quran/text/$n.json"
    private fun audioDir(r: Reciter) = "quran/audio/${r.id}"
    private fun pad(n: Int) = n.toString().padStart(3, '0')
    private fun audioName(r: Reciter, s: Int, a: Int) = "${audioDir(r)}/${pad(s)}${pad(a)}.mp3"
    private fun doneName(r: Reciter, s: Int) = "${audioDir(r)}/done-$s"

    fun localText(n: Int): SurahText? =
        LocalFiles.read(textName(n))?.let { runCatching { json.decodeFromString(SurahText.serializer(), it.decodeToString()) }.getOrNull() }

    fun localAudio(r: Reciter, s: Int, a: Int): String? = audioName(r, s, a).takeIf { LocalFiles.exists(it) }?.let { LocalFiles.url(it) }

    fun textCount(): Int = (1..114).count { LocalFiles.exists(textName(it)) }
    fun surahDownloaded(r: Reciter, s: Int) = LocalFiles.exists(doneName(r, s))
    fun downloadedSurahs(r: Reciter): Int = (1..114).count { surahDownloaded(r, it) }
    fun audioBytes(r: Reciter): Long = LocalFiles.size(audioDir(r))
    fun totalBytes(): Long = LocalFiles.size("quran")

    // ── Progress shown in the UI ──
    /** Text download progress 0..1 (null = not running). */
    private val _text = MutableStateFlow<Float?>(null)
    val textProgress: StateFlow<Float?> = _text
    /** "reciter:surah" → progress 0..1 for surahs being downloaded. */
    private val _audio = MutableStateFlow<Map<String, Float>>(emptyMap())
    val audioProgress: StateFlow<Map<String, Float>> = _audio
    /** Bumped after every finished/removed download so screens refresh their counts. */
    private val _version = MutableStateFlow(0)
    val version: StateFlow<Int> = _version
    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val jobs = mutableMapOf<String, Job>()
    fun key(r: Reciter, s: Int) = "${r.id}:$s"

    fun downloadText() {
        if (_text.value != null) return
        _error.value = null
        scope.launch {
            _text.value = 0f
            var done = 0
            runCatching {
                (1..114).chunked(6).forEach { batch ->
                    coroutineScope {
                        batch.map { n ->
                            async {
                                if (!LocalFiles.exists(textName(n))) LocalFiles.write(textName(n), AppState.api.surahTextRaw(n).encodeToByteArray())
                            }
                        }.awaitAll()
                    }
                    done += batch.size; _text.value = done / 114f
                }
            }.onFailure { _error.value = it.message }
            _text.value = null; _version.value++
        }
    }

    fun deleteText() { LocalFiles.delete("quran/text"); _version.value++ }

    fun downloadSurah(r: Reciter, s: Int) {
        val k = key(r, s)
        if (jobs[k]?.isActive == true || surahDownloaded(r, s)) return
        _error.value = null
        jobs[k] = scope.launch {
            val count = SURAHS[s - 1].ayahs
            // Surahs other than Al-Fatihah and At-Tawbah start with the basmala (recited from 1:1).
            val list = (1..count).map { s to it } + (if (s != 1 && s != 9) listOf(1 to 1) else emptyList())
            var done = 0
            _audio.value = _audio.value + (k to 0f)
            val ok = runCatching {
                list.chunked(4).forEach { batch ->
                    if (!isActive) return@forEach
                    coroutineScope {
                        batch.map { (ss, a) ->
                            async {
                                val name = audioName(r, ss, a)
                                if (!LocalFiles.exists(name)) {
                                    val bytes = ayahAudio(r, ss, a).firstNotNullOfOrNull { url -> runCatching { AppState.api.download(url) }.getOrNull()?.takeIf { it.size > 1000 } }
                                        ?: throw IllegalStateException("audio $ss:$a")
                                    LocalFiles.write(name, bytes)
                                }
                            }
                        }.awaitAll()
                    }
                    done += batch.size; _audio.value = _audio.value + (k to done.toFloat() / list.size)
                }
            }.onFailure { _error.value = it.message }.isSuccess
            if (ok && isActive && done == list.size) LocalFiles.write(doneName(r, s), byteArrayOf(1))
            _audio.value = _audio.value - k; jobs.remove(k); _version.value++
        }
    }

    /** Queue every surah (they download a few at a time). */
    fun downloadAll(r: Reciter) {
        scope.launch {
            for (s in 1..114) {
                if (surahDownloaded(r, s)) continue
                downloadSurah(r, s)
                jobs[key(r, s)]?.join()
            }
        }
    }

    fun cancel(r: Reciter, s: Int) { jobs.remove(key(r, s))?.cancel(); _audio.value = _audio.value - key(r, s) }

    fun deleteSurah(r: Reciter, s: Int) {
        cancel(r, s)
        val count = SURAHS[s - 1].ayahs
        (1..count).forEach { LocalFiles.delete(audioName(r, s, it)) }
        LocalFiles.delete(doneName(r, s))
        _version.value++
    }

    fun deleteReciter(r: Reciter) { jobs.keys.filter { it.startsWith("${r.id}:") }.forEach { jobs.remove(it)?.cancel() }; LocalFiles.delete(audioDir(r)); _version.value++ }
}
