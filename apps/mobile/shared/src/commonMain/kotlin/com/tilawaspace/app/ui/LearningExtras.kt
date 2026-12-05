package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.size
import androidx.compose.foundation.background
import androidx.compose.ui.draw.clip
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Certificate
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.checkCertificate
import com.tilawaspace.app.data.daily
import com.tilawaspace.app.data.issueCertificate
import com.tilawaspace.app.data.issuedCertificates
import com.tilawaspace.app.data.monthlyReport
import com.tilawaspace.app.data.myCertificates
import com.tilawaspace.app.data.revokeCertificate
import com.tilawaspace.app.data.students
import com.tilawaspace.app.data.QuranText
import com.tilawaspace.app.shareText
import com.tilawaspace.app.util.localDate
import kotlinx.datetime.Clock
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.coroutines.launch

object T6 {
    val certificates = Str("الشهادات", "Certificates")
    val noCertificates = Str("لا توجد شهادات بعد", "No certificates yet")
    val issue = Str("إصدار شهادة", "Issue a certificate")
    val revoke = Str("إلغاء الشهادة", "Revoke")
    val revoked = Str("ملغاة", "Revoked")
    val valid = Str("شهادة صحيحة وموثّقة", "A valid, verified certificate")
    val invalid = Str("هذه الشهادة ملغاة", "This certificate was revoked")
    val refNumber = Str("الرقم المرجعي", "Reference")
    val issuedBy = Str("صادرة من", "Issued by")
    val verifyCert = Str("التحقق من شهادة", "Verify a certificate")
    val report = Str("التقرير الشهري", "Monthly report")
    val newAyahs = Str("آيات جديدة", "New ayahs")
    val revisedAyahs = Str("آيات مراجعة", "Revised ayahs")
    val averages = Str("متوسط التقييمات", "Average scores")
    val recommendations = Str("التوصيات", "Recommendations")
    val studentOfMonth = Str("طالب الشهر", "Student of the month")
    val dailyAyah = Str("آية اليوم", "Verse of the day")
    val dailyZikr = Str("ذكر اليوم", "Remembrance of the day")
    val azkar = Str("الأذكار", "Remembrances")
    val times = Str("مرات", "times")
    val aiTitle = Str("التسميع الذكي (قريبًا)", "AI tasmee' (coming soon)")
    val aiText = Str("تسميع آلي يستمع لتلاوتك ويشير إلى مواضع الخطأ في الحفظ والتجويد. نعمل عليه الآن بإذن الله.", "An automatic tasmee' that listens to your recitation and points out memorization and tajweed mistakes. We're working on it, God willing.")
    val aiNow = Str("سمّع الآن على معلم", "Recite to a teacher now")
}

private val CERT_TYPES = linkedMapOf(
    "MEMORIZATION" to Str("حفظ", "Memorization"), "ACHIEVEMENT" to Str("إنجاز", "Achievement"),
    "RECITATION_EXCELLENCE" to Str("تميّز في التلاوة", "Recitation excellence"), "COMMITMENT" to Str("التزام", "Commitment"),
    "STUDENT_OF_MONTH" to Str("طالب الشهر", "Student of the month"), "LEVEL_COMPLETION" to Str("إتمام مستوى", "Level completion"),
)
private val RECS = mapOf(
    "IMPROVE_ATTENDANCE" to Str("تحسين الالتزام بالحضور", "Improve attendance"),
    "MORE_REVISION" to Str("زيادة المراجعة", "More revision"),
    "FOCUS_TAJWEED" to Str("التركيز على التجويد", "Focus on tajweed"),
    "SET_NEW_MEMORIZATION_TARGET" to Str("تحديد هدف حفظ جديد", "Set a new memorization target"),
)

@Composable
fun CertificateCard(c: Certificate, onRevoke: (() -> Unit)? = null) {
    Surface(shape = RoundedCornerShape(18.dp), color = Color(0xFFFAF3E1), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("🏅", fontSize = 34.sp)
            Text(c.title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center, color = Color(0xFF3D2C00))
            Text(c.recipientName, color = Color(0xFF0F5F4A), fontWeight = FontWeight.SemiBold)
            Text(c.description, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodySmall, color = Color(0xFF5A4A20))
            Text("${label(CERT_TYPES, c.type)} · ${localDate(c.issuedAt)}", style = MaterialTheme.typography.labelSmall, color = Color(0xFF8A5A00))
            c.issuer?.let { Text("${t(T6.issuedBy)} ${it.displayName}", style = MaterialTheme.typography.labelSmall, color = Color(0xFF8A5A00)) }
            Text("${t(T6.refNumber)}: ${c.refNumber}", style = MaterialTheme.typography.labelSmall, color = Color(0xFF8A5A00))
            if (c.revoked) Pill(t(T6.revoked), Tilawa.colors.danger, Color.White)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TextButton(onClick = { shareText("${c.title} — https://tilawaspace.com/certificates/${c.refNumber}") }) { Text(t(T.share)) }
                if (onRevoke != null && !c.revoked) TextButton(onClick = onRevoke) { Text(t(T6.revoke), color = Tilawa.colors.danger) }
            }
        }
    }
}

/** My certificates (student side). */
@Composable
fun MyCertificatesScreen() {
    val nav = nav()
    val st = rememberLoad(Unit) { AppState.api.myCertificates() }
    ScreenFrame(title = t(T6.certificates)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { list ->
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (list.isEmpty()) item { EmptyState(t(T6.noCertificates)) }
                items(list, key = { it.id }) { CertificateCard(it) }
                item { TextButton(onClick = { nav.push(Screen.CertificateCheck("")) }) { Text(t(T6.verifyCert)) } }
            }
        }
    }
}

/** Public check of a certificate by its reference number. */
@Composable
fun CertificateCheckScreen(ref: String) {
    var code by remember { mutableStateOf(ref) }
    var query by remember { mutableStateOf(ref) }
    val st = rememberLoad(query) { if (query.isBlank()) null else AppState.api.checkCertificate(query.trim()) }
    ScreenFrame(title = t(T6.verifyCert)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(code, { code = it.uppercase().take(30) }, label = { Text(t(T6.refNumber)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Button(onClick = { query = code }, enabled = code.isNotBlank(), modifier = Modifier.fillMaxWidth()) { Text(t(T.verify)) }
            val r = st.data
            when {
                query.isBlank() -> {}
                r != null -> {
                    Text(if (r.valid) "✅ " + t(T6.valid) else "⛔ " + t(T6.invalid), color = if (r.valid) Tilawa.colors.brand else Tilawa.colors.danger, fontWeight = FontWeight.Bold)
                    CertificateCard(r.certificate)
                }
                st.error != null -> Text(t(T3.noResults), color = Tilawa.colors.danger)
                else -> Loading(kind = SkeletonKind.Block, count = 1)
            }
        }
    }
}

/** Certificates a teacher issued, and issuing a new one. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WsCertificatesScreen() {
    val scope = rememberCoroutineScope()
    val st = rememberLoad(Unit) { AppState.api.issuedCertificates() }
    val students = rememberLoad("s") { AppState.api.students() }
    var issuing by remember { mutableStateOf(false) }
    ScreenFrame(title = t(T6.certificates)) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            Loaded(st) { list ->
                LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 90.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (list.isEmpty()) item { EmptyState(t(T6.noCertificates)) }
                    items(list, key = { it.id }) { c -> CertificateCard(c) { scope.launch { runCatching { AppState.api.revokeCertificate(c.id) }; st.reload() } } }
                }
            }
            FloatingActionButton(onClick = { issuing = true }, containerColor = Tilawa.colors.brand, modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp)) { Icon(PhR.Plus, t(T6.issue), tint = Color.White) }
        }
    }
    if (issuing) {
        var student by remember { mutableStateOf<String?>(null) }
        var type by remember { mutableStateOf("MEMORIZATION") }
        var title by remember { mutableStateOf("") }
        var desc by remember { mutableStateOf("") }
        var error by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { issuing = false },
            title = { Text(t(T6.issue)) },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        students.data.orEmpty().filter { it.status == "ACTIVE" }.forEach { s -> FilterChip(student == s.id, { student = s.id }, label = { Text(s.studentName) }) }
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { CERT_TYPES.forEach { (k, v) -> FilterChip(type == k, { type = k }, label = { Text(t(v)) }) } }
                    OutlinedTextField(title, { title = it.take(160) }, label = { Text(t(T3.title)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(desc, { desc = it.take(1000) }, label = { Text(t(T3.description)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 90.dp))
                    error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(enabled = student != null && title.isNotBlank() && desc.isNotBlank(), onClick = {
                    scope.launch { runCatching { AppState.api.issueCertificate(student!!, type, title.trim(), desc.trim()) }.onSuccess { issuing = false; st.reload() }.onFailure { error = it.message } }
                }) { Text(t(T6.issue)) }
            },
            dismissButton = { TextButton(onClick = { issuing = false }) { Text(t(T.cancel)) } },
        )
    }
}

private fun JsonObject.obj(k: String) = this[k] as? JsonObject
private fun JsonObject.num(k: String) = (this[k] as? JsonPrimitive)?.doubleOrNull
private fun JsonObject.str(k: String) = (this[k] as? JsonPrimitive)?.contentOrNull

private fun shiftMonth(month: String, by: Int): String {
    val (y, m) = month.split("-").map { it.toInt() }
    val idx = y * 12 + (m - 1) + by
    return "${idx / 12}-${(idx % 12 + 1).toString().padStart(2, '0')}"
}

/** Monthly report of a student: memorization, assessments, attendance, recommendations. */
@Composable
fun MonthlyReportScreen(scope: String, enrollmentId: String) {
    val now = remember { Clock.System.now().toLocalDateTime(TimeZone.currentSystemDefault()) }
    var month by remember { mutableStateOf("${now.year}-${now.monthNumber.toString().padStart(2, '0')}") }
    val st = rememberLoad(month) { AppState.api.monthlyReport(scope, enrollmentId, month) }
    ScreenFrame(title = t(T6.report)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            Row(Modifier.fillMaxWidth().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { month = shiftMonth(month, -1) }) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, null) }
                Text(month, Modifier.weight(1f), textAlign = TextAlign.Center, fontWeight = FontWeight.Bold)
                IconButton(onClick = { month = shiftMonth(month, 1) }) { Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null) }
            }
            Loaded(st) { r ->
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    r.obj("student")?.let { s -> Text(s.str("name") ?: "", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold); s.str("target")?.let { Text("${t(T3.target)}: $it") } }
                    if ((r["studentOfMonth"] as? JsonPrimitive)?.booleanOrNull == true) Pill("🏆 " + t(T6.studentOfMonth), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                    r.obj("memorization")?.let { m ->
                        Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            SectionTitle(t(T3.progress))
                            Text("${t(T6.newAyahs)}: ${m.num("newAyahs")?.toInt() ?: 0} · ${t(T6.revisedAyahs)}: ${m.num("revisedAyahs")?.toInt() ?: 0}")
                            (m["entries"] as? JsonArray)?.forEach { e -> (e as? JsonPrimitive)?.contentOrNull?.let { Text("• $it", style = MaterialTheme.typography.bodySmall) } ?: (e as? JsonObject)?.let { o ->
                                val kind = if (o.str("kind") == "REVISION") t(T3.revisionMem) else t(T3.newMem)
                                Text("• $kind · ${o.str("surahName") ?: ""} ${o.num("ayahFrom")?.toInt() ?: ""}–${o.num("ayahTo")?.toInt() ?: ""} · ${localDate(o.str("date"))}", style = MaterialTheme.typography.bodySmall)
                            } }
                        } }
                    }
                    r.obj("assessments")?.let { a ->
                        Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            SectionTitle(t(T6.averages))
                            a.obj("averages")?.forEach { (k, v) -> (v as? JsonPrimitive)?.doubleOrNull?.let { Text("${ASSESS_CRITERIA[k]?.let { s -> t(s) } ?: k}: ${((it * 10).toInt() / 10.0)} / 10") } }
                            (a["comments"] as? JsonArray)?.forEach { c -> (c as? JsonObject)?.str("comment")?.let { Text("“$it”", style = MaterialTheme.typography.bodySmall) } }
                        } }
                    }
                    r.obj("attendance")?.let { at ->
                        Card { Column(Modifier.padding(14.dp)) {
                            SectionTitle(t(T3.attendance))
                            Text("${t(T3.present)} ${at.num("PRESENT")?.toInt() ?: 0} · ${t(T3.late)} ${at.num("LATE")?.toInt() ?: 0} · ${t(T3.absent)} ${at.num("ABSENT")?.toInt() ?: 0} · ${t(T3.excused)} ${at.num("EXCUSED")?.toInt() ?: 0}")
                            at.num("rate")?.let { Text("${it.toInt()}%", color = Tilawa.colors.brand, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.headlineSmall) }
                        } }
                    }
                    (r["recommendations"] as? JsonArray)?.takeIf { it.isNotEmpty() }?.let { recs ->
                        Card { Column(Modifier.padding(14.dp)) {
                            SectionTitle(t(T6.recommendations))
                            recs.forEach { x -> (x as? JsonPrimitive)?.contentOrNull?.let { Text("• " + (RECS[it]?.let { s -> t(s) } ?: it.lowercase().replace('_', ' '))) } }
                        } }
                    }
                }
            }
        }
    }
}

/** Verse of the day + remembrance of the day (home), as on the website. */
@Composable
fun DailyCard() {
    val nav = nav()
    val ar = isAr()
    // Shared, saved copy: shows at once and stays put while the feed scrolls; refreshed in the background.
    val daily by com.tilawaspace.app.data.DailyStore.daily.collectAsState()
    val ayahText by com.tilawaspace.app.data.DailyStore.ayahText.collectAsState()
    LaunchedEffect(Unit) { com.tilawaspace.app.data.DailyStore.refresh() }
    val d = daily ?: return
    Card(Modifier.clickable { nav.push(Screen.Surah(d.ayah.surah.number, d.ayah.ayah)) }) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("✨ " + t(T6.dailyAyah), color = Tilawa.colors.gold, fontWeight = FontWeight.Bold)
            ayahText?.let { Text(it, fontFamily = quranFont(), fontSize = 22.sp, lineHeight = 40.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth()) }
            Text("${if (ar) "سورة ${d.ayah.surah.nameAr}" else d.ayah.surah.nameTranslit} · ${d.ayah.ayah}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            Column(Modifier.fillMaxWidth().clickable { nav.push(Screen.Azkar) }.padding(top = 4.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("📿 ${t(T6.dailyZikr)}", Modifier.weight(1f), color = Tilawa.colors.brand, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall)
                    // "×10" reads left to right in both languages, as on the website.
                    androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Ltr) {
                        Pill("×${d.zikr.count}", Tilawa.colors.brand, Tilawa.colors.brandSoft)
                    }
                }
                Text(if (ar) d.zikr.ar else d.zikr.en, style = MaterialTheme.typography.bodyMedium, lineHeight = 26.sp)
            }
        }
    }
}

/** Remembrances with a tap counter. */
@Composable
fun AzkarScreen() {
    val ar = isAr()
    val daily by com.tilawaspace.app.data.DailyStore.daily.collectAsState()
    var failed by remember { mutableStateOf(false) }
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    LaunchedEffect(Unit) { com.tilawaspace.app.data.DailyStore.refresh(); failed = com.tilawaspace.app.data.DailyStore.daily.value == null }
    ScreenFrame(title = t(T6.azkar)) { padding ->
        val d = daily
        if (d == null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                if (failed) ErrorState(t(T.loadError)) { failed = false; scope.launch { com.tilawaspace.app.data.DailyStore.refresh(force = true); failed = com.tilawaspace.app.data.DailyStore.daily.value == null } }
                else Loading()
            }
        } else run {
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(d.azkar) { z ->
                    var done by remember { mutableStateOf(0) }
                    Card(Modifier.clickable { if (done < z.count) done++ }) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(if (ar) z.ar else z.en, fontFamily = if (ar) quranFont() else null, fontSize = 19.sp, lineHeight = 34.sp)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text("${z.count} ${t(T6.times)}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                                Pill(if (done >= z.count) "✓" else "$done / ${z.count}", if (done >= z.count) Tilawa.colors.brand else Tilawa.colors.gold, if (done >= z.count) Tilawa.colors.brandSoft else Tilawa.colors.goldSoft)
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Coming soon: the automatic (AI) tasmee' — same page as the website (/ai-tasmee). */
@Composable
fun AiTasmeeScreen() {
    val nav = nav()
    val ar = isAr()
    val c = Tilawa.colors
    val gold = Color(0xFFF6E3A8)
    val features = if (ar) listOf(
        "يستمع إلى تلاوتك ويتابعك آيةً آية",
        "ينبّهك إلى الكلمات الساقطة أو الزائدة أو المبدّلة أثناء مراجعة حفظك",
        "يشير إلى أخطاء التجويد والنطق الشائعة لتعمل عليها",
        "يحفظ سجلًا لمراجعاتك وتقدّمك",
    ) else listOf(
        "Listen to your recitation and follow along ayah by ayah",
        "Catch skipped, added or swapped words while you revise your memorization",
        "Point out common tajweed and pronunciation slips to work on",
        "Keep a record of your revisions and progress",
    )
    ScreenFrame(title = if (ar) "التسميع بالذكاء الاصطناعي" else "AI tasmee'") { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Hero: deep green gradient, gold sparkle, "coming soon".
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp))
                    .background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0xFF1D9473), Color(0xFF0A4536))))
                    .padding(horizontal = 20.dp, vertical = 32.dp),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(Modifier.size(68.dp).clip(RoundedCornerShape(20.dp)).background(Color.White.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
                    Icon(PhF.Sparkle, null, tint = gold, modifier = Modifier.size(34.dp))
                }
                Text(
                    if (ar) "قريبًا" else "Coming soon", color = Color(0xFF7A5A12), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge,
                    modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0xFFFBF1D6)).padding(horizontal = 14.dp, vertical = 4.dp),
                )
                Text(
                    if (ar) "التسميع والمراجعة الآلية بالذكاء الاصطناعي" else "Automatic tasmee' and review with AI",
                    color = Color.White, fontWeight = FontWeight.Bold, fontSize = 24.sp, lineHeight = 34.sp, textAlign = TextAlign.Center,
                )
                Text(
                    if (ar) "سمّع لمساعدك الذكي واحصل على ملاحظات فورية وخاصة على حفظك وتجويدك، في أي وقت من اليوم."
                    else "Recite to your smart assistant and get instant, private feedback on your memorization and tajweed, any time of day.",
                    color = Color.White.copy(alpha = 0.92f), textAlign = TextAlign.Center, lineHeight = 28.sp, style = MaterialTheme.typography.bodyLarge,
                )
                Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(PhF.Microphone, null, tint = gold.copy(alpha = 0.9f), modifier = Modifier.size(22.dp))
                    Icon(PhR.Waveform, null, tint = gold.copy(alpha = 0.9f), modifier = Modifier.size(46.dp))
                    Icon(PhR.Waveform, null, tint = gold.copy(alpha = 0.9f), modifier = Modifier.size(46.dp))
                    Icon(PhF.CheckCircle, null, tint = gold.copy(alpha = 0.9f), modifier = Modifier.size(22.dp))
                }
            }
            // What it will do.
            Surface(shape = RoundedCornerShape(18.dp), color = c.surface, border = androidx.compose.foundation.BorderStroke(1.dp, c.border), modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(if (ar) "ماذا سيقدّم؟" else "What it will do", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    features.forEach { f ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Icon(PhF.CheckCircle, null, tint = c.brand, modifier = Modifier.size(20.dp).padding(top = 3.dp))
                            Text(f, style = MaterialTheme.typography.bodyLarge, lineHeight = 26.sp)
                        }
                    }
                    Text(
                        if (ar) "سيكون عونًا للمعلم المتقن لا بديلًا عنه. وإلى أن يتوفر، يمكن لمراجعين حقيقيين الاستماع إليك الآن."
                        else "It will support, not replace, a qualified teacher. Until it launches, real reviewers can listen to you now.",
                        color = c.muted, style = MaterialTheme.typography.bodySmall,
                    )
                    Button(onClick = { nav.push(Screen.Review) }, modifier = Modifier.fillMaxWidth()) {
                        Icon(PhR.Headphones, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp))
                        Text(if (ar) "اطلب تسميعًا من مراجع الآن" else "Get a review from a reviewer now")
                    }
                }
            }
        }
    }
}

