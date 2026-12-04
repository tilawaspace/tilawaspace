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
        if (Build.VERSION.SDK_INT >= 31) RemoteViews(mapOf(SizeF(150f, 40f) to build(ctx, true), SizeF(150f, 100f) to build(ctx, false)))
        else build(ctx, manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 120) in 1..99)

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

    private fun build(ctx: Context, compact: Boolean): RemoteViews {
        val raw = prefs(ctx).getString("prayer", null)
        val data = raw?.let { runCatching { JSONObject(it) }.getOrNull() }
        // The app's language (not the phone's), so the widget never mixes Arabic and English.
        val ar = data?.optString("lang", "ar")?.let { it == "ar" } ?: (java.util.Locale.getDefault().language == "ar")
        val v = RemoteViews(ctx.packageName, if (ar) R.layout.widget_prayer else R.layout.widget_prayer_ltr)
        v.setOnClickPendingIntent(R.id.root, openApp(ctx, "/prayer", 7310))
        val now = System.currentTimeMillis()
        if (data == null) {
            v.setTextViewText(R.id.label, if (ar) "مواقيت الصلاة" else "Prayer times")
            v.setTextViewText(R.id.next, if (ar) "افتح التطبيق لتحديد مدينتك" else "Open the app to set your city")
            v.setViewVisibility(R.id.countBox, View.GONE)
            v.setViewVisibility(R.id.row, View.GONE)
            return v
        }
        val days = data.optJSONArray("days")
        // All future prayer moments (sunrise is shown in the list but isn't a "next prayer").
        data class T(val n: String, val name: String, val at: Long, val local: String, val date: String)
        val all = buildList {
            for (d in 0 until (days?.length() ?: 0)) {
                val day = days!!.getJSONObject(d)
                val times = day.getJSONArray("times")
                for (k in 0 until times.length()) {
                    val t = times.getJSONObject(k)
                    add(T(t.getString("n"), t.getString(if (ar) "ar" else "en"), t.getLong("at"), t.getString("local"), day.getString("date")))
                }
            }
        }
        val next = all.filter { it.n != "sunrise" && it.at > now }.minByOrNull { it.at }
        // The day shown: the day of the next prayer (after isha it shows tomorrow).
        val shownDate = next?.date ?: all.lastOrNull()?.date
        val shown = all.filter { it.date == shownDate && it.n != "sunrise" }
        val place = data.optString("label")
        val nextWord = if (ar) "الصلاة القادمة" else "Next prayer"
        v.setTextViewText(R.id.label, if (place.isNotBlank()) "$nextWord · $place" else nextWord)
        v.setTextViewText(R.id.left, if (ar) "متبقي" else "Starts in")
        v.setViewVisibility(R.id.row, if (compact) View.GONE else View.VISIBLE)
        val cells = listOf(R.id.cell0, R.id.cell1, R.id.cell2, R.id.cell3, R.id.cell4)
        val names = listOf(R.id.name0, R.id.name1, R.id.name2, R.id.name3, R.id.name4)
        val timeIds = listOf(R.id.time0, R.id.time1, R.id.time2, R.id.time3, R.id.time4)
        for (i in 0 until 5) {
            val t = shown.getOrNull(i)
            v.setViewVisibility(cells[i], if (t == null) View.GONE else View.VISIBLE)
            if (t == null) continue
            val isNext = next != null && t.at == next.at
            v.setTextViewText(names[i], t.name)
            v.setTextViewText(timeIds[i], t.local)
            v.setInt(cells[i], "setBackgroundResource", if (isNext) R.drawable.widget_chip_next else R.drawable.widget_chip)
            v.setTextColor(names[i], if (isNext) 0xFF4A3500.toInt() else 0xFFBFDCD0.toInt())
            v.setTextColor(timeIds[i], if (isNext) 0xFF0A4536.toInt() else 0xFFFFFFFF.toInt())
        }
        if (next != null) {
            v.setTextViewText(R.id.next, "${next.name}  ${next.local}")
            v.setViewVisibility(R.id.countBox, View.VISIBLE)
            v.setChronometerCountDown(R.id.countdown, true)
            v.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + (next.at - now), null, true)
            // Redraw right after the prayer time to move to the following prayer.
            runCatching {
                (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).set(AlarmManager.RTC, next.at + 1000, tick(ctx))
            }
        } else {
            v.setTextViewText(R.id.next, if (ar) "افتح التطبيق لتحديث المواقيت" else "Open the app to refresh")
            v.setViewVisibility(R.id.countBox, View.GONE)
        }
        return v
    }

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
