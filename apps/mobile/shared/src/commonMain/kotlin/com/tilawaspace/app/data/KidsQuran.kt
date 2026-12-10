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
    /** [folder]: everyayah.com recording. */
    data class Voice(val id: String, val ar: String, val en: String, val hintAr: String, val hintEn: String, val folder: String)

    val VOICES = listOf(
        Voice("minshawi_kids", "المنشاوي مع الأطفال", "Al-Minshawi with children", "الشيخ يقرأ والأطفال يردّدون خلفه", "The sheikh reads, children repeat after him", "Minshawy_Teacher_128kbps"),
        Voice("husary_muallim", "الحصري — المصحف المعلّم", "Al-Husary — teaching mushaf", "قراءة متأنية مع مهلة للترديد", "Slow reading with time to repeat", "Husary_Muallim_128kbps"),
    )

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
    private fun url(v: Voice, surah: Int, ayah: Int) = "https://everyayah.com/data/${v.folder}/${pad(surah)}${pad(ayah)}.mp3"

    /** Plays one file to the end; true if it played. */
    private suspend fun playOnce(p: AudioPlayer, url: String): Boolean = suspendCancellableCoroutine { c ->
        p.play(url) { ok -> if (c.isActive) c.resume(ok) }
        c.invokeOnCancellation { p.pause() }
    }

    fun start(plan: Plan, startAt: Int = plan.from) {
        stop()
        // Never two recitations at once: the app's own Quran player pauses.
        runCatching { QuranPlayer.pause() }
        val p = AudioPlayer().also { player = it }
        val v = voice
        job = scope.launch {
            var round = 1
            var errors = 0
            // Bismillah before a surah that starts from its first ayah (not At-Tawbah; Al-Fatihah has it as ayah 1).
            if (startAt == 1 && plan.from == 1 && plan.surah != 1 && plan.surah != 9) {
                _state.value = State(plan, 0, 1, 1, true)
                playOnce(p, url(v, 1, 1))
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
                        if (plan.pause) {
                            val ms = p.durationMs().takeIf { it > 0 } ?: 3000L
                            _state.value = State(plan, a, k, round, true, yourTurn = true)
                            delay(ms.coerceIn(1500L, 20_000L))
                        }
                    }
                }
                round++
            }
            _state.value = _state.value?.copy(playing = false, yourTurn = false)
        }
    }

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
    }
}
