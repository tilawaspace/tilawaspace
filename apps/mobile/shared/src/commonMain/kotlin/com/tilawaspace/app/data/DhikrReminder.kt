package com.tilawaspace.app.data

import com.tilawaspace.app.DhikrAlarms
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime

/**
 * "Remember Allah / send blessings on the Prophet ﷺ" reminders: every so often during the day the phone
 * plays a short recited verse with a notification, even when it is locked.
 * [kind]: "salah" (﴿إن الله وملائكته يصلون على النبي﴾), "zikr" (﴿اذكروا الله ذكرًا كثيرًا﴾) or "both" (in turn).
 * Only between [fromHour] and [toHour] (quiet at night); [fromHour] == [toHour] means all day.
 */
data class DhikrReminderConfig(
    val on: Boolean = false,
    val kind: String = "both",
    val everyMin: Int = 60,
    val fromHour: Int = 8,
    val toHour: Int = 22,
)

object DhikrReminder {
    val KINDS = listOf("salah", "zikr", "both")
    val INTERVALS = listOf(30, 60, 120, 180, 240)

    private val _config = MutableStateFlow(load())
    val config: StateFlow<DhikrReminderConfig> = _config

    private fun load(): DhikrReminderConfig = DhikrReminderConfig(
        on = AppState.pref("dhikr.on") == "1",
        kind = AppState.pref("dhikr.kind")?.takeIf { it in KINDS } ?: "both",
        everyMin = AppState.pref("dhikr.every")?.toIntOrNull()?.takeIf { it in INTERVALS } ?: 60,
        fromHour = AppState.pref("dhikr.from")?.toIntOrNull()?.coerceIn(0, 23) ?: 8,
        toHour = AppState.pref("dhikr.to")?.toIntOrNull()?.coerceIn(0, 23) ?: 22,
    )

    fun set(c: DhikrReminderConfig) {
        _config.value = c
        AppState.setPref("dhikr.on", if (c.on) "1" else "0")
        AppState.setPref("dhikr.kind", c.kind)
        AppState.setPref("dhikr.every", c.everyMin.toString())
        AppState.setPref("dhikr.from", c.fromHour.toString())
        AppState.setPref("dhikr.to", c.toHour.toString())
        apply()
    }

    /** Arm (or cancel) the reminders as set; also called when the app opens so they keep going. */
    fun apply() {
        val c = _config.value
        runCatching { DhikrAlarms.apply(c.on, c.kind, c.everyMin, c.fromHour, c.toHour) }
    }

    /** Whether [hour] is inside the reminder hours. */
    fun inWindow(hour: Int, from: Int, to: Int): Boolean = when {
        from == to -> true
        from < to -> hour in from until to
        else -> hour >= from || hour < to // across midnight
    }

    /**
     * The next reminder after [afterMs]: on the clock's grid (every 30 min → :00 and :30, every hour → :00…),
     * inside the reminder hours.
     */
    fun nextAt(afterMs: Long, everyMin: Int, from: Int, to: Int, tz: TimeZone = TimeZone.currentSystemDefault()): Long {
        val step = everyMin.coerceAtLeast(15) * 60_000L
        // Start from the next grid point after now (grid counted from local midnight).
        val local = Instant.fromEpochMilliseconds(afterMs).toLocalDateTime(tz)
        val midnight = LocalDateTime(local.year, local.month, local.dayOfMonth, 0, 0).toInstant(tz).toEpochMilliseconds()
        var t = midnight + ((afterMs - midnight) / step + 1) * step
        // Walk forward (at most two days of steps) until inside the hours.
        repeat((2 * 24 * 60) / everyMin.coerceAtLeast(15) + 2) {
            val h = Instant.fromEpochMilliseconds(t).toLocalDateTime(tz).hour
            if (inWindow(h, from, to)) return t
            t += step
        }
        return t
    }

    /** What the reminder at [index] says: alternate when "both". */
    fun kindAt(kind: String, index: Int): String = if (kind == "both") (if (index % 2 == 0) "salah" else "zikr") else kind

    private val ZIKR_AR = listOf(
        "سبحان الله وبحمده، سبحان الله العظيم",
        "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير",
        "أستغفر الله وأتوب إليه",
        "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر",
        "لا حول ولا قوة إلا بالله",
    )
    private val ZIKR_EN = listOf(
        "SubhanAllahi wa bihamdihi, SubhanAllahil-Azim",
        "La ilaha illallahu wahdahu la sharika lah",
        "Astaghfirullaha wa atubu ilayh",
        "SubhanAllah, walhamdulillah, wa la ilaha illallah, wallahu akbar",
        "La hawla wa la quwwata illa billah",
    )

    /** The notification's title and text for a reminder. */
    fun text(kind: String, index: Int, ar: Boolean): Pair<String, String> = if (kind == "salah") {
        (if (ar) "صلِّ على محمد ﷺ" else "Send blessings on the Prophet ﷺ") to
            (if (ar) "اللهم صلِّ وسلِّم على نبينا محمد" else "Allahumma salli wa sallim 'ala nabiyyina Muhammad")
    } else {
        (if (ar) "اذكر الله" else "Remember Allah") to (if (ar) ZIKR_AR else ZIKR_EN)[(index / 2).mod(ZIKR_AR.size)]
    }
}
