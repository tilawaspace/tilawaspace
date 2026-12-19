package com.tilawaspace.app.data

import com.tilawaspace.app.AudioPlayer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/**
 * The kids' teaching mushaf (المصحف المعلّم): the sheikh reads, the children repeat after him. It has its
 * OWN audio player, separate from the app's Quran player — leaving kids mode stops it, and nothing from here
 * ever shows or keeps playing in the main app.
 *
 * Repetition: from ayah X to ayah Y, each ayah N times, the whole range M times (or non-stop), with an optional
 * pause after each ayah (as long as the ayah) for the child to repeat it.
 */
object KidsQuran {
    /**
     * [folder]: an everyayah.com recording. [server]: a whole-surah recording our server cuts per ayah
     * (api/v1/quran/audio/{server}/{surah}/{ayah}.mp3, ayah 0 = the basmala); surahs outside [surahs]
     * play in Al-Husary's teaching voice.
     */
    data class Voice(
        val id: String, val ar: String, val en: String, val hintAr: String, val hintEn: String,
        val folder: String = "", val server: String = "", val surahs: Set<Int>? = null,
    )

    val VOICES = listOf(
        Voice("minshawi_kids", "المنشاوي مع الأطفال", "Al-Minshawi with children", "الشيخ يقرأ والأطفال يردّدون خلفه", "The sheikh reads, children repeat after him", folder = "Minshawy_Teacher_128kbps"),
        Voice("azazi_kids", "الحسيني العزازي مع الأطفال", "Al-Husayni Al-Azazi with children", "صوت عالٍ واضح، والأطفال يردّدون خلفه (من المجادلة إلى الناس)", "Loud, clear voice, children repeat after him (Al-Mujadila to An-Nas)", server = "azazi-kids", surahs = (58..114).toSet()),
        Voice("husary_muallim", "الحصري — المصحف المعلّم", "Al-Husary — teaching mushaf", "قراءة متأنية مع مهلة للترديد", "Slow reading with time to repeat", folder = "Husary_Muallim_128kbps"),
        Voice("swaid_teach", "أيمن سويد — المصحف المعلّم", "Ayman Swaid — teaching mushaf", "تعليم واضح بأحكام التجويد، القرآن كاملًا", "Clear teaching with tajweed, the whole Quran", server = "swaid-teach"),
        Voice("muaiqly_teach", "ماهر المعيقلي — المصحف المعلّم", "Maher Al-Muaiqly — teaching mushaf", "الفاتحة وجزء عمّ (من النبأ إلى الناس)", "Al-Fatihah and Juz' Amma (An-Naba to An-Nas)", server = "muaiqly-teach", surahs = setOf(1) + (78..114)),
    )

    /** The voice that reads [surah]: the chosen one, or Al-Husary where it has no recording. */
    fun voiceFor(v: Voice, surah: Int): Voice = if (v.surahs == null || surah in v.surahs) v else VOICES.first { it.id == "husary_muallim" }

    data class Plan(
        val surah: Int,
        val from: Int,
        val to: Int,
        /** Times each ayah is played before the next one. */
        val ayahRepeat: Int = 1,
        /** Times the whole range is played; 0 = non-stop. */
        val rangeRepeat: Int = 1,
        /** A silence after each ayah (as long as it) for the child to repeat. */
        val pause: Boolean = false,
    )

    data class State(
        val plan: Plan,
        val ayah: Int,
        val ayahRound: Int,
        val rangeRound: Int,
        val playing: Boolean,
        /** The child's turn to repeat (the pause after the ayah). */
        val yourTurn: Boolean = false,
        val failed: Boolean = false,
    )

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var player: AudioPlayer? = null
    private var job: Job? = null
    private val _state = MutableStateFlow<State?>(null)
    val state: StateFlow<State?> = _state

    var voice: Voice
        get() = VOICES.firstOrNull { it.id == AppState.pref("kids.voice") } ?: VOICES.first()
        set(v) { AppState.setPref("kids.voice", v.id) }

    private fun pad(n: Int) = n.toString().padStart(3, '0')
    private fun url(v: Voice, surah: Int, ayah: Int) =
        if (v.server.isNotBlank()) "$SITE/api/v1/quran/audio/${v.server}/$surah/$ayah.mp3"
        else "https://everyayah.com/data/${v.folder}/${pad(surah)}${pad(ayah)}.mp3"

    private suspend fun playOnce(p: AudioPlayer, url: String): Boolean = suspendCancellableCoroutine { c ->
        p.play(url) { ok -> if (c.isActive) c.resume(ok) }
        c.invokeOnCancellation { p.pause() }
    }

    /** The pause for repeating can be switched while it plays: read live, no restart (no flicker, no cut). */
    private var livePause: Boolean? = null
    fun setPause(on: Boolean) {
        livePause = on
        _state.value = _state.value?.let { it.copy(plan = it.plan.copy(pause = on), yourTurn = it.yourTurn && on) }
    }

    fun start(plan: Plan, startAt: Int = plan.from) {
        // Restarting keeps the state on screen until the new one replaces it (no blink).
        job?.cancel(); job = null
        player?.release(); player = null
        livePause = plan.pause
        // Never two recitations at once: the app's own Quran player pauses.
        runCatching { QuranPlayer.pause() }
        val p = AudioPlayer().also { player = it }
        val v = voiceFor(voice, plan.surah)
        val ar = AppState.lang.value == "ar"
        MediaInfo.kids(plan.surah, if (ar) v.ar else v.en)
        job = scope.launch {
            var round = 1
            var errors = 0
            // Bismillah before a surah that starts from its first ayah (not At-Tawbah; Al-Fatihah has it as ayah 1).
            if (startAt == 1 && plan.from == 1 && plan.surah != 1 && plan.surah != 9) {
                _state.value = State(plan, 0, 1, 1, true)
                // The basmala as recorded with this surah (whole-surah recordings), else Al-Fatihah's first ayah.
                if (v.server.isNotBlank()) playOnce(p, url(v, plan.surah, 0)) else playOnce(p, url(v, 1, 1))
            }
            while (plan.rangeRepeat == 0 || round <= plan.rangeRepeat) {
                for (a in (if (round == 1) startAt.coerceIn(plan.from, plan.to) else plan.from)..plan.to) {
                    for (k in 1..plan.ayahRepeat.coerceAtLeast(1)) {
                        _state.value = State(plan, a, k, round, true)
                        val ok = playOnce(p, url(v, plan.surah, a))
                        if (!ok) {
                            errors++
                            if (errors >= 3) { _state.value = _state.value?.copy(playing = false, failed = true); return@launch }
                            delay(800)
                            continue
                        }
                        errors = 0
                        if (livePause ?: plan.pause) {
                            val ms = p.durationMs().takeIf { it > 0 } ?: 3000L
                            _state.value = State(plan.copy(pause = true), a, k, round, true, yourTurn = true)
                            delay(ms.coerceIn(1500L, 20_000L))
                        }
                    }
                }
                round++
            }
            _state.value = _state.value?.copy(playing = false, yourTurn = false)
            MediaInfo.clear()
        }
    }

    /** How far the current file has played (0..1), for the teaching circle's who-reads-now picture. */
    fun progress(): Float = player?.let { p -> val d = p.durationMs(); if (d > 0) (p.positionMs().toFloat() / d).coerceIn(0f, 1f) else 0f } ?: 0f
    fun positionMs(): Long = player?.positionMs() ?: 0L
    fun durationMs(): Long = player?.durationMs() ?: 0L

    fun pause() { job?.cancel(); job = null; player?.pause(); _state.value = _state.value?.copy(playing = false, yourTurn = false) }

    /** Continues from the current ayah with the same settings. */
    fun resume() {
        val s = _state.value ?: return
        start(s.plan, if (s.ayah == 0) s.plan.from else s.ayah)
    }

    /** Stops and forgets everything (leaving the kids' listening corner or kids mode). */
    fun stop() {
        job?.cancel(); job = null
        player?.release(); player = null
        _state.value = null
        MediaInfo.clear()
    }
}

/**
 * A remote's (or keyboard's) media keys: play/pause the recitation on screen — the kids' teaching mushaf
 * first, else the Quran player. True when something handled it.
 */
object RemoteKeys {
    /** What "play" does on the screen shown when nothing plays yet (the teaching mushaf: start its plan). */
    var startHere: (() -> Unit)? = null

    fun playPause(): Boolean {
        KidsQuran.state.value?.let { s -> if (s.playing) KidsQuran.pause() else KidsQuran.resume(); return true }
        startHere?.let { it(); return true }
        if (QuranPlayer.current.value != null) { QuranPlayer.toggle(); return true }
        return false
    }
    fun pause(): Boolean {
        KidsQuran.state.value?.let { s -> if (s.playing) KidsQuran.pause(); return true }
        if (QuranPlayer.playing.value) { QuranPlayer.pause(); return true }
        return false
    }
    fun play(): Boolean {
        KidsQuran.state.value?.let { s -> if (!s.playing) KidsQuran.resume(); return true }
        startHere?.let { it(); return true }
        if (QuranPlayer.current.value != null && !QuranPlayer.playing.value) { QuranPlayer.toggle(); return true }
        return false
    }
    fun stop(): Boolean {
        if (KidsQuran.state.value != null) { KidsQuran.stop(); return true }
        if (QuranPlayer.current.value != null) { QuranPlayer.stop(); return true }
        return false
    }
}
