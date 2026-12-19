package com.tilawaspace.app.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.material3.LocalTextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.KeepScreenOn
import com.tilawaspace.app.data.Dhikr
import com.tilawaspace.app.data.Tasbih
import com.tilawaspace.app.data.TasbihEngine
import com.tilawaspace.app.data.TasbihEvent
import com.tilawaspace.app.TasbihStore
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.datetime.minus
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * The tasbih: tap anywhere on the counter (or the volume buttons, when chosen) to count. Each
 * remembrance has its target (33, 100…); a finished round is announced with a longer vibration and the
 * next tap starts the next one. "After the prayer" runs 33·33·33·1 by itself. The count is shared
 * with the home-screen tasbih widget.
 */
@Composable
fun TasbihScreen() {
    val ar = isAr()
    val c = Tilawa.colors
    val state by Tasbih.state.collectAsState()
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    var picker by remember { mutableStateOf(false) }
    var settings by remember { mutableStateOf(false) }
    var confirmReset by remember { mutableStateOf(false) }
    var banner by remember { mutableStateOf<String?>(null) }
    val pulse = remember { Animatable(1f) }
    val focus = remember { FocusRequester() }

    KeepScreenOn()
    LaunchedEffect(Unit) {
        Tasbih.reload()
        runCatching { focus.requestFocus() }
        // The widget can count while this screen is open (split screen, or back from the home screen).
        var last = TasbihStore.read()
        while (true) {
            delay(1200)
            val now = TasbihStore.read()
            if (now != last) { last = now; Tasbih.reload() }
        }
    }

    val cur = TasbihEngine.current(state)
    val target = cur.target
    val num = { n: Int -> if (ar) arabicDigits(n) else n.toString() }

    fun count() {
        val e = Tasbih.tap()
        if (state.vibrate) haptic.performHapticFeedback(if (e == TasbihEvent.COUNT) HapticFeedbackType.TextHandleMove else HapticFeedbackType.LongPress)
        val after = Tasbih.state.value
        banner = when (e) {
            TasbihEvent.COUNT -> null
            TasbihEvent.ROUND -> if (ar) "✓ اكتملت الدورة ${num(after.rounds)} — اضغط للبدء من جديد" else "✓ Round ${after.rounds} complete — tap to start again"
            TasbihEvent.STEP -> {
                val next = TasbihEngine.PROGRAM.getOrNull(after.seq + 1)
                if (ar) "✓ أحسنت — التالي: ${next?.ar ?: ""}" else "✓ Done — next: ${next?.en?.substringBefore(" —") ?: ""}"
            }
            TasbihEvent.PROGRAM -> if (ar) "✓ تمّت أذكار ختام الصلاة — تقبّل الله منك" else "✓ The after-prayer remembrance is complete — may Allah accept it"
        }
        scope.launch {
            if (e == TasbihEvent.ROUND || e == TasbihEvent.PROGRAM) com.tilawaspace.app.data.AppStore.goodMoment()
            if (e != TasbihEvent.COUNT) {
                // The round completes: a second, stronger buzz.
                if (state.vibrate) { delay(140); haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
            }
        }
        scope.launch { pulse.snapTo(0.95f); pulse.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium)) }
    }

    ScreenFrame(
        title = if (ar) "السبحة" else "Tasbih",
        actions = {
            IconButton(onClick = { settings = true }) { Icon(PhR.Gear, if (ar) "الإعدادات" else "Settings") }
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding)
                .focusRequester(focus).focusable()
                .onPreviewKeyEvent { ev ->
                    if (state.volumeKeys && (ev.key == Key.VolumeUp || ev.key == Key.VolumeDown)) {
                        if (ev.type == KeyEventType.KeyDown) count()
                        true
                    } else false
                }
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Quick choices: after the prayer, and the most used remembrances.
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Chip(if (ar) "🕌 بعد الصلاة" else "🕌 After prayer", state.seq >= 0) { Tasbih.startProgram(); banner = null }
                TasbihEngine.all(state).filter { it.id in listOf("subhan", "hamd", "takbir", "istighfar", "salawat", "tahlil") }.forEach { d ->
                    Chip(if (ar) d.ar else d.en.substringBefore(" —"), state.seq < 0 && state.cur == d.id) { Tasbih.select(d.id); banner = null }
                }
                Chip(if (ar) "المزيد…" else "More…", false) { picker = true }
            }

            // The remembrance.
            Column(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp).clip(RoundedCornerShape(20.dp))
                    .background(c.surface).border(1.dp, c.border, RoundedCornerShape(20.dp))
                    .clickable { picker = true }.padding(horizontal = 18.dp, vertical = 14.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                if (state.seq >= 0) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(if (ar) "أذكار ختام الصلاة" else "After the prayer", color = c.gold, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium)
                        TasbihEngine.PROGRAM.indices.forEach { i ->
                            Box(Modifier.size(if (i == state.seq) 18.dp else 8.dp, 8.dp).clip(CircleShape).background(if (i <= state.seq) c.brand else c.border))
                        }
                    }
                }
                Text(
                    cur.ar, fontFamily = quranFont(), fontSize = if (cur.ar.length > 40) 22.sp else 30.sp, lineHeight = if (cur.ar.length > 40) 38.sp else 48.sp,
                    color = c.text, textAlign = TextAlign.Center, fontWeight = FontWeight.Bold,
                )
                if (!ar || cur.en != cur.ar) Text(cur.en, color = c.muted, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
            }

            // The beads and the count: the whole circle is the button.
            BoxWithConstraints(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 18.dp), contentAlignment = Alignment.Center) {
                val side = min(maxWidth.value, 340f).dp
                Box(
                    Modifier.size(side).scale(pulse.value).clip(CircleShape)
                        .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) { count() },
                    contentAlignment = Alignment.Center,
                ) {
                    Beads(count = state.count, target = target, brand = c.brand, gold = c.gold, track = c.border)
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(num(state.count), fontSize = 76.sp, fontWeight = FontWeight.Bold, color = Color.White, lineHeight = 80.sp)
                        Text(
                            if (target > 0) (if (ar) "من ${num(target)}" else "of $target") else (if (ar) "عدّ حر" else "open count"),
                            color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.titleSmall,
                        )
                        if (state.rounds > 0) Text(
                            if (state.seq >= 0) (if (ar) "مرات الإتمام: ${num(state.rounds)}" else "Completed: ${state.rounds}")
                            else (if (ar) "الدورات: ${num(state.rounds)}" else "Rounds: ${state.rounds}"),
                            color = c.gold, style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                }
            }

            Text(
                banner ?: (if (ar) "اضغط على الدائرة للتسبيح" + (if (state.volumeKeys) " أو بأزرار الصوت" else "") else "Tap the circle to count" + (if (state.volumeKeys) " or use the volume buttons" else "")),
                color = if (banner != null) c.brand else c.muted, fontWeight = if (banner != null) FontWeight.Bold else FontWeight.Normal,
                style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 24.dp),
            )

            Row(Modifier.padding(vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                RoundAction(if (ar) "↶ تراجع" else "↶ Undo", enabled = state.count > 0) { Tasbih.undo(); banner = null }
                RoundAction(if (ar) "⟲ تصفير" else "⟲ Reset", enabled = state.count > 0 || state.rounds > 0) { confirmReset = true }
                RoundAction(if (ar) "التالي ›" else "Next ›", enabled = true) { Tasbih.next(); banner = null }
            }

            // A gentle reminder: presence of heart over the number.
            Column(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(bottom = 12.dp).clip(RoundedCornerShape(18.dp))
                    .background(c.goldSoft.copy(alpha = 0.5f)).border(1.dp, c.gold.copy(alpha = 0.35f), RoundedCornerShape(18.dp))
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    (if (ar) "ليكن تسبيحك من القلب: تدبّر ما تقول، واجعل العدّاد عونًا لك لا غاية." else "Let your tasbih come from the heart: reflect on what you say, and let the counter help you — not be the goal."),
                    color = c.text, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodyMedium, lineHeight = 22.sp,
                )
                // Always right-to-left (the brackets ﴿ ﴾ face the right way in English too).
                Text("﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾", fontFamily = quranFont(), fontSize = 19.sp, color = c.brand, textAlign = TextAlign.Center, style = LocalTextStyle.current.copy(textDirection = TextDirection.Rtl))
                Text(if (ar) "[الرعد: ٢٨]" else "[Ar-Ra'd 13:28]", color = c.muted, fontSize = 11.sp)
            }
            DhikrReminderCard(ar)
            Stats(state, ar)
            Spacer(Modifier.height(24.dp))
        }
    }

    if (picker) DhikrPicker(ar, onDismiss = { picker = false })
    if (settings) TasbihSettings(ar, onDismiss = { settings = false })
    if (confirmReset) AlertDialog(
        onDismissRequest = { confirmReset = false },
        title = { Text(if (ar) "تصفير العدّاد؟" else "Reset the counter?") },
        text = { Text(if (ar) "يعود العدّ إلى صفر. مجموعك اليومي والكلي يبقى كما هو." else "The count goes back to zero. Your daily and all-time totals stay.") },
        confirmButton = { TextButton(onClick = { Tasbih.reset(); banner = null; confirmReset = false }) { Text(if (ar) "تصفير" else "Reset", color = c.danger) } },
        dismissButton = { TextButton(onClick = { confirmReset = false }) { Text(t(T.cancel)) } },
    )
}

/** The tasbih drawn as a ring of beads: the counted ones in gold, a gold arc for the progress to the target. */
@Composable
private fun Beads(count: Int, target: Int, brand: Color, gold: Color, track: Color) {
    val beads = when { target in 1..33 -> target; target in 34..100 -> 33; else -> 33 }
    val lit = if (target in 1..33) count.coerceAtMost(target) else if (count == 0) 0 else ((count - 1) % beads) + 1
    val progress by animateFloatAsState(if (target > 0) (count.toFloat() / target).coerceIn(0f, 1f) else 0f, tween(220))
    Canvas(Modifier.fillMaxSize()) {
        val r = size.minDimension / 2
        val center = Offset(size.width / 2, size.height / 2)
        // Body: a deep green disc with a soft light from above.
        drawCircle(Brush.radialGradient(listOf(brand.copy(alpha = 0.92f), Color(0xFF0A3F31)), center = center - Offset(0f, r * 0.35f), radius = r * 1.3f), r * 0.80f, center)
        // Progress arc to the target.
        val arcR = r * 0.80f + 9.dp.toPx()
        drawArc(track.copy(alpha = 0.6f), -90f, 360f, false, center - Offset(arcR, arcR), Size(arcR * 2, arcR * 2), style = Stroke(5.dp.toPx()))
        if (progress > 0f) drawArc(gold, -90f, 360f * progress, false, center - Offset(arcR, arcR), Size(arcR * 2, arcR * 2), style = Stroke(5.dp.toPx(), cap = StrokeCap.Round))
        // The beads, from the top, clockwise.
        val beadR = (r - 2.dp.toPx() - (r * 0.80f + 15.dp.toPx())).coerceAtLeast(3.dp.toPx()).coerceAtMost(9.dp.toPx())
        val ringR = r - beadR - 1.dp.toPx()
        for (i in 0 until beads) {
            val a = -PI / 2 + 2 * PI * i / beads
            val p = center + Offset((ringR * cos(a)).toFloat(), (ringR * sin(a)).toFloat())
            val on = i < lit
            drawCircle(if (on) gold else track, beadR, p)
            drawCircle(Color.White.copy(alpha = if (on) 0.45f else 0.25f), beadR * 0.35f, p - Offset(beadR * 0.3f, beadR * 0.3f))
        }
    }
}

@Composable
private fun Chip(text: String, on: Boolean, onClick: () -> Unit) {
    val c = Tilawa.colors
    Text(
        text, maxLines = 1, fontWeight = if (on) FontWeight.Bold else FontWeight.Normal, color = if (on) Color.White else c.text,
        style = MaterialTheme.typography.labelLarge,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(if (on) c.brand else c.surface).border(1.dp, if (on) c.brand else c.border, RoundedCornerShape(50))
            .clickable(onClick = onClick).padding(horizontal = 14.dp, vertical = 8.dp),
    )
}

@Composable
private fun RoundAction(text: String, enabled: Boolean, onClick: () -> Unit) {
    val c = Tilawa.colors
    Text(
        text, color = if (enabled) c.brand else c.muted, fontWeight = FontWeight.SemiBold,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(if (enabled) c.brandSoft else c.surface2)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp),
    )
}

/** Today, the last 7 days and all time, and the most said remembrances. */
@Composable
private fun Stats(s: com.tilawaspace.app.data.TasbihState, ar: Boolean) {
    val c = Tilawa.colors
    val num = { n: Long -> if (ar) arabicDigits(n.toInt()) else n.toString() }
    // Always the last 7 days (today last), a day without tasbih as an empty bar.
    val week = remember(s.days, s.day) {
        val today = runCatching { kotlinx.datetime.LocalDate.parse(TasbihEngine.todayString()) }.getOrNull()
        if (today == null) emptyList() else (6 downTo 0).map { back ->
            val d = today.minus(back, kotlinx.datetime.DateTimeUnit.DAY).toString()
            d to (s.days[d] ?: 0)
        }
    }
    val weekTotal = week.sumOf { it.second }
    val todayCount = if (s.day == TasbihEngine.todayString()) s.today else 0
    val todayKey = TasbihEngine.todayString()
    val streak = remember(s.days, todayKey) {
        val today = runCatching { kotlinx.datetime.LocalDate.parse(todayKey) }.getOrNull()
        var n = 0
        if (today != null) for (i in 0 until 60) {
            val v = s.days[today.minus(i, kotlinx.datetime.DateTimeUnit.DAY).toString()] ?: 0
            if (v > 0) n++ else if (i > 0) break
        }
        n
    }
    val cardMod = Modifier.fillMaxWidth().padding(horizontal = 16.dp).clip(RoundedCornerShape(20.dp)).background(c.surface)
        .border(1.dp, c.border, RoundedCornerShape(20.dp)).padding(horizontal = 16.dp, vertical = 14.dp)
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        // 1) Totals: three numbers in one airy row, the streak beside the title.
        Column(cardMod, verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (ar) "إحصاءاتك" else "Your stats", fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                if (streak > 0) Text(
                    "🔥 " + (if (ar) "${arabicDigits(streak)} ${if (streak == 1) "يوم" else if (streak <= 10) "أيام" else "يومًا"} متتالية" else "$streak-day streak"),
                    color = c.gold, fontWeight = FontWeight.Bold, fontSize = 12.sp,
                    modifier = Modifier.clip(RoundedCornerShape(50)).background(c.goldSoft).padding(horizontal = 10.dp, vertical = 4.dp),
                )
            }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                listOf(
                    (if (ar) "اليوم" else "Today") to todayCount.toLong(),
                    (if (ar) "آخر ٧ أيام" else "Last 7 days") to weekTotal.toLong(),
                    (if (ar) "المجموع" else "All time") to s.total,
                ).forEachIndexed { i, (label, value) ->
                    if (i > 0) Box(Modifier.width(1.dp).height(34.dp).background(c.border))
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(num(value), color = c.brand, fontWeight = FontWeight.Bold, fontSize = 22.sp, lineHeight = 26.sp, maxLines = 1)
                        Text(label, color = c.muted, fontSize = 12.sp, maxLines = 1)
                    }
                }
            }
        }
        // 2) This week: one circle per day (count inside, deeper green for more), the weekday's letter above.
        if (week.any { it.second > 0 }) Column(cardMod, verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(if (ar) "هذا الأسبوع" else "This week", fontWeight = FontWeight.Bold)
            val max = week.maxOf { it.second }.coerceAtLeast(1)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                week.forEach { (d, n) ->
                    val date = runCatching { kotlinx.datetime.LocalDate.parse(d) }.getOrNull()
                    val isToday = d == todayKey
                    val alpha = if (n == 0) 0f else 0.25f + 0.75f * n / max
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            date?.let { weekdayLetter(it.dayOfWeek.ordinal, ar) } ?: "", fontSize = 12.sp,
                            color = if (isToday) c.gold else c.muted, fontWeight = if (isToday) FontWeight.Bold else FontWeight.Normal,
                        )
                        Box(
                            Modifier.size(38.dp)
                                .then(if (isToday) Modifier.border(2.dp, c.gold, CircleShape).padding(3.dp) else Modifier)
                                .clip(CircleShape)
                                .background(if (n == 0) c.surface2 else c.brand.copy(alpha = alpha)),
                            contentAlignment = Alignment.Center,
                        ) {
                            if (n > 0) Text(
                                if (n >= 1000) (if (ar) "${arabicDigits(n / 1000)}k" else "${n / 1000}k") else num(n.toLong()),
                                color = if (alpha > 0.55f) Color.White else c.brand, fontWeight = FontWeight.Bold, fontSize = 11.sp, maxLines = 1,
                            )
                        }
                    }
                }
            }
        }
        // 3) Most said: the top three, each with a thin bar against the first.
        val top = s.per.entries.filter { it.value > 0 }.sortedByDescending { it.value }.take(3)
        if (top.isNotEmpty()) Column(cardMod, verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(if (ar) "الأكثر تسبيحًا" else "Most said", fontWeight = FontWeight.Bold)
            val all = TasbihEngine.all(s)
            val first = top.first().value.coerceAtLeast(1)
            top.forEach { (id, n) ->
                val d = all.firstOrNull { it.id == id } ?: return@forEach
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(if (ar) d.ar else d.en.substringBefore(" —"), maxLines = 1, modifier = Modifier.weight(1f), fontFamily = if (ar) quranFont() else null, fontSize = 16.sp)
                        Text(num(n), color = c.brand, fontWeight = FontWeight.Bold)
                    }
                    Box(Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(5.dp)).background(c.surface2)) {
                        Box(Modifier.fillMaxWidth(n.toFloat() / first).height(5.dp).clip(RoundedCornerShape(5.dp)).background(c.brand.copy(alpha = 0.7f)))
                    }
                }
            }
        }
    }
}

/** All remembrances: pick one, change its target, add your own. */
@Composable
private fun DhikrPicker(ar: Boolean, onDismiss: () -> Unit) {
    val c = Tilawa.colors
    val state by Tasbih.state.collectAsState()
    var editing by remember { mutableStateOf<Dhikr?>(null) }
    var adding by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (ar) "اختر الذكر" else "Choose a remembrance") },
        text = {
            LazyColumn(Modifier.heightIn(max = 460.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                item {
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (state.seq >= 0) c.brandSoft else c.surface2)
                            .clickable { Tasbih.startProgram(); onDismiss() }.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(if (ar) "🕌 أذكار ختام الصلاة" else "🕌 After the prayer", fontWeight = FontWeight.Bold)
                            Text(if (ar) "سبحان الله ٣٣ · الحمد لله ٣٣ · الله أكبر ٣٣ · ثم تمام المئة" else "SubhanAllah 33 · Alhamdulillah 33 · Allahu Akbar 33 · then the hundredth", color = c.muted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                val list = TasbihEngine.all(state)
                items(list.size) { i ->
                    val d = list[i]
                    val on = state.seq < 0 && state.cur == d.id
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (on) c.brandSoft else Color.Transparent)
                            .clickable { Tasbih.select(d.id); onDismiss() }.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(d.ar, fontFamily = quranFont(), fontSize = 17.sp, lineHeight = 28.sp, fontWeight = if (on) FontWeight.Bold else FontWeight.Normal)
                            if (!ar && d.en != d.ar) Text(d.en, color = c.muted, style = MaterialTheme.typography.bodySmall)
                        }
                        Text(
                            if (d.target > 0) (if (ar) arabicDigits(d.target) else d.target.toString()) else "∞",
                            color = c.gold, fontWeight = FontWeight.Bold,
                            modifier = Modifier.clip(RoundedCornerShape(50)).background(c.goldSoft).clickable { editing = d }.padding(horizontal = 10.dp, vertical = 4.dp),
                        )
                        if (d.id.startsWith("c")) IconButton(onClick = { Tasbih.removeCustom(d.id) }) { Icon(PhR.Trash, if (ar) "حذف" else "Delete", tint = c.danger) }
                    }
                }
                item {
                    TextButton(onClick = { adding = true }, modifier = Modifier.fillMaxWidth()) {
                        Icon(PhR.Plus, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp))
                        Text(if (ar) "أضف ذكرًا خاصًا بك" else "Add your own remembrance")
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text(if (ar) "تم" else "Done") } },
    )
    editing?.let { d ->
        var v by remember(d.id) { mutableStateOf(if (d.target > 0) d.target.toString() else "") }
        AlertDialog(
            onDismissRequest = { editing = null },
            title = { Text(if (ar) "عدد المرات" else "Target") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(d.ar, fontFamily = quranFont(), fontSize = 17.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(33, 34, 99, 100, 1000).forEach { n -> Chip(if (ar) arabicDigits(n) else "$n", v == "$n") { v = "$n" } }
                    }
                    OutlinedTextField(
                        v, { v = it.filter(Char::isDigit).take(6) }, singleLine = true,
                        label = { Text(if (ar) "العدد (اتركه فارغًا لعدّ حر)" else "Number (empty for an open count)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    )
                }
            },
            confirmButton = { TextButton(onClick = { Tasbih.setTarget(d.id, v.toIntOrNull() ?: 0); editing = null }) { Text(if (ar) "حفظ" else "Save") } },
            dismissButton = { TextButton(onClick = { editing = null }) { Text(t(T.cancel)) } },
        )
    }
    if (adding) {
        var text by remember { mutableStateOf("") }
        var n by remember { mutableStateOf("100") }
        AlertDialog(
            onDismissRequest = { adding = false },
            title = { Text(if (ar) "ذكر خاص بك" else "Your own remembrance") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(text, { text = it.take(300) }, label = { Text(if (ar) "نص الذكر" else "Text") }, minLines = 2)
                    OutlinedTextField(
                        n, { n = it.filter(Char::isDigit).take(6) }, singleLine = true,
                        label = { Text(if (ar) "عدد المرات" else "Target") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    )
                }
            },
            confirmButton = {
                TextButton(enabled = text.isNotBlank(), onClick = { Tasbih.addCustom(text, n.toIntOrNull() ?: 0); adding = false; onDismiss() }) { Text(if (ar) "إضافة" else "Add") }
            },
            dismissButton = { TextButton(onClick = { adding = false }) { Text(t(T.cancel)) } },
        )
    }
}

@Composable
private fun TasbihSettings(ar: Boolean, onDismiss: () -> Unit) {
    val c = Tilawa.colors
    val state by Tasbih.state.collectAsState()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (ar) "إعدادات السبحة" else "Tasbih settings") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                SettingRow(if (ar) "الاهتزاز مع كل تسبيحة" else "Vibrate on each count", if (ar) "واهتزاز أطول عند إتمام العدد" else "and a longer one when a round completes", state.vibrate) { Tasbih.setVibrate(it) }
                SettingRow(if (ar) "العدّ بأزرار الصوت" else "Count with the volume buttons", if (ar) "سبّح دون النظر إلى الشاشة (والشاشة لا تنطفئ هنا)" else "Count without looking (the screen stays on here)", state.volumeKeys) { Tasbih.setVolumeKeys(it) }
                Text(
                    if (ar) "💡 أضف ودجت «السبحة» إلى الشاشة الرئيسية لتسبّح منها مباشرة دون فتح التطبيق؛ العدّ واحد بين الودجت والتطبيق."
                    else "💡 Add the \"Tasbih\" widget to your home screen to count straight from it; the widget and the app share one count.",
                    color = c.muted, style = MaterialTheme.typography.bodySmall,
                )
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text(if (ar) "تم" else "Done") } },
    )
}

@Composable
private fun SettingRow(title: String, sub: String, on: Boolean, onChange: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, fontWeight = FontWeight.SemiBold)
            Text(sub, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
        }
        Switch(on, onChange, colors = androidx.compose.material3.SwitchDefaults.colors(checkedTrackColor = Tilawa.colors.brand, checkedThumbColor = Color.White, uncheckedTrackColor = Tilawa.colors.border, uncheckedThumbColor = Color.White, uncheckedBorderColor = Tilawa.colors.border))
    }
}

/** One letter for the weekday ([isoIndex]: 0 = Monday … 6 = Sunday). */
private fun weekdayLetter(isoIndex: Int, ar: Boolean): String =
    if (ar) listOf("ن", "ث", "ر", "خ", "ج", "س", "ح")[isoIndex] else listOf("M", "T", "W", "T", "F", "S", "S")[isoIndex]

/**
 * "Remember Allah / blessings on the Prophet ﷺ": a reminder with a short recited verse every so often,
 * heard even with the phone locked; quiet outside the chosen hours.
 */
@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
private fun DhikrReminderCard(ar: Boolean) {
    val c = Tilawa.colors
    val cfg by com.tilawaspace.app.data.DhikrReminder.config.collectAsState()
    val set = { n: com.tilawaspace.app.data.DhikrReminderConfig -> com.tilawaspace.app.data.DhikrReminder.set(n) }
    val num = { n: Int -> if (ar) arabicDigits(n) else n.toString() }
    fun hour(h: Int): String = if (ar) {
        val h12 = if (h % 12 == 0) 12 else h % 12
        "${arabicDigits(h12)} ${if (h < 12) "ص" else "م"}"
    } else "${if (h % 12 == 0) 12 else h % 12} ${if (h < 12) "AM" else "PM"}"
    Column(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(bottom = 12.dp).clip(RoundedCornerShape(18.dp))
            .background(c.surface).border(1.dp, if (cfg.on) c.brand.copy(alpha = 0.5f) else c.border, RoundedCornerShape(18.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(if (ar) "🔔 تذكير: اذكر الله، وصلِّ على محمد ﷺ" else "🔔 Reminder: remember Allah, bless the Prophet ﷺ", fontWeight = FontWeight.Bold)
                Text(
                    if (ar) "يذكّرك التطبيق بصوتٍ مسموع كل فترة: قارئ يتلو ﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ﴾ أو ﴿اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا﴾، ويظهر معه إشعار، حتى والهاتف مقفل."
                    else "Every so often you hear a reciter read “Allah and His angels send blessings on the Prophet” or “Remember Allah often”, with a notification, even when the phone is locked.",
                    color = c.muted, style = MaterialTheme.typography.bodySmall,
                )
            }
            Spacer(Modifier.width(8.dp))
            Switch(cfg.on, { set(cfg.copy(on = it)) }, colors = androidx.compose.material3.SwitchDefaults.colors(checkedTrackColor = c.brand, checkedThumbColor = Color.White, uncheckedTrackColor = c.border, uncheckedThumbColor = Color.White, uncheckedBorderColor = c.border))
        }
        if (cfg.on) {
            Text(if (ar) "الذكر" else "Reminder", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
            androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Chip(if (ar) "صلِّ على محمد ﷺ" else "Blessings ﷺ", cfg.kind == "salah") { set(cfg.copy(kind = "salah")) }
                Chip(if (ar) "اذكر الله" else "Remember Allah", cfg.kind == "zikr") { set(cfg.copy(kind = "zikr")) }
                Chip(if (ar) "بالتناوب" else "Both, in turn", cfg.kind == "both") { set(cfg.copy(kind = "both")) }
            }
            Text(if (ar) "كل" else "Every", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
            androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                com.tilawaspace.app.data.DhikrReminder.INTERVALS.forEach { m ->
                    val label = when {
                        m < 60 -> if (ar) "نصف ساعة" else "30 min"
                        m == 60 -> if (ar) "ساعة" else "1 hour"
                        m == 120 -> if (ar) "ساعتين" else "2 hours"
                        else -> if (ar) "${num(m / 60)} ساعات" else "${m / 60} hours"
                    }
                    Chip(label, cfg.everyMin == m) { set(cfg.copy(everyMin = m)) }
                }
            }
            Text(if (ar) "الساعات" else "Hours", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
            androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(if (ar) "من" else "From", color = c.muted)
                    HourStepper(hour(cfg.fromHour), onMinus = { set(cfg.copy(fromHour = (cfg.fromHour + 23) % 24)) }, onPlus = { set(cfg.copy(fromHour = (cfg.fromHour + 1) % 24)) })
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(if (ar) "إلى" else "to", color = c.muted)
                    HourStepper(hour(cfg.toHour), onMinus = { set(cfg.copy(toHour = (cfg.toHour + 23) % 24)) }, onPlus = { set(cfg.copy(toHour = (cfg.toHour + 1) % 24)) })
                }
            }
            Text(
                if (ar) "لا يصلك تذكير خارج هذه الساعات (راحة في الليل). يُسمع على مستوى صوت الإشعارات، ويصمت إذا كان الهاتف على الصامت."
                else "No reminders outside these hours (quiet at night). It plays at the notification volume and stays silent when the phone is on silent.",
                color = c.muted, style = MaterialTheme.typography.bodySmall,
            )
            // Hear each reminder now (on the media volume).
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ListenButton(if (ar) "استمع: صلِّ على محمد ﷺ" else "Listen: blessings on the Prophet ﷺ") { com.tilawaspace.app.DhikrAlarms.preview("salah") }
                ListenButton(if (ar) "استمع: اذكر الله" else "Listen: remember Allah") { com.tilawaspace.app.DhikrAlarms.preview("zikr") }
            }
        }
    }
}

@Composable
private fun ListenButton(text: String, onClick: () -> Unit) {
    val c = Tilawa.colors
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(50)).background(c.brandSoft).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Icon(PhF.Play, null, tint = c.brand, modifier = Modifier.size(18.dp))
        Text(text, color = c.brand, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
    }
}

@Composable
private fun HourStepper(label: String, onMinus: () -> Unit, onPlus: () -> Unit) {
    val c = Tilawa.colors
    Row(
        Modifier.clip(RoundedCornerShape(50)).background(c.surface2),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("−", color = c.brand, fontWeight = FontWeight.Bold, modifier = Modifier.clickable(onClick = onMinus).padding(horizontal = 12.dp, vertical = 6.dp))
        Text(label, fontWeight = FontWeight.SemiBold, modifier = Modifier.widthIn(min = 52.dp), textAlign = TextAlign.Center)
        Text("+", color = c.brand, fontWeight = FontWeight.Bold, modifier = Modifier.clickable(onClick = onPlus).padding(horizontal = 12.dp, vertical = 6.dp))
    }
}
