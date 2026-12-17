package com.tilawaspace.app.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.datetime.Clock
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/** One remembrance on the tasbih: [target] 0 = an open count with no target. */
@Serializable
data class Dhikr(val id: String, val ar: String, val en: String, val target: Int)

/**
 * Everything the tasbih remembers. The same JSON is read and written by the app and the home-screen
 * widgets (Android: "widgets" preferences, key "tasbih"; iOS: the App Group), so counting on the
 * widget and in the app is one count. [items] and [program] are written by the app so the widgets
 * know the texts without the app running.
 */
@Serializable
data class TasbihState(
    /** The remembrance being counted. */
    val cur: String = "subhan",
    /** Count in the current round. */
    val count: Int = 0,
    /** Rounds completed (or, in the after-prayer program, whole programs completed) since the last reset. */
    val rounds: Int = 0,
    /** Step of the after-prayer program, -1 when counting a single remembrance. */
    val seq: Int = -1,
    val items: List<Dhikr> = emptyList(),
    val program: List<Dhikr> = emptyList(),
    /** The member's own remembrances. */
    val custom: List<Dhikr> = emptyList(),
    /** Targets the member changed (by remembrance id). */
    val targets: Map<String, Int> = emptyMap(),
    /** Today's date (yyyy-mm-dd) and today's total. */
    val day: String = "",
    val today: Int = 0,
    val total: Long = 0,
    /** All-time total for each remembrance. */
    val per: Map<String, Long> = emptyMap(),
    /** Total of each of the last 60 days. */
    val days: Map<String, Int> = emptyMap(),
    val vibrate: Boolean = true,
    val volumeKeys: Boolean = false,
    val lang: String = "ar",
)

/** What a tap did, for the feedback: a plain count, a finished round, a program step, the whole program. */
enum class TasbihEvent { COUNT, ROUND, STEP, PROGRAM }

/**
 * The tasbih rules, as pure functions on [TasbihState] (and on its JSON, for the Android widget).
 * When a round reaches its target it stays there (shown complete); the next tap starts the next round
 * — or, in the after-prayer program, the next remembrance.
 */
object TasbihEngine {
    val PRESETS = listOf(
        Dhikr("subhan", "سُبْحَانَ اللَّهِ", "SubhanAllah — Glory be to Allah", 33),
        Dhikr("hamd", "الْحَمْدُ لِلَّهِ", "Alhamdulillah — All praise is for Allah", 33),
        Dhikr("takbir", "اللَّهُ أَكْبَرُ", "Allahu Akbar — Allah is the Greatest", 33),
        Dhikr("tahlil", "لَا إِلَهَ إِلَّا اللَّهُ", "La ilaha illa Allah — None is worthy of worship but Allah", 100),
        Dhikr("istighfar", "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", "Astaghfirullah wa atubu ilayh — I seek Allah's forgiveness and repent to Him", 100),
        Dhikr("salawat", "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", "Allahumma salli wa sallim 'ala nabiyyina Muhammad ﷺ", 100),
        Dhikr("subhan_bihamdihi", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "SubhanAllahi wa bihamdihi — Glory and praise be to Allah", 100),
        Dhikr("subhan_azim", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ", "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim", 100),
        Dhikr("baqiyat", "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ", "SubhanAllah, walhamdulillah, wa la ilaha illa Allah, wallahu Akbar", 100),
        Dhikr("hawqala", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "La hawla wa la quwwata illa billah", 100),
        Dhikr("tahlil_full", "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", "La ilaha illa Allahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa 'ala kulli shay'in qadir", 100),
        Dhikr("yunus", "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ", "La ilaha illa anta subhanaka inni kuntu minaz-zalimin", 100),
        Dhikr("hasbi", "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", "Hasbiyallahu la ilaha illa huwa, 'alayhi tawakkaltu wa huwa Rabbul-'Arshil-'Azim", 7),
        Dhikr("free", "عدّاد حر", "Free count", 0),
    )

    /**
     * After the prayer (Sahih Muslim 597): SubhanAllah 33, Alhamdulillah 33, Allahu Akbar 33, and
     * "La ilaha illa Allahu wahdahu…" once to complete the hundred.
     */
    val PROGRAM: List<Dhikr> = listOf("subhan" to 33, "hamd" to 33, "takbir" to 33, "tahlil_full" to 1)
        .map { (id, n) -> PRESETS.first { it.id == id }.copy(target = n) }

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    fun decode(raw: String?): TasbihState =
        raw?.let { runCatching { json.decodeFromString(TasbihState.serializer(), it) }.getOrNull() } ?: TasbihState()

    fun encode(s: TasbihState): String = json.encodeToString(TasbihState.serializer(), s)

    fun todayString(): String = Clock.System.todayIn(TimeZone.currentSystemDefault()).toString()

    /** Every remembrance on offer, with the member's targets (presets, then their own). */
    fun all(s: TasbihState): List<Dhikr> = (PRESETS + s.custom).map { d -> s.targets[d.id]?.let { d.copy(target = it) } ?: d }

    /** The remembrance being counted, with its target (a program step's own target in the program). */
    fun current(s: TasbihState): Dhikr {
        if (s.seq >= 0) (s.program.ifEmpty { PROGRAM }).getOrNull(s.seq)?.let { return it }
        return all(s).firstOrNull { it.id == s.cur } ?: s.items.firstOrNull { it.id == s.cur } ?: PRESETS[0]
    }

    /** The texts and the program the widgets need, and today's date (a new day starts at zero). */
    fun prepared(s: TasbihState, lang: String = s.lang, today: String = todayString()): TasbihState =
        rollDay(s, today).copy(items = all(s), program = PROGRAM, lang = lang)

    private fun rollDay(s: TasbihState, today: String) = if (s.day == today) s else s.copy(day = today, today = 0)

    private fun addTo(s: TasbihState, n: Int): TasbihState {
        val keep = (s.days + (s.day to ((s.days[s.day] ?: 0) + n).coerceAtLeast(0))).entries.sortedBy { it.key }.takeLast(60).associate { it.key to it.value }
        return s.copy(
            today = (s.today + n).coerceAtLeast(0),
            total = (s.total + n).coerceAtLeast(0),
            per = s.per + (s.cur to ((s.per[s.cur] ?: 0) + n).coerceAtLeast(0)),
            days = keep,
        )
    }

    fun tap(state: TasbihState, today: String = todayString()): Pair<TasbihState, TasbihEvent> {
        var s = rollDay(state, today)
        val program = s.program.ifEmpty { PROGRAM }
        val target = current(s).target
        if (target > 0 && s.count >= target) {
            // The finished round stays on screen until this tap: start the next one (or the next step).
            s = if (s.seq >= 0) {
                val next = if (s.seq + 1 < program.size) s.seq + 1 else 0
                s.copy(seq = next, cur = program[next].id, count = 0)
            } else s.copy(count = 0)
        }
        s = addTo(s.copy(count = s.count + 1), 1)
        val t = current(s).target
        if (t <= 0 || s.count != t) return s to TasbihEvent.COUNT
        return when {
            s.seq < 0 -> s.copy(rounds = s.rounds + 1) to TasbihEvent.ROUND
            s.seq == program.size - 1 -> s.copy(rounds = s.rounds + 1) to TasbihEvent.PROGRAM
            else -> s to TasbihEvent.STEP
        }
    }

    /** Take back the last count (a finished round is no longer counted as finished). */
    fun undo(state: TasbihState): TasbihState {
        if (state.count <= 0) return state
        val t = current(state).target
        val wasDone = t > 0 && state.count == t && (state.seq < 0 || state.seq == (state.program.ifEmpty { PROGRAM }).size - 1)
        return addTo(state.copy(count = state.count - 1, rounds = if (wasDone) (state.rounds - 1).coerceAtLeast(0) else state.rounds), -1)
    }

    /** Start the current remembrance (or the program) again from zero; the totals stay. */
    fun reset(s: TasbihState): TasbihState =
        if (s.seq >= 0) s.copy(seq = 0, cur = (s.program.ifEmpty { PROGRAM })[0].id, count = 0, rounds = 0)
        else s.copy(count = 0, rounds = 0)

    fun select(s: TasbihState, id: String): TasbihState = s.copy(cur = id, seq = -1, count = 0, rounds = 0)

    fun startProgram(s: TasbihState): TasbihState = s.copy(seq = 0, cur = PROGRAM[0].id, count = 0, rounds = 0)

    /** The next remembrance in the list (the widget's "next" button); in the program, the next step. */
    fun next(s: TasbihState): TasbihState {
        if (s.seq >= 0) {
            val program = s.program.ifEmpty { PROGRAM }
            val n = (s.seq + 1) % program.size
            return s.copy(seq = n, cur = program[n].id, count = 0)
        }
        val list = s.items.ifEmpty { all(s) }
        val i = list.indexOfFirst { it.id == s.cur }
        return select(s, list[(i + 1).mod(list.size)].id)
    }

    // The Android widget works on the stored JSON directly.
    fun tapJson(raw: String?): Pair<String, TasbihEvent> = tap(decode(raw)).let { (s, e) -> encode(s) to e }
    fun undoJson(raw: String?): String = encode(undo(decode(raw)))
    fun nextJson(raw: String?): String = encode(next(decode(raw)))
}

/** The tasbih in the app: the state, kept in the store the widgets share. */
object Tasbih {
    private val _state = MutableStateFlow(TasbihState())
    val state: StateFlow<TasbihState> = _state

    /** Read the store again (the widget may have counted meanwhile). */
    fun reload() {
        val raw = com.tilawaspace.app.TasbihStore.read()
        val s = TasbihEngine.prepared(TasbihEngine.decode(raw), lang = AppState.lang.value)
        _state.value = s
        if (raw == null || TasbihEngine.decode(raw) != s) com.tilawaspace.app.TasbihStore.write(TasbihEngine.encode(s))
    }

    private fun set(s: TasbihState) {
        val ready = s.copy(items = TasbihEngine.all(s), program = TasbihEngine.PROGRAM, lang = AppState.lang.value)
        _state.value = ready
        com.tilawaspace.app.TasbihStore.write(TasbihEngine.encode(ready))
    }

    fun tap(): TasbihEvent {
        // Always count on the latest stored state, so a count made on the widget is never lost.
        val stored = TasbihEngine.decode(com.tilawaspace.app.TasbihStore.read() ?: TasbihEngine.encode(_state.value))
        val (s, e) = TasbihEngine.tap(stored)
        set(s)
        return e
    }

    fun undo() = set(TasbihEngine.undo(latest()))
    fun reset() = set(TasbihEngine.reset(latest()))
    fun select(id: String) = set(TasbihEngine.select(latest(), id))
    fun startProgram() = set(TasbihEngine.startProgram(latest()))
    fun next() = set(TasbihEngine.next(latest()))
    fun setTarget(id: String, target: Int) = latest().let { s -> set(s.copy(targets = s.targets + (id to target.coerceIn(0, 100_000)))) }
    fun setVibrate(on: Boolean) = set(latest().copy(vibrate = on))
    fun setVolumeKeys(on: Boolean) = set(latest().copy(volumeKeys = on))

    fun addCustom(ar: String, target: Int): String {
        val s = latest()
        val id = "c" + Clock.System.now().toEpochMilliseconds().toString(36)
        set(TasbihEngine.select(s.copy(custom = s.custom + Dhikr(id, ar.trim(), ar.trim(), target.coerceIn(0, 100_000))), id))
        return id
    }

    fun removeCustom(id: String) {
        val s = latest()
        val left = s.copy(custom = s.custom.filterNot { it.id == id }, targets = s.targets - id, per = s.per - id)
        set(if (s.cur == id && s.seq < 0) TasbihEngine.select(left, TasbihEngine.PRESETS[0].id) else left)
    }

    private fun latest(): TasbihState = TasbihEngine.decode(com.tilawaspace.app.TasbihStore.read() ?: TasbihEngine.encode(_state.value))
}
