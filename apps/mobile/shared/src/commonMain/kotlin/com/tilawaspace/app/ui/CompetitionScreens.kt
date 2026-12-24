package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Competition
import com.tilawaspace.app.data.CompetitionParticipant
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.cancelCompetition
import com.tilawaspace.app.data.competition
import com.tilawaspace.app.data.competitionParticipants
import com.tilawaspace.app.data.decideParticipant
import com.tilawaspace.app.data.joinCompetition
import com.tilawaspace.app.data.leaveCompetition
import com.tilawaspace.app.data.publishResults
import com.tilawaspace.app.data.saveCompetition
import kotlinx.coroutines.launch
import io.ktor.http.encodeURLQueryComponent
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.atStartOfDayIn
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours

private val GoldA = Color(0xFFE9C46A)
private val GoldB = Color(0xFFC9952E)
private val GoldText = Color(0xFF9A7420)

// ───────────────────────────── Text helpers (same wording as the website) ─────────────────────────────

private val MONTHS_AR = listOf("يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر")
private val MONTHS_EN = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
private val DAYS_AR = listOf("الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد")
private val DAYS_EN = listOf("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")

internal fun compDate(iso: String, ar: Boolean): String {
    val t = runCatching { Instant.parse(iso).toLocalDateTime(TimeZone.currentSystemDefault()) }.getOrNull() ?: return iso
    val h = t.hour % 12 == 0 && t.hour != 0 || t.hour == 12
    val hour12 = if (t.hour % 12 == 0) 12 else t.hour % 12
    val mm = t.minute.toString().padStart(2, '0')
    val ampm = if (t.hour < 12) (if (ar) "ص" else "AM") else (if (ar) "م" else "PM")
    @Suppress("UNUSED_VARIABLE") val unused = h
    val d = t.dayOfWeek.ordinal
    return if (ar) "${DAYS_AR[d]}، ${t.dayOfMonth} ${MONTHS_AR[t.monthNumber - 1]} ${t.year} · $hour12:$mm $ampm"
    else "${DAYS_EN[d]}, ${t.dayOfMonth} ${MONTHS_EN[t.monthNumber - 1]} ${t.year} · $hour12:$mm $ampm"
}

private fun phaseText(p: String, ar: Boolean) = when (p) {
    "OPEN" -> if (ar) "التسجيل مفتوح" else "Registration open"
    "FULL" -> if (ar) "اكتمل العدد" else "All places taken"
    "CLOSED" -> if (ar) "انتهى التسجيل" else "Registration closed"
    "STARTED" -> if (ar) "بدأت المسابقة" else "Started"
    "FINISHED" -> if (ar) "أُعلنت النتائج" else "Results published"
    else -> if (ar) "أُلغيت" else "Cancelled"
}

@Composable
private fun phaseColors(p: String): Pair<Color, Color> {
    val c = Tilawa.colors
    return when (p) {
        "OPEN" -> c.brand to c.brandSoft
        "FULL" -> Color(0xFFA86A0E) to Color(0x29E9A23B)
        "STARTED" -> Color(0xFF2563EB) to Color(0x243B82F6)
        "FINISHED" -> GoldText to Color(0x33D4A84A)
        "CANCELLED" -> c.danger to Color(0x1FDC2626)
        else -> c.muted to c.surface2
    }
}

internal fun scopeText(c: Competition, ar: Boolean): String = when (c.scope) {
    "WHOLE" -> if (ar) "القرآن الكريم كاملًا" else "The whole Quran"
    "ANY" -> if (ar) "غير محدد — أي مقدار من القرآن يختاره المتسابق" else "Open — any amount of the Quran, chosen by each participant"
    "JUZ" -> if (c.juz.size == 1) (if (ar) "الجزء ${c.juz[0]}" else "Juz' ${c.juz[0]}") else (if (ar) "الأجزاء: " else "Juz' ") + c.juz.joinToString(if (ar) "، " else ", ")
    else -> {
        val names = c.surahs.take(6).mapNotNull { n -> SURAHS.getOrNull(n - 1)?.let { if (ar) "سورة ${it.nameAr}" else it.nameTranslit } }
        names.joinToString(if (ar) "، " else ", ") + if (c.surahs.size > 6) (if (ar) " و${c.surahs.size - 6} أخرى" else " and ${c.surahs.size - 6} more") else ""
    }
}

internal fun ageText(c: Competition, ar: Boolean): String = when {
    c.ageMin == null && c.ageMax == null -> if (ar) "كل الأعمار" else "All ages"
    c.ageMin != null && c.ageMax != null -> if (ar) "من ${c.ageMin} إلى ${c.ageMax} سنة" else "${c.ageMin}–${c.ageMax} years"
    c.ageMin != null -> if (ar) "${c.ageMin} سنة فأكثر" else "${c.ageMin}+ years"
    else -> if (ar) "حتى ${c.ageMax} سنة" else "Up to ${c.ageMax} years"
}

internal fun infoLabel(f: String, ar: Boolean) = when (f) {
    "FULL_NAME" -> if (ar) "الاسم الكامل" else "Full name"
    "AGE" -> if (ar) "السن" else "Age"
    "COUNTRY" -> if (ar) "الدولة/المنطقة" else "Country/Region"
    "CITY" -> if (ar) "المدينة / العنوان" else "City / address"
    else -> if (ar) "رقم الهاتف" else "Phone"
}
private val INFO_FIELDS = listOf("FULL_NAME", "AGE", "COUNTRY", "CITY", "PHONE")

private fun modeText(m: String, ar: Boolean) = when (m) {
    "ONLINE" -> if (ar) "أونلاين — من أي مكان" else "Online — from anywhere"
    "IN_PERSON" -> if (ar) "حضوري" else "In person"
    else -> if (ar) "أونلاين وحضوري" else "Online and in person"
}

// ───────────────────────────── Card (feed + post + competition page) ─────────────────────────────

/** The competition inside a post: details, places and the join button (same states as the website). */
@Composable
fun CompetitionCard(initial: Competition, organizerId: String, full: Boolean = false) {
    val nav = nav()
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var comp by remember(initial) { mutableStateOf(initial) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var confirmLeave by remember { mutableStateOf(false) }
    // The organizer can ask for details (name, age, city…): a short form before joining.
    var asking by remember { mutableStateOf(false) }
    val info = remember { mutableStateMapOf<String, String>() }
    val isOrganizer = me?.id == organizerId
    fun run(block: suspend () -> Competition) { busy = true; error = null; scope.launch { runCatching { block() }.onSuccess { comp = it }.onFailure { error = it.userMessage() }; busy = false } }

    if (confirmLeave) AlertDialog(
        onDismissRequest = { confirmLeave = false },
        text = { Text(if (comp.myStatus == "APPROVED") (if (ar) "هل تريد الانسحاب من المسابقة؟" else "Withdraw from the competition?") else (if (ar) "هل تريد إلغاء طلب الانضمام؟" else "Cancel your join request?")) },
        confirmButton = { TextButton(onClick = { confirmLeave = false; run { AppState.api.leaveCompetition(comp.id) } }) { Text(if (ar) "نعم" else "Yes", color = c.danger) } },
        dismissButton = { TextButton(onClick = { confirmLeave = false }) { Text(if (ar) "تراجع" else "Cancel") } },
    )

    if (asking) AlertDialog(
        onDismissRequest = { asking = false },
        title = { Text(if (ar) "بيانات يطلبها المنظِّم للانضمام" else "Details the organizer asks for") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                comp.requiredInfo.forEach { f ->
                    OutlinedTextField(
                        info[f] ?: "", { v -> info[f] = if (f == "AGE") v.filter(Char::isDigit).take(3) else v.take(if (f == "PHONE") 30 else 120) },
                        label = { Text(infoLabel(f, ar)) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                        keyboardOptions = KeyboardOptions(keyboardType = when (f) { "AGE" -> KeyboardType.Number; "PHONE" -> KeyboardType.Phone; else -> KeyboardType.Text }),
                    )
                }
                Text(if (ar) "تظهر هذه البيانات للمنظِّم فقط." else "Only the organizer sees these details.", color = c.muted, style = MaterialTheme.typography.bodySmall)
            }
        },
        confirmButton = {
            TextButton(enabled = !busy && comp.requiredInfo.all { !info[it].isNullOrBlank() }, onClick = {
                asking = false; run { AppState.api.joinCompetition(comp.id, comp.requiredInfo.associateWith { info[it].orEmpty().trim() }) }
            }) { Text(if (comp.joinPolicy == "OPEN") (if (ar) "انضم الآن" else "Join now") else (if (ar) "إرسال الطلب" else "Send request")) }
        },
        dismissButton = { TextButton(onClick = { asking = false }) { Text(if (ar) "إلغاء" else "Cancel") } },
    )

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(Brush.linearGradient(listOf(GoldA, GoldB))), contentAlignment = Alignment.Center) {
                Icon(PhF.Trophy, null, tint = Color.White, modifier = Modifier.size(24.dp))
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(comp.title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                val (fg, bg) = phaseColors(comp.phase)
                Pill(phaseText(comp.phase, ar), fg, bg)
            }
        }
        if (comp.description.isNotBlank()) Text(comp.description, style = MaterialTheme.typography.bodyMedium, maxLines = if (full) Int.MAX_VALUE else 3)
        // Facts
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).border(1.dp, c.border, RoundedCornerShape(14.dp)).background(c.surface2.copy(alpha = 0.5f)).padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(9.dp),
        ) {
            Fact(PhR.BookOpenText, if (ar) "المقرّر" else "Scope", scopeText(comp, ar))
            Fact(PhR.UserCircle, if (ar) "السن" else "Age", ageText(comp, ar))
            Fact(PhR.CalendarBlank, if (ar) "موعد المسابقة" else "Date", compDate(comp.startsAt, ar))
            Fact(PhR.Clock, if (ar) "آخر موعد للانضمام" else "Join by", compDate(comp.joinDeadline, ar))
            Fact(if (comp.mode == "ONLINE") PhR.Globe else PhR.MapPin, if (ar) "طريقة المشاركة" else "How", modeText(comp.mode, ar))
            if (comp.mode != "ONLINE" && !comp.location.isNullOrBlank()) Fact(
                PhR.MapPin, if (ar) "مكان المسابقة" else "Place", comp.location.orEmpty(),
                sub = listOfNotNull(comp.city, comp.country).filter { it.isNotBlank() }.joinToString(if (ar) "، " else ", ").ifBlank { null },
                link = (if (ar) "افتح على الخريطة" else "Open in maps") to mapLink(comp),
            )
            if (comp.mode != "IN_PERSON") {
                val link = comp.onlineLink
                if (link != null) Fact(PhR.Globe, if (ar) "رابط المشاركة أونلاين" else "Online link", "", link = link.removePrefix("https://").removePrefix("http://") to link)
                else Fact(
                    PhR.Globe, if (ar) "رابط المشاركة أونلاين" else "Online link",
                    if (comp.hasOnlineLink) (if (ar) "يظهر في صفحة المسابقة للمشاركين المقبولين" else "Shown on the competition page to accepted participants")
                    else (if (ar) "سيضيفه المنظِّم قبل الموعد" else "The organizer will add it before the date"),
                    muted = true,
                )
            }
            val left = comp.maxParticipants?.let { (it - comp.approvedCount).coerceAtLeast(0) }
            Fact(
                PhR.Users, if (ar) "المشاركون" else "Participants",
                (comp.maxParticipants?.let { "${comp.approvedCount} / $it" } ?: "${comp.approvedCount}") +
                    (if (left != null && comp.phase == "OPEN") (if (ar) " · متبقٍّ $left" else " · $left left") else "") +
                    (if (comp.joinPolicy == "APPROVAL") (if (ar) " · بموافقة المنظِّم" else " · organizer approves") else "") +
                    (if (comp.followersOnly) (if (ar) " · للمتابعين فقط" else " · followers only") else ""),
            )
            comp.prizes?.takeIf { it.isNotBlank() }?.let { Fact(PhR.Gift, if (ar) "الجوائز" else "Prizes", it) }
        }
        // Results
        if (comp.winners.isNotEmpty()) {
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).border(1.dp, GoldA.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
                    .background(Brush.linearGradient(listOf(GoldA.copy(alpha = 0.18f), Color.Transparent))).padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(PhF.Trophy, null, tint = GoldText, modifier = Modifier.size(18.dp)); Text(if (ar) "النتائج" else "Results", color = GoldText, fontWeight = FontWeight.Bold)
                }
                comp.winners.forEach { w ->
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth().clickable { nav.push(Screen.Profile(w.user.username)) }) {
                        val rankBg = when (w.rank) { 1 -> GoldA; 2 -> Color(0xFFCFD6DC); 3 -> Color(0xFFE2B48C); else -> c.surface2 }
                        Box(Modifier.size(28.dp).clip(CircleShape).background(rankBg), contentAlignment = Alignment.Center) { Text("${w.rank}", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Color(0xFF3A2E10)) }
                        Avatar(w.user.displayName, w.user.avatarUrl, size = 32.dp)
                        Column(Modifier.weight(1f)) {
                            Text(w.user.displayName, fontWeight = FontWeight.SemiBold)
                            w.note?.takeIf { it.isNotBlank() }?.let { Text(it, color = c.muted, style = MaterialTheme.typography.bodySmall) }
                        }
                    }
                }
            }
        }
        // Action row
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) {
                when {
                    isOrganizer -> Button(onClick = { nav.push(Screen.Competition(comp.id)) }) { Text(if (ar) "إدارة المسابقة" else "Manage") }
                    comp.myStatus == "APPROVED" -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(PhF.CheckCircle, null, tint = c.brand, modifier = Modifier.size(18.dp)); Text(if (ar) "أنت مشترك" else "You're in", color = c.brand, fontWeight = FontWeight.SemiBold)
                        if (comp.phase in listOf("OPEN", "FULL", "CLOSED")) TextButton(onClick = { confirmLeave = true }, enabled = !busy) { Text(if (ar) "انسحاب" else "Withdraw") }
                    }
                    comp.myStatus == "PENDING" -> Column {
                        Text(if (ar) "طلبك بانتظار موافقة المنظِّم" else "Waiting for the organizer", color = Color(0xFFA86A0E), fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall)
                        TextButton(onClick = { confirmLeave = true }, enabled = !busy, contentPadding = PaddingValues(0.dp)) { Text(if (ar) "إلغاء الطلب" else "Cancel request") }
                    }
                    comp.myStatus == "REJECTED" || comp.myStatus == "REMOVED" -> Text(if (ar) "لم يُقبل اشتراكك في هذه المسابقة" else "Your participation was not accepted", color = c.muted, style = MaterialTheme.typography.bodySmall)
                    comp.phase != "OPEN" -> {}
                    comp.followersOnly && me != null && !comp.followsCreator -> Text(if (ar) "للمتابعين فقط — تابع المنظِّم لتنضم" else "Followers only — follow the organizer to join", color = c.muted, style = MaterialTheme.typography.bodySmall)
                    else -> Button(enabled = !busy, onClick = {
                        when {
                            me == null -> nav.push(Screen.Login)
                            comp.requiredInfo.isNotEmpty() -> { if (info["FULL_NAME"] == null) me?.displayName?.let { info["FULL_NAME"] = it }; asking = true }
                            else -> run { AppState.api.joinCompetition(comp.id) }
                        }
                    }) {
                        Text(if (comp.joinPolicy == "OPEN") (if (ar) "انضم الآن" else "Join now") else (if (ar) "طلب انضمام" else "Ask to join"))
                    }
                }
            }
            if (!full) OutlinedButton(onClick = { nav.push(Screen.Competition(comp.id)) }) { Text(if (ar) "التفاصيل" else "Details") }
        }
        error?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
    }
}

@Composable
private fun Fact(
    icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, value: String,
    sub: String? = null, link: Pair<String, String>? = null, muted: Boolean = false,
) {
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Icon(icon, null, tint = GoldB, modifier = Modifier.size(18.dp).padding(top = 2.dp))
        Column {
            Text(label, color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
            if (value.isNotEmpty()) Text(value, fontWeight = if (muted) FontWeight.Normal else FontWeight.SemiBold, color = if (muted) Tilawa.colors.muted else Color.Unspecified, style = MaterialTheme.typography.bodyMedium)
            sub?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            link?.let { (text, url) ->
                Text(text, color = Tilawa.colors.brand, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable { com.tilawaspace.app.openUrl(url) }.padding(vertical = 2.dp))
            }
        }
    }
}

/** The organizer's map link, or a maps search for the venue. */
internal fun mapLink(c: Competition): String = c.mapUrl ?: ("https://www.google.com/maps/search/?api=1&query=" +
    listOfNotNull(c.location, c.city, c.country).filter { it.isNotBlank() }.joinToString(", ").encodeURLQueryComponent())

// ───────────────────────────── Competition page (details + organizer tools) ─────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CompetitionScreen(id: String) {
    val nav = nav()
    val ar = isAr()
    val me by AppState.me.collectAsState()
    val st = rememberLoad(id) { AppState.api.competition(id) }
    ScreenFrame(title = if (ar) "مسابقة قرآنية" else "Quran competition") { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { comp ->
            Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Card { Box(Modifier.padding(16.dp)) { CompetitionCard(comp, comp.creatorId, full = true) } }
                OutlinedButton(onClick = { nav.push(Screen.PostDetail(comp.postId)) }, modifier = Modifier.fillMaxWidth()) { Text(if (ar) "المنشور والتعليقات" else "Post & comments") }
                if (me?.id == comp.creatorId) ManageCompetition(comp) { st.reload() }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ManageCompetition(comp: Competition, onChange: () -> Unit) {
    val nav = nav()
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    val list = rememberLoad(comp.id to comp.approvedCount) { AppState.api.competitionParticipants(comp.id) }
    var tab by remember { mutableStateOf(if (comp.phase == "STARTED" || comp.phase == "FINISHED") 2 else 0) }
    var busy by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var confirmCancel by remember { mutableStateOf(false) }
    var confirmRemove by remember { mutableStateOf<CompetitionParticipant?>(null) }
    val open = comp.status == "OPEN"
    val pending = list.data.orEmpty().filter { it.status == "PENDING" }
    val approved = list.data.orEmpty().filter { it.status == "APPROVED" }
    fun decide(userId: String, action: String) {
        busy = userId; error = null
        scope.launch { runCatching { AppState.api.decideParticipant(comp.id, userId, action) }.onSuccess { list.reload(); onChange() }.onFailure { error = it.userMessage() }; busy = null }
    }

    if (confirmCancel) AlertDialog(
        onDismissRequest = { confirmCancel = false },
        title = { Text(if (ar) "إلغاء المسابقة" else "Cancel competition") },
        text = { Text(if (ar) "سيُبلَّغ كل المشاركين وأصحاب الطلبات بالإلغاء. لا يمكن التراجع." else "Everyone taking part or waiting will be told. This can't be undone.") },
        confirmButton = { TextButton(onClick = { confirmCancel = false; scope.launch { runCatching { AppState.api.cancelCompetition(comp.id) }.onSuccess { onChange() }.onFailure { error = it.userMessage() } } }) { Text(if (ar) "إلغاء المسابقة" else "Cancel competition", color = c.danger) } },
        dismissButton = { TextButton(onClick = { confirmCancel = false }) { Text(if (ar) "تراجع" else "Back") } },
    )
    confirmRemove?.let { p ->
        AlertDialog(
            onDismissRequest = { confirmRemove = null },
            text = { Text(if (ar) "إزالة ${p.user.displayName} من المسابقة؟" else "Remove ${p.user.displayName}?") },
            confirmButton = { TextButton(onClick = { confirmRemove = null; decide(p.user.id, "remove") }) { Text(if (ar) "إزالة" else "Remove", color = c.danger) } },
            dismissButton = { TextButton(onClick = { confirmRemove = null }) { Text(if (ar) "تراجع" else "Back") } },
        )
    }

    Card {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (ar) "إدارة المسابقة" else "Manage", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                if (open && comp.phase != "STARTED") TextButton(onClick = { nav.push(Screen.CompetitionForm(comp.id)) }) { Text(if (ar) "تعديل" else "Edit") }
                if (open) TextButton(onClick = { confirmCancel = true }) { Text(if (ar) "إلغاء" else "Cancel", color = c.danger) }
            }
            PrimaryTabRow(selectedTabIndex = tab, containerColor = c.surface) {
                Tab(tab == 0, { tab = 0 }, text = { Text((if (ar) "الطلبات" else "Requests") + if (pending.isNotEmpty()) " (${pending.size})" else "") })
                Tab(tab == 1, { tab = 1 }, text = { Text((if (ar) "المشاركون" else "Participants") + " (${approved.size})") })
                Tab(tab == 2, { tab = 2 }, text = { Text(if (ar) "النتائج" else "Results") })
            }
            error?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
            if (list.data == null && list.error == null) Loading(count = 2)
            when (tab) {
                0 -> if (pending.isEmpty()) Text(
                    if (comp.joinPolicy == "OPEN") (if (ar) "الانضمام مباشر بدون موافقة، لذلك لا توجد طلبات." else "Joining is instant, so there are no requests.") else (if (ar) "لا توجد طلبات جديدة." else "No new requests."),
                    color = c.muted,
                ) else pending.forEach { p ->
                    PersonRow(p) {
                        if (open) {
                            Button(onClick = { decide(p.user.id, "approve") }, enabled = busy != p.user.id, contentPadding = PaddingValues(horizontal = 12.dp)) { Text(if (ar) "قبول" else "Accept") }
                            TextButton(onClick = { decide(p.user.id, "reject") }, enabled = busy != p.user.id) { Text(if (ar) "اعتذار" else "Decline") }
                        }
                    }
                }
                1 -> if (approved.isEmpty()) Text(if (ar) "لا يوجد مشاركون بعد." else "No participants yet.", color = c.muted) else approved.forEach { p ->
                    PersonRow(p) { if (open && comp.phase != "STARTED") TextButton(onClick = { confirmRemove = p }, enabled = busy != p.user.id) { Text(if (ar) "إزالة" else "Remove") } }
                }
                else -> ResultsEditor(comp, approved, onChange)
            }
        }
    }
}

@Composable
private fun PersonRow(p: CompetitionParticipant, actions: @Composable () -> Unit) {
    val nav = nav()
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, Tilawa.colors.border, RoundedCornerShape(12.dp)).padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth().clickable { nav.push(Screen.Profile(p.user.username)) }) {
            Avatar(p.user.displayName, p.user.avatarUrl, size = 40.dp)
            Column(Modifier.weight(1f)) {
                Text(p.user.displayName, fontWeight = FontWeight.SemiBold)
                Text("\u2066@${p.user.username}\u2069", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                p.message?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                // The details the organizer asked for.
                p.info?.takeIf { it.isNotEmpty() }?.let { m ->
                    val ar = isAr()
                    Text(m.entries.joinToString("  ·  ") { (k, v) -> "${infoLabel(k, ar)}: ${(v as? JsonPrimitive)?.content ?: v.toString()}" }, style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.text)
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) { actions() }
    }
}

/** Pick any number of winners from the participants with their rank and an optional note. */
@Composable
private fun ResultsEditor(comp: Competition, approved: List<CompetitionParticipant>, onSaved: () -> Unit) {
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    data class Row3(val userId: String, val rank: String, val note: String)
    val rows = remember(comp.id, comp.winners) { mutableStateListOf<Row3>().apply { addAll(comp.winners.map { Row3(it.user.id, "${it.rank}", it.note ?: "") }) } }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val started = runCatching { Instant.parse(comp.startsAt) <= Clock.System.now() }.getOrDefault(false)
    when {
        comp.status == "CANCELLED" -> { Text(if (ar) "المسابقة ملغاة." else "The competition was cancelled.", color = c.muted); return }
        !started -> { Text(if (ar) "يمكنك إعلان النتائج بعد بدء موعد المسابقة." else "You can publish results once the competition has started.", color = c.muted); return }
        approved.isEmpty() -> { Text(if (ar) "لا يوجد مشاركون لاختيار الفائزين منهم." else "No participants to choose winners from.", color = c.muted); return }
    }
    Text(
        if (ar) "اختر الفائزين من المشاركين ورتّبهم (أي عدد). عند النشر يُبلَّغ الفائزون وباقي المشاركين، وتظهر النتائج للجميع." else "Pick winners from the participants and rank them (any number). Publishing tells everyone and shows the results.",
        color = c.muted, style = MaterialTheme.typography.bodySmall,
    )
    val used = rows.map { it.userId }.toSet()
    rows.forEachIndexed { i, r ->
        val person = approved.firstOrNull { it.user.id == r.userId }
        var picking by remember { mutableStateOf(false) }
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).border(1.dp, c.border, RoundedCornerShape(12.dp)).padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(r.rank, { v -> rows[i] = r.copy(rank = v.filter(Char::isDigit).take(4)) }, label = { Text(if (ar) "المركز" else "Rank") },
                    singleLine = true, modifier = Modifier.width(96.dp), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedButton(onClick = { picking = true }, modifier = Modifier.weight(1f)) { Text(person?.user?.displayName ?: (if (ar) "اختر مشاركًا" else "Choose"), maxLines = 1) }
                TextButton(onClick = { rows.removeAt(i) }) { Text("✕", color = c.danger) }
            }
            OutlinedTextField(r.note, { v -> rows[i] = r.copy(note = v.take(200)) }, label = { Text(if (ar) "ملاحظة (اختياري)" else "Note (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        }
        if (picking) AlertDialog(
            onDismissRequest = { picking = false },
            title = { Text(if (ar) "اختر الفائز" else "Choose the winner") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState())) {
                    approved.filter { it.user.id == r.userId || it.user.id !in used }.forEach { p ->
                        Text(p.user.displayName + "  \u2066@${p.user.username}\u2069", Modifier.fillMaxWidth().clickable { rows[i] = r.copy(userId = p.user.id); picking = false }.padding(vertical = 10.dp))
                    }
                }
            },
            confirmButton = { TextButton(onClick = { picking = false }) { Text(if (ar) "إغلاق" else "Close") } },
        )
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        if (used.size < approved.size) OutlinedButton(onClick = { approved.firstOrNull { it.user.id !in used }?.let { rows.add(Row3(it.user.id, "${rows.size + 1}", "")) } }) { Text("+ " + if (ar) "إضافة فائز" else "Add a winner") }
        Button(enabled = rows.isNotEmpty() && !saving, onClick = {
            saving = true; error = null
            scope.launch {
                runCatching { AppState.api.publishResults(comp.id, rows.map { Triple(it.userId, it.rank.toIntOrNull()?.coerceAtLeast(1) ?: 1, it.note.trim().ifBlank { null }) }) }
                    .onSuccess { onSaved() }.onFailure { error = it.userMessage() }
                saving = false
            }
        }) { Text(if (comp.status == "FINISHED") (if (ar) "تحديث النتائج" else "Update results") else (if (ar) "نشر النتائج" else "Publish results")) }
    }
    error?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
}

// ───────────────────────────── Create / edit ─────────────────────────────

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun CompetitionFormScreen(id: String?) {
    val nav = nav()
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    val tz = TimeZone.currentSystemDefault()
    val existing = rememberLoad(id) { id?.let { AppState.api.competition(it) } }
    var loaded by remember { mutableStateOf(id == null) }
    var title by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var scopeKind by remember { mutableStateOf("WHOLE") }
    val juz = remember { mutableStateListOf<Int>() }
    val surahs = remember { mutableStateListOf<Int>() }
    var mode by remember { mutableStateOf("ONLINE") }
    var location by remember { mutableStateOf("") }
    var country by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var mapUrl by remember { mutableStateOf("") }
    var onlineLink by remember { mutableStateOf("") }
    var startsAt by remember { mutableStateOf(Clock.System.now().plus(10.days).toLocalDateTime(tz).let { LocalDateTime(it.date, LocalTime(18, 0)) }) }
    var deadline by remember { mutableStateOf(Clock.System.now().plus(7.days).toLocalDateTime(tz).let { LocalDateTime(it.date, LocalTime(23, 0)) }) }
    var limit by remember { mutableStateOf("") }
    var policy by remember { mutableStateOf("APPROVAL") }
    var followersOnly by remember { mutableStateOf(false) }
    var prizes by remember { mutableStateOf("") }
    var reminder by remember { mutableStateOf<Int?>(3) }
    var anyAge by remember { mutableStateOf(true) }
    var ageMin by remember { mutableStateOf("") }
    var ageMax by remember { mutableStateOf("") }
    val requiredInfo = remember { mutableStateListOf<String>() }
    var surahQuery by remember { mutableStateOf("") }
    var saving by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var picking by remember { mutableStateOf<String?>(null) } // "start" / "deadline"

    LaunchedEffect(existing.data) {
        val e = existing.data ?: return@LaunchedEffect
        title = e.title; desc = e.description; scopeKind = e.scope; juz.clear(); juz.addAll(e.juz); surahs.clear(); surahs.addAll(e.surahs)
        mode = e.mode; location = e.location ?: ""; country = e.country ?: ""; city = e.city ?: ""; mapUrl = e.mapUrl ?: ""; onlineLink = e.onlineLink ?: ""; startsAt = Instant.parse(e.startsAt).toLocalDateTime(tz); deadline = Instant.parse(e.joinDeadline).toLocalDateTime(tz)
        limit = e.maxParticipants?.toString() ?: ""; policy = e.joinPolicy; followersOnly = e.followersOnly; prizes = e.prizes ?: ""; reminder = e.reminderDays
        anyAge = e.ageMin == null && e.ageMax == null; ageMin = e.ageMin?.toString() ?: ""; ageMax = e.ageMax?.toString() ?: ""; requiredInfo.clear(); requiredInfo.addAll(e.requiredInfo)
        loaded = true
    }

    picking?.let { which -> DateTimePickerDialog(if (which == "start") startsAt else deadline, onDismiss = { picking = null }) { v -> if (which == "start") startsAt = v else deadline = v; picking = null } }

    ScreenFrame(title = if (id == null) (if (ar) "مسابقة قرآنية جديدة" else "New Quran competition") else (if (ar) "تعديل المسابقة" else "Edit competition")) { padding ->
        if (!loaded) { Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) { Loading(count = 2) }; return@ScreenFrame }
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            OutlinedTextField(title, { title = it.take(120) }, label = { Text(if (ar) "عنوان المسابقة" else "Title") }, placeholder = { Text(if (ar) "مثال: مسابقة حفظ جزء عمّ" else "e.g. Juz' Amma memorization") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
            OutlinedTextField(desc, { desc = it.take(3000) }, label = { Text(if (ar) "الوصف والشروط (اختياري)" else "Description and rules (optional)") }, modifier = Modifier.fillMaxWidth().heightIn(min = 110.dp))

            Section(if (ar) "المقرّر" else "Scope") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("WHOLE" to (if (ar) "القرآن كاملًا" else "Whole Quran"), "JUZ" to (if (ar) "أجزاء محددة" else "Chosen juz'"), "SURAHS" to (if (ar) "سور محددة" else "Chosen surahs"), "ANY" to (if (ar) "غير محدد — أي مقدار" else "Open — any amount")).forEach { (k, l) ->
                        FilterChip(scopeKind == k, { scopeKind = k }, label = { Text(l) })
                    }
                }
                if (scopeKind == "JUZ") FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    (1..30).forEach { n -> FilterChip(n in juz, { if (n in juz) juz.remove(n) else { juz.add(n); juz.sort() } }, label = { Text("$n") }) }
                }
                if (scopeKind == "SURAHS") {
                    OutlinedTextField(surahQuery, { surahQuery = it }, label = { Text(if (ar) "ابحث عن سورة…" else "Search a surah…") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    if (surahs.isNotEmpty()) Text(if (ar) "تم اختيار ${surahs.size} سورة" else "${surahs.size} selected", color = c.muted, style = MaterialTheme.typography.bodySmall)
                    val q = surahQuery.trim()
                    Column(Modifier.fillMaxWidth().heightIn(max = 260.dp).clip(RoundedCornerShape(12.dp)).border(1.dp, c.border, RoundedCornerShape(12.dp)).verticalScroll(rememberScrollState()).padding(4.dp)) {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            SURAHS.filter { q.isEmpty() || it.nameAr.contains(q) || it.nameTranslit.contains(q, ignoreCase = true) || "${it.number}" == q }.forEach { s ->
                                FilterChip(s.number in surahs, { if (s.number in surahs) surahs.remove(s.number) else { surahs.add(s.number); surahs.sort() } }, label = { Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}") })
                            }
                        }
                    }
                }
            }

            Section(if (ar) "المواعيد" else "Dates") {
                OutlinedButton(onClick = { picking = "start" }, modifier = Modifier.fillMaxWidth()) { Text((if (ar) "موعد المسابقة: " else "Competition: ") + compDate(startsAt.toInstant(tz).toString(), ar)) }
                OutlinedButton(onClick = { picking = "deadline" }, modifier = Modifier.fillMaxWidth()) { Text((if (ar) "آخر موعد للانضمام: " else "Join by: ") + compDate(deadline.toInstant(tz).toString(), ar)) }
            }

            Section(if (ar) "طريقة المشاركة" else "How people take part") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("ONLINE" to (if (ar) "أونلاين من أي مكان" else "Online, anywhere"), "IN_PERSON" to (if (ar) "حضوري" else "In person"), "BOTH" to (if (ar) "الاثنان" else "Both")).forEach { (k, l) ->
                        FilterChip(mode == k, { mode = k }, label = { Text(l) })
                    }
                }
                if (mode != "ONLINE") {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(country, { country = it.take(80) }, label = { Text(if (ar) "الدولة/المنطقة" else "Country/Region") }, placeholder = { Text(if (ar) "مثال: مصر" else "e.g. Egypt") }, singleLine = true, modifier = Modifier.weight(1f))
                        OutlinedTextField(city, { city = it.take(80) }, label = { Text(if (ar) "المدينة" else "City") }, placeholder = { Text(if (ar) "مثال: القاهرة" else "e.g. Cairo") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                    OutlinedTextField(location, { location = it.take(200) }, label = { Text(if (ar) "المكان بالتفصيل" else "Venue and address") }, placeholder = { Text(if (ar) "اسم المسجد / المركز والعنوان" else "Mosque / center name and address") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(mapUrl, { mapUrl = it.take(500).trim() }, label = { Text(if (ar) "رابط الموقع على الخريطة (اختياري)" else "Map link (optional)") }, placeholder = { Text("https://maps.google.com/…") }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri))
                }
                if (mode != "IN_PERSON") {
                    OutlinedTextField(onlineLink, { onlineLink = it.take(500).trim() }, label = { Text(if (ar) "رابط المشاركة أونلاين — Zoom أو Meet (اختياري)" else "Online link — Zoom, Meet… (optional)") }, placeholder = { Text("https://…") }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri))
                    Text(if (ar) "تقدر تضيفه لاحقًا. يظهر لك وللمشاركين المقبولين فقط." else "You can add it later. Only you and accepted participants see it.", color = c.muted, style = MaterialTheme.typography.bodySmall)
                }
            }

            Section(if (ar) "الانضمام" else "Joining") {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.clickable { policy = "APPROVAL" }) { RadioButton(policy == "APPROVAL", { policy = "APPROVAL" }); Text(if (ar) "بطلب انضمام وموافقتي" else "By request, I approve each one") }
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.clickable { policy = "OPEN" }) { RadioButton(policy == "OPEN", { policy = "OPEN" }); Text(if (ar) "مباشر بدون موافقة" else "Instant, no approval needed") }
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.clickable { followersOnly = !followersOnly }) { Checkbox(followersOnly, { followersOnly = it }); Text(if (ar) "لمتابعيّ فقط" else "My followers only") }
                OutlinedTextField(limit, { limit = it.filter(Char::isDigit).take(5) }, label = { Text(if (ar) "الحد الأقصى للمشاركين (فارغ = مفتوح)" else "Maximum participants (empty = no limit)") },
                    singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
            }

            Section(if (ar) "السن" else "Age") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(anyAge, { anyAge = true }, label = { Text(if (ar) "أي سن" else "Any age") })
                    FilterChip(!anyAge, { anyAge = false }, label = { Text(if (ar) "سن محدد" else "Specific ages") })
                }
                if (!anyAge) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(ageMin, { ageMin = it.filter(Char::isDigit).take(3) }, label = { Text(if (ar) "من سن" else "From age") }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                    OutlinedTextField(ageMax, { ageMax = it.filter(Char::isDigit).take(3) }, label = { Text(if (ar) "إلى سن" else "To age") }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                }
            }

            Section(if (ar) "بيانات تطلبها ممن ينضم (اختياري)" else "Details to ask from people who join (optional)") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    INFO_FIELDS.forEach { k ->
                        val forced = k == "AGE" && !anyAge
                        FilterChip(forced || k in requiredInfo, { if (!forced) { if (k in requiredInfo) requiredInfo.remove(k) else requiredInfo.add(k) } }, enabled = !forced, label = { Text(infoLabel(k, ar)) })
                    }
                }
                Text(if (ar) "تظهر لك وحدك في قائمة الطلبات والمشاركين." else "Only you see them, in the requests and participants lists.", color = c.muted, style = MaterialTheme.typography.bodySmall)
            }

            OutlinedTextField(prizes, { prizes = it.take(1000) }, label = { Text(if (ar) "الجوائز (اختياري)" else "Prizes (optional)") }, modifier = Modifier.fillMaxWidth())

            Section(if (ar) "تذكير المشاركين قبل الموعد" else "Remind participants before") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    FilterChip(reminder == null, { reminder = null }, label = { Text(if (ar) "بدون" else "None") })
                    listOf(1, 2, 3, 5, 7, 14).forEach { d ->
                        FilterChip(reminder == d, { reminder = d }, label = { Text(if (ar) (if (d == 1) "بيوم" else if (d == 2) "بيومين" else "بـ $d أيام") else "$d d") })
                    }
                }
            }

            error?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = !saving && title.trim().length >= 3,
                modifier = Modifier.fillMaxWidth(),
                onClick = {
                    error = when {
                        scopeKind == "JUZ" && juz.isEmpty() -> if (ar) "اختر جزءًا واحدًا على الأقل." else "Choose at least one juz'."
                        scopeKind == "SURAHS" && surahs.isEmpty() -> if (ar) "اختر سورة واحدة على الأقل." else "Choose at least one surah."
                        mode != "ONLINE" && city.isBlank() -> if (ar) "أضف مدينة المسابقة." else "Add the city."
                        mode != "ONLINE" && location.isBlank() -> if (ar) "أضف مكان المسابقة بالتفصيل." else "Add the venue."
                        mode != "ONLINE" && mapUrl.isNotBlank() && !mapUrl.startsWith("http") -> if (ar) "رابط الخريطة يجب أن يبدأ بـ https://" else "The map link must start with https://"
                        mode != "IN_PERSON" && onlineLink.isNotBlank() && !onlineLink.startsWith("http") -> if (ar) "رابط المشاركة يجب أن يبدأ بـ https://" else "The online link must start with https://"
                        deadline > startsAt -> if (ar) "آخر موعد للانضمام يجب أن يكون قبل موعد المسابقة." else "The join deadline must be before the competition."
                        !anyAge && ageMin.toIntOrNull() != null && ageMax.toIntOrNull() != null && ageMin.toInt() > ageMax.toInt() -> if (ar) "السن الأدنى أكبر من الأعلى." else "The minimum age is above the maximum."
                        else -> null
                    }
                    if (error != null) return@Button
                    saving = true
                    val fields = JsonObject(mapOf(
                        "title" to JsonPrimitive(title.trim()), "description" to JsonPrimitive(desc.trim()), "scope" to JsonPrimitive(scopeKind),
                        "juz" to JsonArray(juz.map { JsonPrimitive(it) }), "surahs" to JsonArray(surahs.map { JsonPrimitive(it) }),
                        "mode" to JsonPrimitive(mode), "location" to if (mode == "ONLINE") JsonNull else JsonPrimitive(location.trim()),
                        "country" to if (mode == "ONLINE" || country.isBlank()) JsonNull else JsonPrimitive(country.trim()),
                        "city" to if (mode == "ONLINE") JsonNull else JsonPrimitive(city.trim()),
                        "mapUrl" to if (mode == "ONLINE" || mapUrl.isBlank()) JsonNull else JsonPrimitive(mapUrl),
                        "onlineLink" to if (mode == "IN_PERSON" || onlineLink.isBlank()) JsonNull else JsonPrimitive(onlineLink),
                        "startsAt" to JsonPrimitive(startsAt.toInstant(tz).toString()), "joinDeadline" to JsonPrimitive(deadline.toInstant(tz).toString()),
                        "maxParticipants" to (limit.toIntOrNull()?.takeIf { it > 0 }?.let { JsonPrimitive(it) } ?: JsonNull),
                        "joinPolicy" to JsonPrimitive(policy), "followersOnly" to JsonPrimitive(followersOnly),
                        "prizes" to (prizes.trim().ifBlank { null }?.let { JsonPrimitive(it) } ?: JsonNull),
                        "reminderDays" to (reminder?.let { JsonPrimitive(it) } ?: JsonNull),
                        "ageMin" to (if (anyAge) null else ageMin.toIntOrNull())?.let { JsonPrimitive(it) }.let { it ?: JsonNull },
                        "ageMax" to (if (anyAge) null else ageMax.toIntOrNull())?.let { JsonPrimitive(it) }.let { it ?: JsonNull },
                        "requiredInfo" to JsonArray(requiredInfo.map { JsonPrimitive(it) }),
                    ))
                    scope.launch {
                        runCatching { AppState.api.saveCompetition(id, fields) }
                            .onSuccess { saved -> if (id == null) nav.replace(Screen.Competition(saved.id)) else nav.pop() }
                            .onFailure { error = it.userMessage() }
                        saving = false
                    }
                },
            ) { Text(if (id == null) (if (ar) "نشر المسابقة" else "Publish competition") else (if (ar) "حفظ التعديلات" else "Save")) }
        }
    }
}

@Composable
private fun Section(title: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, fontWeight = FontWeight.SemiBold, color = Tilawa.colors.muted, style = MaterialTheme.typography.labelLarge)
        content()
    }
}

/** Date then time, in the phone's time zone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DateTimePickerDialog(initial: LocalDateTime, onDismiss: () -> Unit, onPick: (LocalDateTime) -> Unit) {
    val ar = isAr()
    var date by remember { mutableStateOf<LocalDate?>(null) }
    if (date == null) {
        val state = rememberDatePickerState(initialSelectedDateMillis = initial.date.atStartOfDayIn(TimeZone.UTC).toEpochMilliseconds())
        DatePickerDialog(
            onDismissRequest = onDismiss,
            confirmButton = { TextButton(onClick = { state.selectedDateMillis?.let { date = Instant.fromEpochMilliseconds(it).toLocalDateTime(TimeZone.UTC).date } }) { Text(if (ar) "التالي" else "Next") } },
            dismissButton = { TextButton(onClick = onDismiss) { Text(if (ar) "إلغاء" else "Cancel") } },
        ) { DatePicker(state) }
    } else {
        val state = rememberTimePickerState(initialHour = initial.hour, initialMinute = initial.minute)
        AlertDialog(
            onDismissRequest = onDismiss,
            confirmButton = { TextButton(onClick = { onPick(LocalDateTime(date!!, LocalTime(state.hour, state.minute))) }) { Text(if (ar) "تم" else "Done") } },
            dismissButton = { TextButton(onClick = { date = null }) { Text(if (ar) "رجوع" else "Back") } },
            text = { TimePicker(state) },
        )
    }
}
