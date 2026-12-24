package com.tilawaspace.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.SizeF
import android.os.Bundle
import android.os.Build
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject

private fun prefs(ctx: Context) = ctx.getSharedPreferences(Widgets.PREFS, Context.MODE_PRIVATE)

private fun openApp(ctx: Context, link: String, code: Int): PendingIntent {
    val i = Intent(ctx, MainActivity::class.java).putExtra("link", link).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
}

/**
 * Prayer times widget: today's five prayers, the next one highlighted with a live countdown
 * (Chronometer counts down by itself). It redraws itself at each prayer time.
 */
class PrayerWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, views(ctx, manager, it)) }
    }

    override fun onAppWidgetOptionsChanged(ctx: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) {
        manager.updateAppWidget(id, views(ctx, manager, id))
    }

    /** Full layout, or just the header when the widget is only one row tall. */
    private fun views(ctx: Context, manager: AppWidgetManager, id: Int): RemoteViews =
        if (Build.VERSION.SDK_INT >= 31) RemoteViews(mapOf(
            SizeF(110f, 40f) to build(ctx, Size.NARROW),
            SizeF(250f, 40f) to build(ctx, Size.SHORT),
            SizeF(250f, 100f) to build(ctx, Size.FULL),
        ))
        else manager.getAppWidgetOptions(id).let { o ->
            val w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 300); val h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 120)
            build(ctx, when { w in 1..249 -> Size.NARROW; h in 1..99 -> Size.SHORT; else -> Size.FULL })
        }

    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == ACTION_TICK || intent.action == Intent.ACTION_TIME_CHANGED || intent.action == Intent.ACTION_TIMEZONE_CHANGED) {
            val manager = AppWidgetManager.getInstance(ctx)
            onUpdate(ctx, manager, manager.getAppWidgetIds(ComponentName(ctx, PrayerWidget::class.java)))
        } else super.onReceive(ctx, intent)
    }

    override fun onDisabled(ctx: Context) {
        (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(tick(ctx))
    }

    private fun tick(ctx: Context) = PendingIntent.getBroadcast(
        ctx, 7311, Intent(ctx, PrayerWidget::class.java).setAction(ACTION_TICK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun build(ctx: Context, size: Size): RemoteViews {
        val raw = prefs(ctx).getString("prayer", null)
        val data = raw?.let { runCatching { JSONObject(it) }.getOrNull() }
        // The app's language (not the phone's), so the widget never mixes Arabic and English.
        val ar = data?.optString("lang", "ar")?.let { it == "ar" } ?: (java.util.Locale.getDefault().language == "ar")
        val v = RemoteViews(ctx.packageName, if (ar) R.layout.widget_prayer else R.layout.widget_prayer_ltr)
        v.setOnClickPendingIntent(R.id.root, openApp(ctx, "/prayer", 7310))
        v.setViewVisibility(R.id.infoCol, if (size == Size.NARROW) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.details, if (size == Size.SHORT) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.footer, if (size == Size.SHORT) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.prevRow, if (size == Size.SHORT) View.GONE else View.VISIBLE)
        val now = System.currentTimeMillis()
        val locale = if (ar) java.util.Locale("ar") else java.util.Locale.ENGLISH
        v.setTextViewText(R.id.greg, java.text.SimpleDateFormat(if (ar) "EEEE، d MMMM yyyy" else "EEEE, d MMMM yyyy", locale).format(java.util.Date(now)))
        if (data == null) {
            v.setTextViewText(R.id.place, if (ar) "افتح التطبيق لتحديد مدينتك" else "Open the app to set your city")
            v.setTextViewText(R.id.hijri, "")
            v.setViewVisibility(R.id.prayCol, View.GONE)
            return v
        }
        v.setViewVisibility(R.id.prayCol, View.VISIBLE)
        val days = data.optJSONArray("days")
        data class T(val n: String, val name: String, val at: Long, val local: String, val date: String, val hijri: String)
        val all = buildList {
            for (d in 0 until (days?.length() ?: 0)) {
                val day = days!!.getJSONObject(d)
                val times = day.getJSONArray("times")
                for (k in 0 until times.length()) {
                    val t = times.getJSONObject(k)
                    add(T(t.getString("n"), t.getString(if (ar) "ar" else "en"), t.getLong("at"), t.getString("local"), day.getString("date"), day.optString("hijri")))
                }
            }
        }.filter { it.n != "sunrise" }.sortedBy { it.at }
        val next = all.firstOrNull { it.at > now }
        val prev = all.lastOrNull { it.at <= now }
        // Friday's noon prayer is Jumu'ah.
        fun label(t: T): String {
            val friday = java.util.Calendar.getInstance().apply { timeInMillis = t.at }.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY
            return if (t.n == "dhuhr" && friday) (if (ar) "الجمعة" else "Jumu'ah") else t.name
        }
        val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date(now))
        v.setTextViewText(R.id.hijri, all.firstOrNull { it.date == today }?.hijri?.takeIf { it.isNotBlank() } ?: all.firstOrNull()?.hijri ?: "")
        v.setTextViewText(R.id.place, data.optString("label").removePrefix("محافظة "))
        // Daytime (sunrise → maghrib): sun; otherwise moon.
        val sunrise = run {
            for (d in 0 until (days?.length() ?: 0)) {
                val day = days!!.getJSONObject(d)
                if (day.getString("date") != today) continue
                val times = day.getJSONArray("times")
                for (k in 0 until times.length()) times.getJSONObject(k).let { if (it.getString("n") == "sunrise") return@run it.getLong("at") }
            }
            null
        }
        val maghrib = all.firstOrNull { it.date == today && it.n == "maghrib" }?.at
        val day = sunrise != null && maghrib != null && now in sunrise until maghrib
        v.setImageViewResource(R.id.dayIcon, if (day) R.drawable.pw_ic_sun else R.drawable.pw_ic_moon)
        if (prev != null) { v.setTextViewText(R.id.prevName, label(prev)); v.setTextViewText(R.id.prevTime, prev.local) }
        else v.setViewVisibility(R.id.prevRow, View.GONE)
        if (next != null) {
            v.setTextViewText(R.id.nextName, label(next)); v.setTextViewText(R.id.nextTime, next.local)
            v.setTextViewText(R.id.left, if (ar) "متبقي على ${label(next)}" else "Until ${label(next)}")
            v.setViewVisibility(R.id.countdown, View.VISIBLE)
            v.setChronometerCountDown(R.id.countdown, true)
            v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + (next.at - now), null, true)
            val start = prev?.at ?: (next.at - 6 * 3_600_000L)
            val frac = ((now - start).toDouble() / (next.at - start)).coerceIn(0.0, 1.0)
            v.setProgressBar(R.id.progress, 1000, (frac * 1000).toInt(), false)
            // Redraw at the prayer time, and every 15 minutes for the progress bar and the date.
            // An inexact alarm can be put off by the system for a long time (the countdown then ran below zero):
            // at the prayer itself the redraw is exact (or within a minute when exact alarms aren't allowed).
            scheduleTick(ctx, next.at + 1000, now)
        } else {
            v.setTextViewText(R.id.nextName, if (ar) "افتح التطبيق لتحديث المواقيت" else "Open the app to refresh")
            v.setTextViewText(R.id.nextTime, "")
            v.setTextViewText(R.id.left, "")
            v.setViewVisibility(R.id.countdown, View.GONE)
        }
        return v
    }

    private fun scheduleTick(ctx: Context, prayerAt: Long, now: Long) = runCatching {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        val at = minOf(prayerAt, now + 15 * 60_000L)
        if (at == prayerAt) {
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC, at, tick(ctx))
            else am.setWindow(AlarmManager.RTC, at, 60_000L, tick(ctx))
        } else am.setWindow(AlarmManager.RTC, at, 5 * 60_000L, tick(ctx))
    }

    private enum class Size { FULL, SHORT, NARROW }

    companion object { const val ACTION_TICK = "com.tilawaspace.app.PRAYER_WIDGET_TICK" }
}

/** Remembrance / supplication widget: changes every hour; tap ↻ for the next one, tap the text to open the app. */
class AzkarWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        val views = build(ctx)
        ids.forEach { manager.updateAppWidget(it, views) }
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == ACTION_NEXT) {
            val p = prefs(ctx)
            p.edit().putInt("azkar.offset", p.getInt("azkar.offset", 0) + 1).apply()
            val manager = AppWidgetManager.getInstance(ctx)
            onUpdate(ctx, manager, manager.getAppWidgetIds(ComponentName(ctx, AzkarWidget::class.java)))
        } else super.onReceive(ctx, intent)
    }

    private fun build(ctx: Context): RemoteViews {
        val data = prefs(ctx).getString("azkar", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
        val ar = data?.optString("lang", "ar") != "en"
        val v = RemoteViews(ctx.packageName, if (ar) R.layout.widget_azkar else R.layout.widget_azkar_ltr)
        v.setTextViewText(R.id.title, if (ar) "📿 ذكر ودعاء" else "📿 Remembrance")
        v.setTextViewText(R.id.brand, if (ar) "مجتمع تلاوة" else "TilawaSpace")
        v.setTextViewText(R.id.nextBtn, if (ar) "التالي ↻" else "Next ↻")
        val items = data?.optJSONArray("items")
        val list = buildList {
            for (i in 0 until (items?.length() ?: 0)) items!!.getJSONObject(i).let { add(Triple(it.optString("ar"), it.optString("en"), it.optInt("count", 1))) }
        }.ifEmpty { FALLBACK }
        val hour = System.currentTimeMillis() / 3_600_000
        val idx = ((hour + prefs(ctx).getInt("azkar.offset", 0)) % list.size).toInt()
        val (zAr, zEn, count) = list[idx]
        v.setTextViewText(R.id.zikr, if (ar) zAr else zEn.ifBlank { zAr })
        v.setTextViewText(R.id.count, "×$count")
        v.setViewVisibility(R.id.count, if (count > 1) View.VISIBLE else View.GONE)
        v.setOnClickPendingIntent(R.id.zikr, openApp(ctx, "/azkar", 7320))
        v.setOnClickPendingIntent(R.id.nextBtn, PendingIntent.getBroadcast(ctx, 7321, Intent(ctx, AzkarWidget::class.java).setAction(ACTION_NEXT), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        return v
    }

    companion object {
        const val ACTION_NEXT = "com.tilawaspace.app.AZKAR_WIDGET_NEXT"
        /** Shown until the app has loaded the remembrances once. */
        val FALLBACK = listOf(
            Triple("سُبْحَانَ اللهِ وَبِحَمْدِهِ، سُبْحَانَ اللهِ العَظِيمِ", "Glory be to Allah and praise be to Him, glory be to Allah the Almighty", 100),
            Triple("لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ المُلْكُ وَلَهُ الحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", "None has the right to be worshipped but Allah alone…", 10),
            Triple("أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ", "I seek Allah's forgiveness and repent to Him", 100),
            Triple("اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", "O Allah, send blessings and peace upon our Prophet Muhammad", 10),
            Triple("رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", "Our Lord, give us good in this world and good in the Hereafter, and protect us from the Fire", 1),
            Triple("لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ", "There is no power nor strength except through Allah", 10),
        )
    }
}

/**
 * Tasbih widget: tap the bead ring to count, straight from the home screen (the app need not open).
 * It counts in the same stored tasbih as the app (shared TasbihEngine rules: targets, rounds, the
 * after-prayer program), vibrates lightly on each count and longer when a round is complete.
 * Wide: the remembrance, progress, today's total, undo and next. Small: the ring alone.
 */
class TasbihWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, views(ctx, manager, it)) }
    }

    override fun onAppWidgetOptionsChanged(ctx: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) {
        manager.updateAppWidget(id, views(ctx, manager, id))
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        val p = prefs(ctx)
        val raw = p.getString(KEY, null)
        when (intent.action) {
            ACTION_TAP -> {
                val (json, event) = com.tilawaspace.app.data.TasbihEngine.tapJson(raw)
                p.edit().putString(KEY, json).commit()
                if (com.tilawaspace.app.data.TasbihEngine.decode(json).vibrate) buzz(ctx, event != com.tilawaspace.app.data.TasbihEvent.COUNT)
                redraw(ctx)
            }
            ACTION_UNDO -> { p.edit().putString(KEY, com.tilawaspace.app.data.TasbihEngine.undoJson(raw)).commit(); redraw(ctx) }
            ACTION_NEXT -> { p.edit().putString(KEY, com.tilawaspace.app.data.TasbihEngine.nextJson(raw)).commit(); redraw(ctx) }
            else -> super.onReceive(ctx, intent)
        }
    }

    private fun redraw(ctx: Context) {
        val manager = AppWidgetManager.getInstance(ctx)
        onUpdate(ctx, manager, manager.getAppWidgetIds(ComponentName(ctx, TasbihWidget::class.java)))
    }

    private fun buzz(ctx: Context, long: Boolean) = runCatching {
        val v = if (Build.VERSION.SDK_INT >= 31) (ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as android.os.VibratorManager).defaultVibrator
        else @Suppress("DEPRECATION") (ctx.getSystemService(Context.VIBRATOR_SERVICE) as android.os.Vibrator)
        val effect = when {
            long -> android.os.VibrationEffect.createWaveform(longArrayOf(0, 60, 90, 160), -1)
            Build.VERSION.SDK_INT >= 29 -> android.os.VibrationEffect.createPredefined(android.os.VibrationEffect.EFFECT_TICK)
            else -> android.os.VibrationEffect.createOneShot(18, 120)
        }
        v.vibrate(effect)
    }

    private fun views(ctx: Context, manager: AppWidgetManager, id: Int): RemoteViews =
        if (Build.VERSION.SDK_INT >= 31) RemoteViews(mapOf(
            SizeF(100f, 100f) to build(ctx, small = true),
            SizeF(230f, 100f) to build(ctx, small = false, compact = true),
            SizeF(320f, 100f) to build(ctx, small = false),
        ))
        else manager.getAppWidgetOptions(id).let { o ->
            val w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 300)
            build(ctx, small = w in 1..219, compact = w in 220..319)
        }

    /** [compact]: not much room beside the ring — the buttons show their icons only (never two lines). */
    private fun build(ctx: Context, small: Boolean, compact: Boolean = false): RemoteViews {
        val engine = com.tilawaspace.app.data.TasbihEngine
        val s = engine.prepared(engine.decode(prefs(ctx).getString(KEY, null)), lang = engine.decode(prefs(ctx).getString(KEY, null)).lang)
        val ar = s.lang != "en"
        val d = engine.current(s)
        fun num(n: Int) = if (ar) n.toString().map { if (it.isDigit()) '٠' + (it - '0') else it }.joinToString("") else n.toString()
        val v = RemoteViews(ctx.packageName, if (ar) R.layout.widget_tasbih else R.layout.widget_tasbih_ltr)
        v.setViewVisibility(R.id.side, if (small) View.GONE else View.VISIBLE)
        v.setViewVisibility(R.id.smallZikr, if (small) View.VISIBLE else View.GONE)
        val shortText = if (ar) d.ar else d.en.substringBefore(" —")
        v.setTextViewText(R.id.smallZikr, shortText)
        v.setTextViewText(R.id.title, if (ar) "📿 السبحة" else "📿 Tasbih")
        v.setTextViewText(R.id.step, if (s.seq >= 0) (if (ar) "بعد الصلاة ${num(s.seq + 1)}/${num(s.program.size)}" else "After prayer ${s.seq + 1}/${s.program.size}") else "")
        v.setTextViewText(R.id.zikr, if (ar) d.ar else d.en)
        v.setTextViewText(R.id.count, num(s.count))
        v.setTextViewText(R.id.of, when {
            d.target > 0 && s.count >= d.target -> if (ar) "✓ اكتمل" else "✓ done"
            d.target > 0 -> if (ar) "من ${num(d.target)}" else "of ${d.target}"
            else -> if (ar) "عدّ حر" else "open"
        })
        v.setProgressBar(R.id.bar, 1000, if (d.target > 0) (1000L * s.count / d.target).toInt().coerceIn(0, 1000) else 0, false)
        v.setTextViewText(R.id.stats, buildString {
            append(if (ar) "اليوم ${num(s.today)}" else "Today ${s.today}")
            if (s.rounds > 0) append(if (ar) " · الدورات ${num(s.rounds)}" else " · Rounds ${s.rounds}")
        })
        v.setTextViewText(R.id.undo, if (compact) "↶" else if (ar) "↶ تراجع" else "↶ Undo")
        v.setTextViewText(R.id.next, if (compact) (if (ar) "‹" else "›") else if (ar) "التالي ›" else "Next ›")
        v.setContentDescription(R.id.undo, if (ar) "تراجع" else "Undo")
        v.setContentDescription(R.id.next, if (ar) "التالي" else "Next")
        v.setImageViewBitmap(R.id.ring, ring(s.count, d.target))
        v.setOnClickPendingIntent(R.id.tap, action(ctx, ACTION_TAP, 7330))
        v.setOnClickPendingIntent(R.id.undo, action(ctx, ACTION_UNDO, 7331))
        v.setOnClickPendingIntent(R.id.next, action(ctx, ACTION_NEXT, 7332))
        v.setOnClickPendingIntent(R.id.zikr, openApp(ctx, "/tasbih", 7333))
        v.setOnClickPendingIntent(R.id.title, openApp(ctx, "/tasbih", 7334))
        return v
    }

    private fun action(ctx: Context, a: String, code: Int) =
        PendingIntent.getBroadcast(ctx, code, Intent(ctx, TasbihWidget::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    /** The bead ring, drawn like the app's: a green disc, a gold arc to the target and 33 beads lighting up. */
    private fun ring(count: Int, target: Int): android.graphics.Bitmap {
        val px = 300
        val bmp = android.graphics.Bitmap.createBitmap(px, px, android.graphics.Bitmap.Config.ARGB_8888)
        val cv = android.graphics.Canvas(bmp)
        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        val c = px / 2f
        val r = px / 2f
        val gold = 0xFFE3C273.toInt()
        val track = 0x40FFFFFF
        paint.shader = android.graphics.RadialGradient(c, c - r * 0.3f, r * 1.1f, 0xFF1A8A6B.toInt(), 0xFF073226.toInt(), android.graphics.Shader.TileMode.CLAMP)
        cv.drawCircle(c, c, r * 0.72f, paint)
        paint.shader = null
        val arcR = r * 0.72f + 10f
        val oval = android.graphics.RectF(c - arcR, c - arcR, c + arcR, c + arcR)
        paint.style = android.graphics.Paint.Style.STROKE; paint.strokeWidth = 7f; paint.strokeCap = android.graphics.Paint.Cap.ROUND
        paint.color = track; cv.drawArc(oval, -90f, 360f, false, paint)
        if (target > 0 && count > 0) { paint.color = gold; cv.drawArc(oval, -90f, 360f * (count.toFloat() / target).coerceAtMost(1f), false, paint) }
        paint.style = android.graphics.Paint.Style.FILL
        val beads = if (target in 1..33) target else 33
        val lit = if (target in 1..33) count.coerceAtMost(target) else if (count == 0) 0 else ((count - 1) % beads) + 1
        val beadR = (r - arcR - 10f).coerceIn(4f, 11f)
        val ringR = r - beadR - 1f
        for (i in 0 until beads) {
            val a = -Math.PI / 2 + 2 * Math.PI * i / beads
            val x = c + (ringR * Math.cos(a)).toFloat(); val y = c + (ringR * Math.sin(a)).toFloat()
            paint.color = if (i < lit) gold else track
            cv.drawCircle(x, y, beadR, paint)
            paint.color = if (i < lit) 0x73FFFFFF else 0x30FFFFFF
            cv.drawCircle(x - beadR * 0.3f, y - beadR * 0.3f, beadR * 0.35f, paint)
        }
        return bmp
    }

    companion object {
        const val KEY = "tasbih"
        const val ACTION_TAP = "com.tilawaspace.app.TASBIH_TAP"
        const val ACTION_UNDO = "com.tilawaspace.app.TASBIH_UNDO"
        const val ACTION_NEXT = "com.tilawaspace.app.TASBIH_NEXT"
    }
}

/**
 * "Next prayer" widget in the sky of that prayer's time, like the card at the top of the prayer page: dawn for Fajr,
 * a high sun for Dhuhr, a golden afternoon for Asr, sunset for Maghrib, a night with a crescent for Isha, over a
 * skyline of mosques; the name, the time and a live countdown. It redraws itself at each prayer time.
 */
class PrayerSkyWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { id ->
            val o = manager.getAppWidgetOptions(id)
            val w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250).takeIf { it > 0 } ?: 250
            val h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 150).takeIf { it > 0 } ?: 150
            manager.updateAppWidget(id, build(ctx, w, h))
        }
    }

    override fun onAppWidgetOptionsChanged(ctx: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) =
        onUpdate(ctx, manager, intArrayOf(id))

    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == ACTION_TICK || intent.action == Intent.ACTION_TIME_CHANGED || intent.action == Intent.ACTION_TIMEZONE_CHANGED) {
            val manager = AppWidgetManager.getInstance(ctx)
            onUpdate(ctx, manager, manager.getAppWidgetIds(ComponentName(ctx, PrayerSkyWidget::class.java)))
        } else super.onReceive(ctx, intent)
    }

    override fun onDisabled(ctx: Context) {
        (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(tick(ctx))
    }

    private fun tick(ctx: Context) = PendingIntent.getBroadcast(
        ctx, 7341, Intent(ctx, PrayerSkyWidget::class.java).setAction(ACTION_TICK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun build(ctx: Context, wDp: Int, hDp: Int): RemoteViews {
        val data = prefs(ctx).getString("prayer", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
        val ar = data?.optString("lang", "ar")?.let { it == "ar" } ?: (java.util.Locale.getDefault().language == "ar")
        val v = RemoteViews(ctx.packageName, if (ar) R.layout.widget_prayer_sky else R.layout.widget_prayer_sky_ltr)
        v.setOnClickPendingIntent(R.id.root, openApp(ctx, "/prayer", 7340))
        val now = System.currentTimeMillis()
        data class T(val n: String, val name: String, val at: Long, val local: String)
        val days = data?.optJSONArray("days")
        val all = buildList {
            for (d in 0 until (days?.length() ?: 0)) {
                val times = days!!.getJSONObject(d).getJSONArray("times")
                for (k in 0 until times.length()) times.getJSONObject(k).let { add(T(it.getString("n"), it.getString(if (ar) "ar" else "en"), it.getLong("at"), it.getString("local"))) }
            }
        }.filter { it.n != "sunrise" }.sortedBy { it.at }
        val next = all.firstOrNull { it.at > now }
        val prayer = next?.n ?: "dhuhr"
        v.setImageViewBitmap(R.id.sky, sky(ctx, prayer, wDp, hDp, rtl = ar))
        if (data == null || next == null) {
            v.setTextViewText(R.id.place, (data?.optString("label") ?: "").removePrefix("محافظة "))
            v.setTextViewText(R.id.nextName, if (ar) "الصلاة القادمة" else "Next prayer")
            v.setTextViewText(R.id.nextTime, if (data == null) (if (ar) "افتح التطبيق لتحديد مدينتك" else "Open the app to set your city") else (if (ar) "افتح التطبيق لتحديث المواقيت" else "Open the app to refresh"))
            v.setViewVisibility(R.id.chip, View.GONE)
            return v
        }
        val friday = java.util.Calendar.getInstance().apply { timeInMillis = next.at }.get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY
        val name = if (next.n == "dhuhr" && friday) (if (ar) "الجمعة" else "Jumu'ah") else next.name
        v.setTextViewText(R.id.place, data.optString("label").removePrefix("محافظة "))
        v.setTextViewText(R.id.nextName, name)
        v.setTextViewText(R.id.nextTime, (if (ar) "الصلاة القادمة · " else "Next prayer · ") + "\u2066${next.local}\u2069")
        v.setViewVisibility(R.id.chip, View.VISIBLE)
        v.setTextViewText(R.id.left, if (ar) "متبقي " else "Left ")
        v.setChronometerCountDown(R.id.countdown, true)
        v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + (next.at - now), null, true)
        // Redraw at the prayer time (the next prayer's sky), exactly when allowed.
        runCatching {
            val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val at = next.at + 1000
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC, at, tick(ctx))
            else am.setWindow(AlarmManager.RTC, at, 60_000L, tick(ctx))
        }
        return v
    }

    /** The same sky as the app's card (PrayerSky.kt), at the widget's shape; the sun on the side the text ends. */
    private fun sky(ctx: Context, prayer: String, wDp: Int, hDp: Int, rtl: Boolean): android.graphics.Bitmap {
        val d = ctx.resources.displayMetrics.density.coerceAtMost(2.5f)
        val w = (wDp * d).toInt().coerceIn(200, 1100); val h = (hDp * d).toInt().coerceIn(120, 900)
        val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
        val cv = android.graphics.Canvas(bmp)
        val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        class Sky(val top: Int, val bottom: Int, val body: Int, val glow: Int, val x: Float, val y: Float, val moon: Boolean = false)
        val s = when (prayer) {
            "fajr" -> Sky(0xFF2B2D6B.toInt(), 0xFFB46A8F.toInt(), 0xFFFFD2A8.toInt(), 0xFFFFB98A.toInt(), 0.17f, 0.6f)
            "asr" -> Sky(0xFFB0711E.toInt(), 0xFFE6BC6E.toInt(), 0xFFFFF1C4.toInt(), 0xFFFFD27A.toInt(), 0.17f, 0.46f)
            "maghrib" -> Sky(0xFF6E3463.toInt(), 0xFFEE8445.toInt(), 0xFFFFCF7A.toInt(), 0xFFFF9A4A.toInt(), 0.17f, 0.6f)
            "isha" -> Sky(0xFF0B1838.toInt(), 0xFF263A72.toInt(), 0xFFF5F0D8.toInt(), 0x66F5F0D8, 0.17f, 0.47f, moon = true)
            else -> Sky(0xFF1F8DB5.toInt(), 0xFF8FD0D2.toInt(), 0xFFFFF7D6.toInt(), 0xFFFFE08A.toInt(), 0.17f, 0.42f)
        }
        p.shader = android.graphics.LinearGradient(0f, 0f, 0f, h.toFloat(), s.top, s.bottom, android.graphics.Shader.TileMode.CLAMP)
        cv.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p); p.shader = null
        if (s.moon) {
            p.color = 0xBFFFFFFF.toInt()
            listOf(0.08f to 0.12f, 0.3f to 0.08f, 0.42f to 0.3f, 0.6f to 0.14f, 0.78f to 0.22f, 0.9f to 0.1f, 0.52f to 0.42f, 0.24f to 0.38f)
                .forEach { (x, y) -> cv.drawCircle(w * x, h * y, 1.6f * d, p) }
        }
        val cx = w * (if (rtl) s.x else 1f - s.x); val cy = h * s.y; val r = 24f * d
        p.shader = android.graphics.RadialGradient(cx, cy, r * 3.2f, (s.glow and 0x00FFFFFF) or (0x8C shl 24), 0, android.graphics.Shader.TileMode.CLAMP)
        cv.drawCircle(cx, cy, r * 3.2f, p); p.shader = null
        p.color = s.body; cv.drawCircle(cx, cy, r, p)
        if (s.moon) { p.color = 0xFF13234D.toInt(); cv.drawCircle(cx + r * (if (rtl) 0.5f else -0.5f), cy - r * 0.25f, r * 0.9f, p) }
        fun skyline(data: String, color: Int) {
            val path = androidx.core.graphics.PathParser.createPathFromPathData(data)
            val sh = h * 0.36f
            val m = android.graphics.Matrix()
            m.setScale((if (rtl) 1f else -1f) * w / 390f, sh / 120f)
            m.postTranslate(if (rtl) 0f else w.toFloat(), h - sh)
            path.transform(m)
            p.color = color; cv.drawPath(path, p)
        }
        skyline(FAR, 0x800A463C.toInt())
        skyline(NEAR, 0xFF0F5F4A.toInt())
        return bmp
    }

    companion object {
        const val ACTION_TICK = "com.tilawaspace.app.PRAYER_SKY_WIDGET_TICK"
        private const val FAR = "M0 120V86h18v-8h10v8h20V70h6v-6h4v6h6v16h26V58c0-10 12-18 22-22 10 4 22 12 22 22v28h22V74h8v-8h4v8h8v12h30V40l3-8 3 8v46h20V64c0-14 16-24 30-30 14 6 30 16 30 30v22h18V78h10v8h28v34z"
        private const val NEAR = "M0 120v-18h30v-6h12v6h40V88c0-8 10-14 18-17 8 3 18 9 18 17v14h34V60l4-10 4 10v42h40V82c0-12 14-21 26-26 12 5 26 14 26 26v20h28V92h10v10h32V76l3-7 3 7v26h62v18z"
    }
}
