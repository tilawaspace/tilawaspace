package com.tilawaspace.app.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.datetime.Clock
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.atStartOfDayIn
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.todayIn
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.Json

enum class TaskGroup { FARD, SUNNAH, TODAY, MINE }

/** What tapping a task's shortcut opens. */
enum class TaskLink { NONE, AZKAR, QURAN, KAHF, MULK, QIBLA }

data class DayTask(
    val id: String,
    val ar: String,
    val en: String,
    val group: TaskGroup,
    val emoji: String,
    val hintAr: String = "",
    val hintEn: String = "",
    /** Taps needed (100 for istighfar…); 1 = a simple check. */
    val target: Int = 1,
    /** The obligatory prayers (and sunrise): always on the list, can't be removed. */
    val fixed: Boolean = false,
    /** Suggested tasks the person hasn't switched on start hidden. */
    val defaultOn: Boolean = true,
    val link: TaskLink = TaskLink.NONE,
    /** Prayer-time key (fajr, sunrise, …) to show its time next to the task. */
    val prayer: String? = null,
    /** When it belongs in the day (null = any time): from a prayer time (+ minutes) until another ("eod" = midnight). */
    val window: Window? = null,
)

data class Window(val from: String, val fromMin: Int = 0, val to: String)

/** Where a task stands right now. */
enum class TaskTime { ANYTIME, LOCKED, OPEN, PASSED }

@Serializable
data class CustomTask(val id: String, val title: String)

/**
 * The Muslim's daily tasks: the five obligatory prayers (fixed), sunnah and adhkar suggestions the person
 * can switch on/off, tasks of the day (Friday's Al-Kahf, Monday/Thursday and the white days' fasting,
 * Ramadan, Arafah, Ashura…) and the person's own tasks. Kept on the phone (works offline).
 */
object DailyTasks {
    private val json = Json { ignoreUnknownKeys = true }
    private val _version = MutableStateFlow(0)
    /** Bumps on every change so screens and the home card refresh. */
    val version: StateFlow<Int> = _version

    val FARD = listOf(
        DayTask("fajr", "صلاة الفجر", "Fajr prayer", TaskGroup.FARD, "🌅", "ركعتان", "2 rak'ahs", fixed = true, prayer = "fajr", window = Window("fajr", 0, "sunrise")),
        DayTask("dhuhr", "صلاة الظهر", "Dhuhr prayer", TaskGroup.FARD, "🕛", "أربع ركعات", "4 rak'ahs", fixed = true, prayer = "dhuhr", window = Window("dhuhr", 0, "asr")),
        DayTask("asr", "صلاة العصر", "Asr prayer", TaskGroup.FARD, "🌤️", "أربع ركعات", "4 rak'ahs", fixed = true, prayer = "asr", window = Window("asr", 0, "maghrib")),
        DayTask("maghrib", "صلاة المغرب", "Maghrib prayer", TaskGroup.FARD, "🌇", "ثلاث ركعات", "3 rak'ahs", fixed = true, prayer = "maghrib", window = Window("maghrib", 0, "isha")),
        DayTask("isha", "صلاة العشاء", "Isha prayer", TaskGroup.FARD, "🌙", "أربع ركعات", "4 rak'ahs", fixed = true, prayer = "isha", window = Window("isha", 0, "eod")),
    )
    /** The five obligatory prayers (the streak counts days with all five). */
    val FIVE = listOf("fajr", "dhuhr", "asr", "maghrib", "isha")

    val SUGGESTED = listOf(
        DayTask("sunrise", "صلاة الشروق (الضحى)", "Sunrise (Duha) prayer", TaskGroup.SUNNAH, "☀️", "بعد الشروق بربع ساعة · ركعتان أو أكثر", "15 min after sunrise · 2+ rak'ahs", prayer = "sunrise", window = Window("sunrise", 15, "dhuhr")),
        DayTask("morning", "أذكار الصباح", "Morning adhkar", TaskGroup.SUNNAH, "🌄", "بعد الفجر — وأفضلها قبل الشروق", "After Fajr — best before sunrise", link = TaskLink.AZKAR, window = Window("fajr", 0, "dhuhr")),
        DayTask("evening", "أذكار المساء", "Evening adhkar", TaskGroup.SUNNAH, "🌆", "بعد العصر — وأفضلها قبل المغرب", "After Asr — best before Maghrib", link = TaskLink.AZKAR, window = Window("asr", 0, "isha")),
        DayTask("istighfar", "الاستغفار ١٠٠ مرة", "Istighfar ×100", TaskGroup.SUNNAH, "🤲", "«أستغفر الله وأتوب إليه»", "\"Astaghfirullah wa atubu ilayh\"", target = 100),
        DayTask("wird", "الورد القرآني", "Daily Quran wird", TaskGroup.SUNNAH, "📖", "ولو صفحة واحدة كل يوم", "Even one page a day", link = TaskLink.QURAN),
        DayTask("parents", "برّ الوالدين", "Honour your parents", TaskGroup.SUNNAH, "🤲", "إن كانا حيّين فبرّهما وصِلهما، وإن توفّاهما الله فادعُ لهما بالرحمة", "If alive, be good to them; if Allah has taken them, pray for His mercy on them"),
        DayTask("rawatib", "السنن الرواتب", "Sunnah prayers (rawatib)", TaskGroup.SUNNAH, "🕌", "١٢ ركعة: ٢ قبل الفجر، ٤ قبل الظهر و٢ بعده، ٢ بعد المغرب، ٢ بعد العشاء", "12 rak'ahs: 2 before Fajr, 4 before & 2 after Dhuhr, 2 after Maghrib, 2 after Isha"),
        DayTask("tasbih", "التسبيح بعد الصلوات", "Tasbih after prayers", TaskGroup.SUNNAH, "📿", "سبحان الله ٣٣ · الحمد لله ٣٣ · الله أكبر ٣٤", "SubhanAllah 33 · Alhamdulillah 33 · Allahu akbar 34"),
        DayTask("salawat", "الصلاة على النبي ﷺ ١٠٠ مرة", "Salawat on the Prophet ﷺ ×100", TaskGroup.SUNNAH, "💚", "«اللهم صلِّ وسلم على نبينا محمد»", "\"Allahumma salli wa sallim 'ala nabiyyina Muhammad\"", target = 100),
        DayTask("witr", "صلاة الوتر", "Witr prayer", TaskGroup.SUNNAH, "✨", "بعد العشاء — ختام صلاة الليل", "After Isha — to close the night prayer", window = Window("isha", 0, "eod")),
        DayTask("mulk", "سورة الملك قبل النوم", "Surat Al-Mulk before sleep", TaskGroup.SUNNAH, "🌌", "المنجية من عذاب القبر", "The protector from the grave's punishment", defaultOn = false, link = TaskLink.MULK, window = Window("isha", 0, "eod")),
        DayTask("sleep", "أذكار النوم", "Bedtime adhkar", TaskGroup.SUNNAH, "😴", "آية الكرسي والمعوذات", "Ayat al-Kursi and the Mu'awwidhat", defaultOn = false, link = TaskLink.AZKAR, window = Window("isha", 0, "eod")),
        DayTask("qiyam", "قيام الليل", "Night prayer (Qiyam)", TaskGroup.SUNNAH, "🌠", "ولو ركعتين في الثلث الأخير", "Even two rak'ahs in the last third", defaultOn = false, window = Window("isha", 0, "eod")),
        DayTask("sadaqa", "صدقة اليوم", "Today's charity", TaskGroup.SUNNAH, "🎁", "ولو بشق تمرة", "Even half a date", defaultOn = false),
    )

    // -------------------------------------------------------------- Calendar

    fun today(): LocalDate = Clock.System.todayIn(Prayer.place()?.tz?.let { runCatching { TimeZone.of(it) }.getOrNull() } ?: TimeZone.currentSystemDefault())

    /** Hijri day/month/year: from the saved prayer times (Umm al-Qura, from the server), else calculated. */
    fun hijri(date: LocalDate): Triple<Int, Int, Int> {
        val p = Prayer.place()
        val h = p?.let { Prayer.cached(it, date.toString(), AppState.lang.value) }?.hijri
            ?: p?.let { Prayer.cached(it, date.toString(), if (AppState.lang.value == "ar") "en" else "ar") }?.hijri
        if (h != null && h.day > 0 && h.month > 0) return Triple(h.day, h.month, h.year)
        return tabularHijri(date)
    }

    /** The arithmetic (tabular) Islamic calendar — within a day of Umm al-Qura; used only without saved times. */
    private fun tabularHijri(date: LocalDate): Triple<Int, Int, Int> {
        val jd = date.toEpochDays() + 2440588 // Julian day number
        var l = jd - 1948440 + 10632
        val n = (l - 1) / 10631
        l = l - 10631 * n + 354
        val j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238)
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29
        val m = (24 * l) / 709
        val d = l - (709 * m) / 24
        val y = 30 * n + j - 30
        return Triple(d, m, y)
    }

    /** Tasks that belong to this particular day (Friday, fasting days, Ramadan…). */
    fun special(date: LocalDate): List<DayTask> {
        val (hd, hm, _) = hijri(date)
        val out = mutableListOf<DayTask>()
        if (hm == 9) {
            out += DayTask("ramadan", "صيام رمضان", "Ramadan fast", TaskGroup.TODAY, "🌙", "فريضة", "Obligatory", fixed = true)
            out += DayTask("taraweeh", "صلاة التراويح", "Taraweeh prayer", TaskGroup.TODAY, "🕌", "قيام رمضان", "Ramadan night prayer", window = Window("isha", 0, "eod"))
        }
        if (date.dayOfWeek == DayOfWeek.FRIDAY) {
            out += DayTask("kahf", "قراءة سورة الكهف", "Read Surat Al-Kahf", TaskGroup.TODAY, "🕋", "نورٌ ما بين الجمعتين", "A light between the two Fridays", link = TaskLink.KAHF)
            out += DayTask("jumuah", "صلاة الجمعة والتبكير إليها", "Jumu'ah — go early", TaskGroup.TODAY, "🕌", "والغسل والطيب", "With ghusl and perfume", window = Window("dhuhr", 0, "asr"))
            out += DayTask("fridaySalawat", "الإكثار من الصلاة على النبي ﷺ", "Plenty of salawat on the Prophet ﷺ", TaskGroup.TODAY, "💚", "يوم الجمعة", "On Friday")
            out += DayTask("fridayDua", "الدعاء في ساعة الإجابة", "Du'a in the hour of answer", TaskGroup.TODAY, "🤲", "آخر ساعة بعد العصر", "The last hour after Asr", window = Window("asr", 0, "maghrib"))
        }
        if (hm != 9) {
            when {
                hm == 12 && hd == 9 -> out += DayTask("arafah", "صيام يوم عرفة", "Fast the Day of Arafah", TaskGroup.TODAY, "⛰️", "يكفّر سنتين", "Expiates two years")
                hm == 1 && hd == 10 -> out += DayTask("ashura", "صيام يوم عاشوراء", "Fast the Day of Ashura", TaskGroup.TODAY, "🌊", "يكفّر سنة ماضية", "Expiates the past year")
                hm == 1 && hd == 9 -> out += DayTask("tasua", "صيام تاسوعاء", "Fast the 9th of Muharram", TaskGroup.TODAY, "🌊", "مع عاشوراء", "With Ashura")
                hm == 12 && hd == 10 -> {}
                hd in 13..15 -> out += DayTask("white", "صيام الأيام البيض", "Fast the White Days", TaskGroup.TODAY, "🌕", "${hd} من الشهر الهجري", "Day $hd of the Hijri month")
                date.dayOfWeek == DayOfWeek.MONDAY -> out += DayTask("monday", "صيام الاثنين", "Monday fast", TaskGroup.TODAY, "🌿", "سنة", "Sunnah")
                date.dayOfWeek == DayOfWeek.THURSDAY -> out += DayTask("thursday", "صيام الخميس", "Thursday fast", TaskGroup.TODAY, "🌿", "سنة", "Sunnah")
            }
            if (hm == 12 && hd in 1..10) out += DayTask("dhulhijjah", "التكبير والعمل الصالح في العشر", "Takbir & good deeds in the ten days", TaskGroup.TODAY, "🕋", "أفضل أيام الدنيا", "The best days of the year")
        }
        return out
    }

    /** A reminder for tomorrow when it is a fasting day (people need to know the night before). */
    fun tomorrowNote(date: LocalDate, ar: Boolean): String? {
        val t = date.plus(DatePeriod(days = 1))
        val (hd, hm, _) = hijri(t)
        return when {
            hm == 9 && hd == 1 -> if (ar) "غدًا أول رمضان — انوِ الصيام 🌙" else "Tomorrow is the 1st of Ramadan — intend to fast 🌙"
            hm == 9 -> null
            hm == 12 && hd == 9 -> if (ar) "غدًا يوم عرفة — صيامه يكفّر سنتين" else "Tomorrow is Arafah — fasting it expiates two years"
            hm == 1 && hd == 10 -> if (ar) "غدًا عاشوراء — يُستحب صيامه" else "Tomorrow is Ashura — fasting is recommended"
            hd in 13..15 -> if (ar) "غدًا من الأيام البيض — يُستحب صيامه" else "Tomorrow is one of the White Days — fasting is recommended"
            t.dayOfWeek == DayOfWeek.MONDAY -> if (ar) "غدًا الاثنين — يُستحب صيامه" else "Tomorrow is Monday — a sunnah fast"
            t.dayOfWeek == DayOfWeek.THURSDAY -> if (ar) "غدًا الخميس — يُستحب صيامه" else "Tomorrow is Thursday — a sunnah fast"
            t.dayOfWeek == DayOfWeek.FRIDAY -> if (ar) "غدًا الجمعة — لا تنسَ سورة الكهف" else "Tomorrow is Friday — don't forget Al-Kahf"
            else -> null
        }
    }

    // -------------------------------------------------------------- Lists

    fun enabledSuggestions(): List<DayTask> {
        val on = AppState.pref("tasks.on")?.split(',')?.filter { it.isNotBlank() }?.toSet()
        val off = AppState.pref("tasks.off")?.split(',')?.filter { it.isNotBlank() }?.toSet().orEmpty()
        return SUGGESTED.filter { (it.defaultOn && it.id !in off) || (on != null && it.id in on) }
    }

    fun isOn(id: String) = enabledSuggestions().any { it.id == id }

    fun setOn(id: String, value: Boolean) {
        val on = AppState.pref("tasks.on")?.split(',')?.filter { it.isNotBlank() }?.toMutableSet() ?: mutableSetOf()
        val off = AppState.pref("tasks.off")?.split(',')?.filter { it.isNotBlank() }?.toMutableSet() ?: mutableSetOf()
        if (value) { on += id; off -= id } else { off += id; on -= id }
        AppState.setPref("tasks.on", on.joinToString(",")); AppState.setPref("tasks.off", off.joinToString(","))
        _version.value++
    }

    fun custom(): List<CustomTask> = AppState.pref("tasks.custom")?.let {
        runCatching { json.decodeFromString(ListSerializer(CustomTask.serializer()), it) }.getOrNull()
    }.orEmpty()

    fun addCustom(title: String) {
        val t = title.trim().take(80).takeIf { it.isNotEmpty() } ?: return
        val list = custom() + CustomTask("c" + Clock.System.now().toEpochMilliseconds(), t)
        AppState.setPref("tasks.custom", json.encodeToString(ListSerializer(CustomTask.serializer()), list))
        _version.value++
    }

    fun removeCustom(id: String) {
        AppState.setPref("tasks.custom", json.encodeToString(ListSerializer(CustomTask.serializer()), custom().filterNot { it.id == id }))
        _version.value++
    }

    /** Everything on today's list, in order: obligatory, sunnah & adhkar, today's own, mine. */
    fun forDay(date: LocalDate, ar: Boolean): List<DayTask> =
        FARD + enabledSuggestions() + special(date) +
            custom().map { DayTask(it.id, it.title, it.title, TaskGroup.MINE, "📌") }

    // -------------------------------------------------------------- Progress

    private fun key(date: LocalDate) = "tasks.day.$date"
    private val countsSer = MapSerializer(String.serializer(), Int.serializer())

    fun counts(date: LocalDate): Map<String, Int> = if (Demo.on) demoCounts(date) else AppState.pref(key(date))?.let {
        runCatching { json.decodeFromString(countsSer, it) }.getOrNull()
    }.orEmpty()

    /** Sample progress for the store screenshots (demo mode): a week of prayers kept, today half done. */
    private fun demoCounts(date: LocalDate): Map<String, Int> {
        val back = (today().toEpochDays() - date.toEpochDays())
        if (back < 0 || back > 13) return emptyMap()
        val five = FIVE.associateWith { 1 }
        return if (back == 0) mapOf("fajr" to 1, "dhuhr" to 1, "sunrise" to 1, "morning" to 1, "wird" to 1, "parents" to 1, "istighfar" to 63)
        else five + listOf("morning", "evening", "wird", "istighfar", "witr", "rawatib").take((6 - back.toInt()).coerceAtLeast(1)).associateWith { if (it == "istighfar") 100 else 1 }
    }

    private fun save(date: LocalDate, m: Map<String, Int>) {
        AppState.setPref(key(date), json.encodeToString(countsSer, m.filterValues { it > 0 }))
        _version.value++
    }

    fun count(date: LocalDate, id: String) = counts(date)[id] ?: 0
    fun isDone(date: LocalDate, t: DayTask) = count(date, t.id) >= t.target

    /** A check task flips; a counter task adds one (up to its target). */
    fun tap(date: LocalDate, t: DayTask) {
        val m = counts(date).toMutableMap()
        val c = m[t.id] ?: 0
        m[t.id] = if (t.target <= 1) (if (c >= 1) 0 else 1) else minOf(t.target, c + 1)
        save(date, m)
    }

    fun setCount(date: LocalDate, t: DayTask, value: Int) {
        val m = counts(date).toMutableMap(); m[t.id] = value.coerceIn(0, t.target); save(date, m)
    }

    /** Days in a row (up to today) with all five obligatory prayers ticked; today counts once it's complete. */
    fun streak(today: LocalDate): Int {
        fun full(d: LocalDate) = counts(d).let { m -> FIVE.all { (m[it] ?: 0) >= 1 } }
        var d = if (full(today)) today else today.minus(DatePeriod(days = 1))
        var n = 0
        while (n < 3650 && full(d)) { n++; d = d.minus(DatePeriod(days = 1)) }
        return n
    }

    /** Completion (0..1) of a day's whole list — for the 7-day strip. */
    fun ratio(date: LocalDate, ar: Boolean): Float {
        val list = forDay(date, ar)
        if (list.isEmpty()) return 0f
        val m = counts(date)
        return list.count { (m[it.id] ?: 0) >= it.target }.toFloat() / list.size
    }

    // -------------------------------------------------------------- Time of day

    /** The saved prayer times of [date] (any language), for the time windows. */
    fun timesFor(date: LocalDate): PrayerTimes? {
        val p = Prayer.place() ?: return null
        return Prayer.cached(p, date.toString(), AppState.lang.value) ?: Prayer.cached(p, date.toString(), if (AppState.lang.value == "ar") "en" else "ar")
    }

    private fun zone(): TimeZone = Prayer.place()?.tz?.let { runCatching { TimeZone.of(it) }.getOrNull() } ?: TimeZone.currentSystemDefault()

    private fun at(times: PrayerTimes, date: LocalDate, key: String): kotlinx.datetime.Instant? =
        if (key == "eod") date.plus(DatePeriod(days = 1)).atStartOfDayIn(zone())
        else times.times[key]?.iso?.let { runCatching { kotlinx.datetime.Instant.parse(it) }.getOrNull() }

    /** Start and end of a task's window on [date] (null = any time, or the times aren't known). */
    fun windowOf(t: DayTask, times: PrayerTimes?, date: LocalDate): Pair<kotlinx.datetime.Instant, kotlinx.datetime.Instant>? {
        val w = t.window ?: return null
        val tt = times ?: return null
        val from = at(tt, date, w.from)?.plus(w.fromMin, kotlinx.datetime.DateTimeUnit.MINUTE) ?: return null
        val to = at(tt, date, w.to) ?: return null
        return from to to
    }

    /** Only today has a "now": earlier days are open for catching up, later days don't exist. */
    fun timeState(t: DayTask, times: PrayerTimes?, date: LocalDate, now: kotlinx.datetime.Instant): TaskTime {
        if (date != today()) return TaskTime.ANYTIME
        val (from, to) = windowOf(t, times, date) ?: return TaskTime.ANYTIME
        return when {
            now < from -> TaskTime.LOCKED
            now < to -> TaskTime.OPEN
            else -> TaskTime.PASSED
        }
    }

    /** A prayer (or a timed task) can't be marked done before its time comes. */
    fun canTick(t: DayTask, times: PrayerTimes?, date: LocalDate, now: kotlinx.datetime.Instant) = timeState(t, times, date, now) != TaskTime.LOCKED

    /**
     * Today's order within a section: what is due now, then what comes later in the day (by its time), then
     * any-time tasks, and last what's done or whose time has passed. The obligatory prayers keep their order.
     */
    fun ordered(list: List<DayTask>, counts: Map<String, Int>, times: PrayerTimes?, date: LocalDate, now: kotlinx.datetime.Instant): List<DayTask> {
        if (date != today()) return list
        fun rank(t: DayTask): Pair<Int, Long> {
            if (t.group == TaskGroup.FARD) return 0 to (windowOf(t, times, date)?.first?.toEpochMilliseconds() ?: 0L)
            val done = (counts[t.id] ?: 0) >= t.target
            val w = windowOf(t, times, date)
            return when {
                done -> 4 to 0L
                w == null -> 2 to 0L
                timeState(t, times, date, now) == TaskTime.OPEN -> 0 to w.second.toEpochMilliseconds()
                timeState(t, times, date, now) == TaskTime.LOCKED -> 1 to w.first.toEpochMilliseconds()
                else -> 3 to w.first.toEpochMilliseconds()
            }
        }
        return list.sortedWith(compareBy<DayTask>({ rank(it).first }, { rank(it).second }))
    }

    /**
     * What to do next, by the time of day: the current prayer if not prayed yet; else a task whose time is
     * now (morning adhkar after Fajr, evening adhkar after Asr, witr after Isha… soonest to end first);
     * else the coming prayer; else any undone any-time task. Tasks whose time has passed are never "next".
     * Returns the task and, for a later prayer, its time.
     */
    fun next(list: List<DayTask>, counts: Map<String, Int>, times: PrayerTimes?, now: kotlinx.datetime.Instant): Pair<DayTask, String?>? {
        val day = today()
        fun undone(t: DayTask) = (counts[t.id] ?: 0) < t.target
        if (times == null) return list.firstOrNull { undone(it) }?.let { it to null }
        list.firstOrNull { it.group == TaskGroup.FARD && undone(it) && timeState(it, times, day, now) == TaskTime.OPEN }?.let { return it to null }
        list.filter { it.group != TaskGroup.FARD && undone(it) && timeState(it, times, day, now) == TaskTime.OPEN }
            .minByOrNull { windowOf(it, times, day)!!.second }?.let { return it to null }
        list.filter { it.window != null && undone(it) && timeState(it, times, day, now) == TaskTime.LOCKED && (it.group == TaskGroup.FARD || it.prayer != null) }
            .minByOrNull { windowOf(it, times, day)!!.first }?.let { t -> return t to t.prayer?.let { times.times[it]?.local } }
        return list.firstOrNull { it.window == null && undone(it) }?.let { it to null }
    }
}
