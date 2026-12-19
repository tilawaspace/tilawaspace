package com.tilawaspace.app.data

import com.tilawaspace.app.PrayerAlarms
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.datetime.Clock
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus
import kotlinx.datetime.todayIn

/** Where prayer times are calculated for: a city from the list, or the phone's location. */
data class PrayerPlace(val cityId: String?, val lat: Double, val lng: Double, val tz: String, val label: String)

object Prayer {
    val ALERT_NAMES = listOf("fajr", "dhuhr", "asr", "maghrib", "isha")
    val ALL_NAMES = listOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")

    fun place(): PrayerPlace? {
        val lat = AppState.pref("prayer.lat")?.toDoubleOrNull() ?: return null
        val lng = AppState.pref("prayer.lng")?.toDoubleOrNull() ?: return null
        // The place's name in the app's language (each language's name is kept once known).
        val label = AppState.pref("prayer.label.${AppState.lang.value}") ?: AppState.pref("prayer.label") ?: ""
        return PrayerPlace(AppState.pref("prayer.city"), lat, lng, AppState.pref("prayer.tz") ?: deviceTz(), label)
    }

    /** True when the saved place has no name yet in [lang] (then it is looked up). */
    fun needsLabel(lang: String): Boolean = AppState.pref("prayer.lat") != null && AppState.pref("prayer.label.$lang") == null

    /** Names the saved place in [lang] when that name isn't known yet (a city's own name, else the geocoder). */
    suspend fun labelFor(lang: String): Boolean {
        if (!needsLabel(lang)) return false
        val lat = AppState.pref("prayer.lat")?.toDoubleOrNull() ?: return false
        val lng = AppState.pref("prayer.lng")?.toDoubleOrNull() ?: return false
        val cityId = AppState.pref("prayer.city")
        if (cityId != null) {
            val c = runCatching { AppState.api.cities() }.getOrNull()?.firstOrNull { it.id == cityId } ?: return false
            AppState.setPref("prayer.label.ar", c.nameAr); AppState.setPref("prayer.label.en", c.nameEn)
            AppState.setPref("prayer.label", if (lang == "ar") c.nameAr else c.nameEn)
            return true
        }
        return nameSavedLocation(lat, lng, lang) != null
    }

    private fun clearLabels() { AppState.setPref("prayer.label.ar", null); AppState.setPref("prayer.label.en", null) }
    }

    fun setCity(c: City, lang: String) {
        AppState.setPref("prayer.city", c.id)
        AppState.setPref("prayer.lat", c.lat.toString()); AppState.setPref("prayer.lng", c.lng.toString())
        AppState.setPref("prayer.tz", c.tz)
        AppState.setPref("prayer.label", if (lang == "ar") c.nameAr else c.nameEn)
        AppState.setPref("prayer.label.ar", c.nameAr); AppState.setPref("prayer.label.en", c.nameEn)
    }

    fun setLocation(lat: Double, lng: Double, label: String) {
        AppState.setPref("prayer.city", null)
        AppState.setPref("prayer.lat", lat.toString()); AppState.setPref("prayer.lng", lng.toString())
        AppState.setPref("prayer.tz", deviceTz())
        AppState.setPref("prayer.label", label)
        clearLabels()
    }

    /**
     * A short name for where the phone is ("Nasr City, Cairo"): the phone's geocoder, else the nearest known
     * city within ~60 km. Null when neither is available (then "My location" stays).
     */
    suspend fun nameOf(lat: Double, lng: Double, lang: String): String? {
        com.tilawaspace.app.placeName(lat, lng, lang)?.let { return it }
        val cities = runCatching { AppState.api.cities() }.getOrNull().orEmpty()
        val near = cities.minByOrNull { distanceKm(lat, lng, it.lat, it.lng) } ?: return null
        return if (distanceKm(lat, lng, near.lat, near.lng) <= 60) (if (lang == "ar") near.nameAr else near.nameEn) else null
    }

    /** Names the saved "my location" place once its name is known (only if the place hasn't changed since). */
    suspend fun nameSavedLocation(lat: Double, lng: Double, lang: String): String? {
        val name = nameOf(lat, lng, lang) ?: return null
        if (AppState.pref("prayer.lat") == lat.toString() && AppState.pref("prayer.lng") == lng.toString() && AppState.pref("prayer.city") == null) {
            AppState.setPref("prayer.label", name)
            AppState.setPref("prayer.label.$lang", name)
        }
        return name
    }

    private fun distanceKm(a1: Double, o1: Double, a2: Double, o2: Double): Double {
        val r = 6371.0; val d = kotlin.math.PI / 180
        val x = kotlin.math.sin((a2 - a1) * d / 2).let { it * it } + kotlin.math.cos(a1 * d) * kotlin.math.cos(a2 * d) * kotlin.math.sin((o2 - o1) * d / 2).let { it * it }
        return 2 * r * kotlin.math.asin(kotlin.math.sqrt(x))
    }

    fun deviceTz(): String = TimeZone.currentSystemDefault().id

    var madhab: String
        get() = AppState.pref("prayer.madhab") ?: "shafi"
        set(v) { AppState.setPref("prayer.madhab", v) }

    /** Per prayer: the adhan, a notification only, or nothing. Sunrise is never an adhan. */
    enum class AlertMode { ADHAN, NOTIFY, OFF }

    fun alertMode(name: String): AlertMode {
        val saved = AppState.pref("prayer.alert.$name")?.let { v -> AlertMode.entries.firstOrNull { it.name == v } }
        val mode = saved ?: if (name == "sunrise" || !Adhan.full) AlertMode.NOTIFY else AlertMode.ADHAN
        return if (name == "sunrise" && mode == AlertMode.ADHAN) AlertMode.NOTIFY else mode
    }

    fun setAlertMode(name: String, mode: AlertMode) { AppState.setPref("prayer.alert.$name", mode.name) }

    var alertsOn: Boolean
        // On by default (the adhan at prayer time is what people expect); "0" once turned off.
        get() = AppState.pref("prayer.alerts") != "0"
        set(v) { AppState.setPref("prayer.alerts", if (v) "1" else "0") }

    /**
     * Prayer times for a day. Every day fetched is kept on the device (the next 30 days are fetched in the
     * background when online), so prayer times and the adhan keep working without internet.
     */
    suspend fun times(p: PrayerPlace, date: String? = null, lang: String): PrayerTimes {
        val day = date ?: Clock.System.todayIn(runCatching { TimeZone.of(p.tz) }.getOrDefault(TimeZone.currentSystemDefault())).toString()
        val key = cacheKey(p, day, lang)
        return runCatching { AppState.api.prayerTimes(p.cityId, p.lat, p.lng, p.tz, madhab, day, lang) }
            .onSuccess { t -> runCatching { AppState.setPref(key, json.encodeToString(PrayerTimes.serializer(), t)) } }
            .getOrElse { e -> cached(p, day, lang) ?: throw e }
    }

    private fun cacheKey(p: PrayerPlace, day: String, lang: String) =
        "pt:${(p.lat * 1000).toInt()},${(p.lng * 1000).toInt()}:$madhab:$lang:$day"

    /** Today's saved times for [p] (null the first time or after a new place / setting). */
    fun cachedToday(p: PrayerPlace, lang: String): PrayerTimes? =
        cached(p, Clock.System.todayIn(runCatching { TimeZone.of(p.tz) }.getOrDefault(TimeZone.currentSystemDefault())).toString(), lang)

    fun cached(p: PrayerPlace, day: String, lang: String): PrayerTimes? =
        AppState.pref(cacheKey(p, day, lang))?.let { runCatching { json.decodeFromString(PrayerTimes.serializer(), it) }.getOrNull() }

    /** Fetch (only the missing) next [days] days so they're available offline. */
    suspend fun prefetch(lang: String, days: Int = 30) {
        val p = place() ?: return
        val tz = runCatching { TimeZone.of(p.tz) }.getOrDefault(TimeZone.currentSystemDefault())
        val today = Clock.System.todayIn(tz)
        val missing = (0 until days).map { today.plus(DatePeriod(days = it)).toString() }.filter { cached(p, it, lang) == null }
        missing.chunked(6).forEach { batch -> coroutineScope { batch.map { d -> async { runCatching { times(p, d, lang) } } }.awaitAll() } }
    }

    /**
     * Schedule the adhan alerts of the next [days] days. Called when alerts are turned on and every
     * time the app opens, so the alerts keep going without the app being opened each day.
     */
    suspend fun scheduleAlerts(lang: String, days: Int = 30): Int {
        val p = place() ?: return 0
        val tz = runCatching { TimeZone.of(p.tz) }.getOrDefault(TimeZone.currentSystemDefault())
        val today = Clock.System.todayIn(tz)
        val all = coroutineScope {
            (0 until days).map { d -> async { runCatching { times(p, today.plus(DatePeriod(days = d)).toString(), lang) }.getOrNull() } }.awaitAll()
        }.filterNotNull()
        if (all.isEmpty()) { if (!alertsOn) PrayerAlarms.cancelAll(); return 0 }
        saveWidget(p, all, lang)
        if (!alertsOn) { PrayerAlarms.cancelAll(); return 0 }
        val now = Clock.System.now()
        val alerts = all.flatMap { day ->
            ALL_NAMES.mapNotNull { name ->
                val mode = alertMode(name)
                if (mode == AlertMode.OFF) return@mapNotNull null
                val t = day.times[name] ?: return@mapNotNull null
                val at = runCatching { Instant.parse(t.iso) }.getOrNull() ?: return@mapNotNull null
                if (at <= now) return@mapNotNull null
                // Sunrise: a reminder only (no adhan). The alarm side recognises it by its title.
                // Just the prayer's name (the alarm side recognises Fajr and sunrise by it).
                val title = if (lang == "ar") nameAr(name) else nameEn(name)
                val body = if (lang == "ar") "${t.local} · ${p.label}" else "${t.local} · ${p.label}"
                com.tilawaspace.app.PrayerAlert(at.toEpochMilliseconds(), title, body, adhan = mode == AlertMode.ADHAN)
            }
        }
        PrayerAlarms.schedule(alerts)
        // The adhan sound: tell the alarm side which recording to play, and keep it on the phone.
        Adhan.apply()
        if (Adhan.full) runCatching { Adhan.ensureDownloaded() }
        return alerts.size
    }

    /** Snapshot for the home-screen widget: the next days' six times with their exact moments. */
    private fun saveWidget(p: PrayerPlace, days: List<PrayerTimes>, lang: String) {
        val json = kotlinx.serialization.json.buildJsonObject {
            put("label", kotlinx.serialization.json.JsonPrimitive(p.label))
            put("lang", kotlinx.serialization.json.JsonPrimitive(lang))
            put("days", kotlinx.serialization.json.JsonArray(days.sortedBy { it.date }.map { d ->
                kotlinx.serialization.json.buildJsonObject {
                    put("date", kotlinx.serialization.json.JsonPrimitive(d.date))
                    put("hijri", kotlinx.serialization.json.JsonPrimitive(d.hijri.formatted))
                    put("times", kotlinx.serialization.json.JsonArray(ALL_NAMES.mapNotNull { n ->
                        val t = d.times[n] ?: return@mapNotNull null
                        val at = runCatching { Instant.parse(t.iso) }.getOrNull() ?: return@mapNotNull null
                        kotlinx.serialization.json.buildJsonObject {
                            put("n", kotlinx.serialization.json.JsonPrimitive(n))
                            put("ar", kotlinx.serialization.json.JsonPrimitive(nameAr(n)))
                            put("en", kotlinx.serialization.json.JsonPrimitive(nameEn(n)))
                            put("at", kotlinx.serialization.json.JsonPrimitive(at.toEpochMilliseconds()))
                            put("local", kotlinx.serialization.json.JsonPrimitive(t.local))
                        }
                    }))
                }
            }))
        }
        runCatching { com.tilawaspace.app.Widgets.savePrayerTimes(json.toString()) }
    }

    fun nameAr(n: String) = when (n) {
        "fajr" -> "الفجر"; "sunrise" -> "الشروق"; "dhuhr" -> "الظهر"; "asr" -> "العصر"; "maghrib" -> "المغرب"; "isha" -> "العشاء"; else -> n
    }

    fun nameEn(n: String) = when (n) {
        "fajr" -> "Fajr"; "sunrise" -> "Sunrise"; "dhuhr" -> "Dhuhr"; "asr" -> "Asr"; "maghrib" -> "Maghrib"; "isha" -> "Isha"; else -> n
    }
}
