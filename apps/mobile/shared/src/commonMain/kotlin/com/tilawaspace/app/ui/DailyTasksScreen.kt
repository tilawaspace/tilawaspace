package com.tilawaspace.app.ui

import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import kotlinx.datetime.toLocalDateTime
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.DailyTasks
import com.tilawaspace.app.data.DayTask
import com.tilawaspace.app.data.Prayer
import com.tilawaspace.app.data.QuranPlayer
import com.tilawaspace.app.data.TaskGroup
import com.tilawaspace.app.data.TaskLink
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.LocalDate
import kotlinx.datetime.minus

private val HeaderGradient = Brush.linearGradient(listOf(Color(0xFF13755A), Color(0xFF0B4A39)))

private fun dayName(d: DayOfWeek, ar: Boolean) = when (d) {
    DayOfWeek.SATURDAY -> if (ar) "السبت" else "Saturday"
    DayOfWeek.SUNDAY -> if (ar) "الأحد" else "Sunday"
    DayOfWeek.MONDAY -> if (ar) "الاثنين" else "Monday"
    DayOfWeek.TUESDAY -> if (ar) "الثلاثاء" else "Tuesday"
    DayOfWeek.WEDNESDAY -> if (ar) "الأربعاء" else "Wednesday"
    DayOfWeek.THURSDAY -> if (ar) "الخميس" else "Thursday"
    else -> if (ar) "الجمعة" else "Friday"
}

private fun shortDay(d: DayOfWeek, ar: Boolean) = if (ar) dayName(d, true).removePrefix("ال").take(3) else dayName(d, false).take(3)

/** The Muslim's daily tasks: obligatory prayers (fixed), sunnah & adhkar, today's special tasks, own tasks. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun DailyTasksScreen() {
    val ar = isAr()
    val c = Tilawa.colors
    val nav = nav()
    val lang = LocalLang.current
    val version by DailyTasks.version.collectAsState()
    val today = remember { DailyTasks.today() }
    var day by remember { mutableStateOf(today) }
    var customize by remember { mutableStateOf(false) }
    var adding by remember { mutableStateOf(false) }
    var removing by remember { mutableStateOf<DayTask?>(null) }

    // Recomputed on every change (version).
    val list = remember(version, day, ar) { DailyTasks.forDay(day, ar) }
    val counts = remember(version, day) { DailyTasks.counts(day) }
    val done = list.count { (counts[it.id] ?: 0) >= it.target }
    val streak = remember(version) { DailyTasks.streak(today) }
    val times = remember(day, lang) { Prayer.place()?.let { Prayer.cached(it, day.toString(), lang) } ?: DailyTasks.timesFor(day) }
    val hijri = times?.hijri?.formatted?.takeIf { it.isNotBlank() }
    // The time of day decides the order, what is locked (a prayer before its time) and what has passed.
    var now by remember { mutableStateOf(kotlinx.datetime.Clock.System.now()) }
    androidx.compose.runtime.LaunchedEffect(Unit) { while (true) { kotlinx.coroutines.delay(20_000); now = kotlinx.datetime.Clock.System.now() } }
    var lockedMsg by remember { mutableStateOf<String?>(null) }
    androidx.compose.runtime.LaunchedEffect(lockedMsg) { if (lockedMsg != null) { kotlinx.coroutines.delay(3500); lockedMsg = null } }
    val note = remember(day) { if (day == today) DailyTasks.tomorrowNote(today, ar) else null }

    fun open(t: DayTask) = when (t.link) {
        TaskLink.AZKAR -> nav.push(Screen.Azkar)
        TaskLink.QURAN -> QuranPlayer.lastRead().let { nav.push(Screen.Surah(it?.first ?: 1, it?.second ?: 1)) }
        TaskLink.KAHF -> nav.push(Screen.Surah(18))
        TaskLink.MULK -> nav.push(Screen.Surah(67))
        TaskLink.QIBLA -> nav.push(Screen.Qibla)
        TaskLink.NONE -> {}
    }

    ScreenFrame(
        title = if (ar) "مهامي اليومية" else "Daily tasks",
        actions = { IconButton(onClick = { customize = true }) { Icon(PhR.Gear, if (ar) "تخصيص" else "Customize") } },
    ) { padding ->
      Box(Modifier.fillMaxSize().padding(padding)) {
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Header(day, today, ar, hijri, done, list.size, streak)
            }
            item { WeekStrip(today, day, ar, version) { day = it } }
            note?.let { n ->
                item {
                    Surface(shape = RoundedCornerShape(14.dp), color = c.goldSoft, modifier = Modifier.fillMaxWidth()) {
                        Text("🔔  $n", Modifier.padding(12.dp), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                    }
                }
            }
            val groups = listOf(
                TaskGroup.FARD to (if (ar) "الفروض" else "Obligatory prayers"),
                TaskGroup.TODAY to (if (ar) "مهام اليوم" else "Today's special"),
                TaskGroup.SUNNAH to (if (ar) "السنن والأذكار" else "Sunnah & adhkar"),
                TaskGroup.MINE to (if (ar) "مهامي الخاصة" else "My tasks"),
            )
            groups.forEach { (g, title) ->
                val rows = DailyTasks.ordered(list.filter { it.group == g }, counts, times, day, now)
                if (rows.isEmpty() && g != TaskGroup.MINE) return@forEach
                item(key = "h-$g") {
                    val gDone = rows.count { (counts[it.id] ?: 0) >= it.target }
                    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(title, Modifier.weight(1f), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                        if (rows.isNotEmpty()) Text("$gDone/${rows.size}", color = if (gDone == rows.size) c.brand else c.muted, fontWeight = FontWeight.SemiBold)
                    }
                }
                items(rows, key = { "t-${it.id}" }) { t ->
                    val state = DailyTasks.timeState(t, times, day, now)
                    val startAt = DailyTasks.windowOf(t, times, day)?.first?.let { i ->
                        val l = i.toLocalDateTime(kotlinx.datetime.TimeZone.of(Prayer.place()?.tz ?: kotlinx.datetime.TimeZone.currentSystemDefault().id))
                        "${l.hour.toString().padStart(2, '0')}:${l.minute.toString().padStart(2, '0')}"
                    }
                    TaskRow(
                        t, counts[t.id] ?: 0, ar,
                        time = t.prayer?.let { times?.times?.get(it)?.local },
                        state = state, startAt = startAt,
                        onTap = {
                            if (state == com.tilawaspace.app.data.TaskTime.LOCKED)
                                lockedMsg = if (ar) "لم يحن وقت «${t.ar}» بعد — يبدأ ${startAt ?: ""}" else "It's not time for ${t.en} yet — starts at ${startAt ?: ""}"
                            else DailyTasks.tap(day, t)
                        },
                        onReset = { DailyTasks.setCount(day, t, 0) },
                        onOpen = if (t.link != TaskLink.NONE) ({ open(t) }) else null,
                        onRemove = when {
                            t.group == TaskGroup.MINE -> ({ removing = t })
                            !t.fixed && t.group == TaskGroup.SUNNAH -> ({ removing = t })
                            else -> null
                        },
                    )
                }
                if (g == TaskGroup.MINE) item(key = "add") {
                    Surface(
                        shape = RoundedCornerShape(14.dp), color = Color.Transparent,
                        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp))
                            .border(1.5.dp, c.brand.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                            .clickable { adding = true },
                    ) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                            Icon(PhR.Plus, null, Modifier.size(18.dp), tint = c.brand)
                            Spacer(Modifier.width(8.dp))
                            Text(if (ar) "أضف مهمة خاصة" else "Add your own task", color = c.brand, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
            item {
                Text(
                    if (ar) "الفروض ثابتة لا تُحذف · تُحفظ مهامك على جهازك وتعمل بدون إنترنت" else "Obligatory prayers are fixed · your tasks stay on this phone and work offline",
                    color = c.muted, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                )
            }
        }
        lockedMsg?.let { m ->
            Surface(
                shape = RoundedCornerShape(14.dp), color = c.text, shadowElevation = 6.dp,
                modifier = Modifier.align(Alignment.BottomCenter).padding(16.dp).fillMaxWidth(),
            ) { Text(m, Modifier.padding(14.dp), color = c.bg, textAlign = TextAlign.Center, fontWeight = FontWeight.Medium) }
        }
      }
    }

    if (adding) {
        var text by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { adding = false },
            title = { Text(if (ar) "مهمة جديدة" else "New task") },
            text = {
                OutlinedTextField(
                    text, { text = it.take(80) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text(if (ar) "مثال: حفظ ٥ آيات، زيارة مريض…" else "e.g. memorise 5 ayahs, visit a sick person…") },
                )
            },
            confirmButton = { TextButton(enabled = text.isNotBlank(), onClick = { DailyTasks.addCustom(text); adding = false }) { Text(if (ar) "إضافة" else "Add") } },
            dismissButton = { TextButton(onClick = { adding = false }) { Text(if (ar) "إلغاء" else "Cancel") } },
        )
    }
    removing?.let { t ->
        AlertDialog(
            onDismissRequest = { removing = null },
            title = { Text(if (ar) "إزالة المهمة؟" else "Remove this task?") },
            text = { Text((if (ar) t.ar else t.en) + if (t.group == TaskGroup.SUNNAH) (if (ar) "\nيمكنك إعادتها من التخصيص ⚙️" else "\nYou can bring it back from Customize ⚙️") else "") },
            confirmButton = {
                TextButton(onClick = {
                    if (t.group == TaskGroup.MINE) DailyTasks.removeCustom(t.id) else DailyTasks.setOn(t.id, false)
                    removing = null
                }) { Text(if (ar) "إزالة" else "Remove", color = c.danger) }
            },
            dismissButton = { TextButton(onClick = { removing = null }) { Text(if (ar) "إلغاء" else "Cancel") } },
        )
    }
    if (customize) {
        AlertDialog(
            onDismissRequest = { customize = false },
            title = { Text(if (ar) "تخصيص المهام" else "Customize tasks") },
            text = {
                LazyColumn(Modifier.fillMaxWidth().height(420.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    item {
                        Text(
                            if (ar) "الصلوات الخمس فروض أساسية ولا يمكن إزالتها. اختر ما يناسبك من السنن والأذكار:" else "The five obligatory prayers are fixed. Choose the sunnah and adhkar you want:",
                            color = c.muted, style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    items(DailyTasks.SUGGESTED, key = { it.id }) { s ->
                        var on by remember(version) { mutableStateOf(DailyTasks.isOn(s.id)) }
                        Row(Modifier.fillMaxWidth().clickable { on = !on; DailyTasks.setOn(s.id, on) }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(s.emoji, fontSize = 20.sp)
                            Spacer(Modifier.width(10.dp))
                            Column(Modifier.weight(1f)) {
                                Text(if (ar) s.ar else s.en, fontWeight = FontWeight.Medium)
                                Text(if (ar) s.hintAr else s.hintEn, color = c.muted, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            }
                            Switch(checked = on, onCheckedChange = { on = it; DailyTasks.setOn(s.id, it) })
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { customize = false }) { Text(if (ar) "تم" else "Done") } },
        )
    }
}

@Composable
private fun Header(day: LocalDate, today: LocalDate, ar: Boolean, hijri: String?, done: Int, total: Int, streak: Int) {
    val ratio = if (total == 0) 0f else done.toFloat() / total
    val anim by animateFloatAsState(ratio, tween(600), label = "progress")
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(HeaderGradient).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    (if (day == today) (if (ar) "اليوم · " else "Today · ") else "") + dayName(day.dayOfWeek, ar),
                    color = Color.White, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge,
                )
                Text(hijri ?: day.toString(), color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(6.dp))
                Text(
                    when {
                        total > 0 && done == total -> if (ar) "ما شاء الله! أتممت مهام اليوم 🌿" else "MashaAllah! All done today 🌿"
                        ratio >= 0.5f -> if (ar) "أحسنت، واصل — بقي القليل" else "Well done — keep going"
                        done > 0 -> if (ar) "بداية مباركة، استمر" else "A blessed start, keep going"
                        else -> if (ar) "«أحبّ الأعمال إلى الله أدومها وإن قلّ»" else "\"The most beloved deeds to Allah are the most consistent, even if small\""
                    },
                    color = Color.White.copy(alpha = 0.92f), style = MaterialTheme.typography.bodySmall,
                )
                if (streak > 0) Surface(shape = RoundedCornerShape(50), color = Color.White.copy(alpha = 0.16f), modifier = Modifier.padding(top = 6.dp)) {
                    Text(
                        "🔥 " + if (ar) "الصلوات الخمس: " + when (streak) { 1 -> "يوم واحد"; 2 -> "يومان متتاليان"; in 3..10 -> "$streak أيام متتالية"; else -> "$streak يومًا متتاليًا" } else "$streak-day five-prayer streak",
                        Modifier.padding(horizontal = 10.dp, vertical = 4.dp), color = Color(0xFFF3D991), fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
            Box(Modifier.size(96.dp), contentAlignment = Alignment.Center) {
                Canvas(Modifier.fillMaxSize()) {
                    val sw = 9.dp.toPx()
                    val inset = sw / 2
                    drawArc(Color.White.copy(alpha = 0.18f), 0f, 360f, false, Offset(inset, inset), Size(size.width - sw, size.height - sw), style = Stroke(sw))
                    drawArc(
                        Brush.sweepGradient(listOf(Color(0xFFF3D991), Color(0xFFCDA54C), Color(0xFFF3D991))),
                        -90f, 360f * anim, false, Offset(inset, inset), Size(size.width - sw, size.height - sw), style = Stroke(sw, cap = StrokeCap.Round),
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("${(ratio * 100).toInt()}%", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                    Text("$done/$total", color = Color.White.copy(alpha = 0.8f), fontSize = 12.sp)
                }
            }
        }
    }
}

/** The last 7 days: tap a day to see (and fill in) what was done. */
@Composable
private fun WeekStrip(today: LocalDate, selected: LocalDate, ar: Boolean, version: Int, onPick: (LocalDate) -> Unit) {
    val c = Tilawa.colors
    val days = remember(today) { (6 downTo 0).map { today.minus(DatePeriod(days = it)) } }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        days.forEach { d ->
            val r = remember(version, d, ar) { DailyTasks.ratio(d, ar) }
            val sel = d == selected
            Column(
                Modifier.clip(RoundedCornerShape(14.dp)).background(if (sel) c.brandSoft else Color.Transparent).clickable { onPick(d) }.padding(horizontal = 6.dp, vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(shortDay(d.dayOfWeek, ar), fontSize = 11.sp, color = if (sel) c.brand else c.muted, fontWeight = if (sel) FontWeight.Bold else FontWeight.Normal)
                Box(Modifier.size(30.dp), contentAlignment = Alignment.Center) {
                    val trackColor = c.muted.copy(alpha = 0.22f)
                    Canvas(Modifier.fillMaxSize()) {
                        val sw = 3.5.dp.toPx()
                        drawArc(trackColor, 0f, 360f, false, Offset(sw / 2, sw / 2), Size(size.width - sw, size.height - sw), style = Stroke(sw))
                        if (r > 0f) drawArc(c.brand, -90f, 360f * r, false, Offset(sw / 2, sw / 2), Size(size.width - sw, size.height - sw), style = Stroke(sw, cap = StrokeCap.Round))
                    }
                    Text("${d.dayOfMonth}", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = if (r >= 1f) c.brand else c.text)
                }
            }
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun TaskRow(
    t: DayTask, count: Int, ar: Boolean, time: String?,
    state: com.tilawaspace.app.data.TaskTime, startAt: String?,
    onTap: () -> Unit, onReset: () -> Unit, onOpen: (() -> Unit)?, onRemove: (() -> Unit)?,
) {
    val c = Tilawa.colors
    val done = count >= t.target
    val locked = state == com.tilawaspace.app.data.TaskTime.LOCKED && !done
    val passed = state == com.tilawaspace.app.data.TaskTime.PASSED && !done
    val accent = if (t.group == TaskGroup.FARD) c.brand else if (t.group == TaskGroup.TODAY) c.gold else c.brand
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = if (done) c.brandSoft else c.surface,
        modifier = Modifier.fillMaxWidth().animateContentSize().graphicsLayer { alpha = if (locked || passed) 0.62f else 1f }.clip(RoundedCornerShape(16.dp))
            .border(1.dp, if (done) c.brand.copy(alpha = 0.35f) else c.border, RoundedCornerShape(16.dp))
            // Long-press: a counter resets; a removable task asks to be removed.
            .combinedClickable(onClick = onTap, onLongClick = if (t.target > 1 && count > 0) onReset else onRemove),
    ) {
        Column(Modifier.padding(horizontal = 14.dp, vertical = 12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                // Check circle
                Box(
                    Modifier.size(28.dp).clip(CircleShape)
                        .background(if (done) accent else Color.Transparent)
                        .border(2.dp, if (done) accent else c.border, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    if (done) Canvas(Modifier.size(14.dp)) {
                        val w = size.width; val h = size.height
                        val path = androidx.compose.ui.graphics.Path().apply { moveTo(w * 0.1f, h * 0.55f); lineTo(w * 0.4f, h * 0.85f); lineTo(w * 0.92f, h * 0.18f) }
                        drawPath(path, Color.White, style = Stroke(2.4.dp.toPx(), cap = StrokeCap.Round, join = androidx.compose.ui.graphics.StrokeJoin.Round))
                    }
                }
                Spacer(Modifier.width(12.dp))
                Text(t.emoji, fontSize = 20.sp)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            if (ar) t.ar else t.en, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis,
                            color = if (done) c.muted else c.text, textDecoration = if (done && t.target <= 1) TextDecoration.LineThrough else null,
                            modifier = Modifier.weight(1f, fill = false),
                        )
                        val badge = when {
                            t.id == "sunrise" -> (if (ar) "سنة" else "Sunnah") to false
                            t.fixed -> (if (ar) "فرض" else "Fard") to true
                            else -> null
                        }
                        badge?.let { (label, fard) ->
                            Spacer(Modifier.width(6.dp))
                            Text(label, fontSize = 10.sp, color = if (fard) c.brand else c.gold, fontWeight = FontWeight.Bold,
                                modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(if (fard) c.brandSoft else c.goldSoft).padding(horizontal = 5.dp, vertical = 1.dp))
                        }
                    }
                    val hint = if (ar) t.hintAr else t.hintEn
                    val status = when {
                        locked -> "🔒 " + (if (ar) "يبدأ ${startAt ?: ""}" else "Starts ${startAt ?: ""}")
                        passed && t.group != TaskGroup.FARD -> if (ar) "فات وقتها اليوم" else "Its time has passed today"
                        else -> null
                    }
                    if (hint.isNotBlank() || time != null || status != null) Text(
                        listOfNotNull(status, time.takeIf { !locked }, hint.takeIf { it.isNotBlank() }).joinToString(" · "),
                        color = c.muted, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis,
                    )
                }
                if (onOpen != null) TextButton(onClick = onOpen) { Text(if (ar) "افتح" else "Open", color = c.brand, fontWeight = FontWeight.SemiBold) }
                if (t.group == TaskGroup.MINE && onRemove != null) IconButton(onClick = onRemove) { Icon(PhR.Trash, if (ar) "حذف" else "Delete", Modifier.size(18.dp), tint = c.muted) }
            }
            if (t.target > 1) {
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    LinearProgressIndicator(
                        progress = { count.toFloat() / t.target },
                        modifier = Modifier.weight(1f).height(8.dp).clip(RoundedCornerShape(50)),
                        color = accent, trackColor = c.border,
                    )
                    Spacer(Modifier.width(10.dp))
                    Text("$count / ${t.target}", fontWeight = FontWeight.Bold, color = if (done) c.brand else c.text, fontSize = 13.sp)
                }
                if (!done) Text(
                    if (ar) "اضغط للعدّ · اضغط مطولًا للتصفير" else "Tap to count · long-press to reset",
                    color = c.muted, fontSize = 11.sp, modifier = Modifier.padding(top = 4.dp),
                )
            }
        }
    }
}

/** Compact home card: today's progress, opens the tasks screen. */
@Composable
fun DailyTasksCard() {
    val ar = isAr()
    val c = Tilawa.colors
    val nav = nav()
    val version by DailyTasks.version.collectAsState()
    val today = remember { DailyTasks.today() }
    val list = remember(version, ar) { DailyTasks.forDay(today, ar) }
    val counts = remember(version) { DailyTasks.counts(today) }
    val done = list.count { (counts[it.id] ?: 0) >= it.target }
    val lang = LocalLang.current
    // Next, by the time of day (see DailyTasks.next): never a task whose time has passed.
    var now by remember { mutableStateOf(kotlinx.datetime.Clock.System.now()) }
    androidx.compose.runtime.LaunchedEffect(Unit) { while (true) { kotlinx.coroutines.delay(30_000); now = kotlinx.datetime.Clock.System.now() } }
    val times = remember(lang, version) { DailyTasks.timesFor(today) }
    val nx = DailyTasks.next(list, counts, times, now)
    val next = nx?.first
    val nextTime = nx?.second
    Card(Modifier.fillMaxWidth().clickable { nav.push(Screen.DailyTasks) }) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(52.dp), contentAlignment = Alignment.Center) {
                val r = if (list.isEmpty()) 0f else done.toFloat() / list.size
                val trackColor = c.muted.copy(alpha = 0.22f)
                Canvas(Modifier.fillMaxSize()) {
                    val sw = 5.dp.toPx()
                    drawArc(trackColor, 0f, 360f, false, Offset(sw / 2, sw / 2), Size(size.width - sw, size.height - sw), style = Stroke(sw))
                    drawArc(c.brand, -90f, 360f * r, false, Offset(sw / 2, sw / 2), Size(size.width - sw, size.height - sw), style = Stroke(sw, cap = StrokeCap.Round))
                }
                Text("$done/${list.size}", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = c.brand)
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text("✅ " + (if (ar) "مهامي اليومية" else "Daily tasks"), fontWeight = FontWeight.Bold, color = c.brand)
                Text(
                    next?.let { (if (ar) "التالي: " else "Next: ") + (if (ar) it.ar else it.en) + (nextTime?.let { t -> " · $t" } ?: "") } ?:(if (ar) "أتممت مهام اليوم، ما شاء الله 🌿" else "All done today, MashaAllah 🌿"),
                    style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}
