package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import com.tilawaspace.app.data.removeStudent
import com.tilawaspace.app.data.inviteGuardian
import com.tilawaspace.app.data.setStudentGroup
import com.tilawaspace.app.data.setStudentOfMonth
import com.tilawaspace.app.data.studentsOfMonth
import com.tilawaspace.app.data.createGroup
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimeInput
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Assessment
import com.tilawaspace.app.data.Enrollment
import com.tilawaspace.app.data.Lesson
import com.tilawaspace.app.data.Progress
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.addAssessment
import com.tilawaspace.app.data.addProgress
import com.tilawaspace.app.data.addStudent
import com.tilawaspace.app.data.createLesson
import com.tilawaspace.app.data.dashboard
import com.tilawaspace.app.data.groups
import com.tilawaspace.app.data.lesson
import com.tilawaspace.app.data.lessons
import com.tilawaspace.app.data.myEnrollment
import com.tilawaspace.app.data.myEnrollments
import com.tilawaspace.app.data.remindLesson
import com.tilawaspace.app.data.respondEnrollment
import com.tilawaspace.app.data.saveAttendance
import com.tilawaspace.app.data.student
import com.tilawaspace.app.data.students
import com.tilawaspace.app.data.updateLessonStatus
import com.tilawaspace.app.openUrl
import com.tilawaspace.app.util.localDate
import com.tilawaspace.app.util.localDateTime
import kotlinx.coroutines.launch
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlin.time.Duration.Companion.days
import androidx.compose.runtime.LaunchedEffect

object T7 {
    val group = Str("المجموعة", "Group")
    val newGroup = Str("مجموعة جديدة", "New group")
    val choose = Str("اختر طالبًا", "Choose a student")
    val inviteParent = Str("دعوة ولي الأمر", "Invite a parent")
    val removeStudent = Str("إزالة الطالب", "Remove student")
    val teachersOfChild = Str("المعلمون والتقدّم", "Teachers and progress")
    val listen = Str("استمع", "Listen")
}

private val ATT = linkedMapOf("PRESENT" to T3.present, "ABSENT" to T3.absent, "LATE" to T3.late, "EXCUSED" to T3.excused)

private fun refLabel(n: Int, from: Int?, to: Int?, ar: Boolean): String {
    val s = SURAHS.getOrNull(n - 1)?.let { if (ar) it.nameAr else it.nameTranslit } ?: "$n"
    return if (from == null) s else if (to == null || to == from) "$s $from" else "$s $from–$to"
}

@Composable
private fun LessonRow(l: Lesson, onClick: (() -> Unit)?) {
    Card(if (onClick != null) Modifier.clickable { onClick() } else Modifier) {
        ListRow(null) {
            Column(Modifier.weight(1f)) {
                Text(l.title, fontWeight = FontWeight.SemiBold)
                Text(
                    localDateTime(l.startsAt) + " · ${l.durationMin}′" + (l.group?.name?.let { " · $it" } ?: l.enrollment?.studentName?.let { " · $it" } ?: ""),
                    color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall,
                )
            }
            if (l.status == "CANCELLED") Pill(t(T3.cancelLesson), Tilawa.colors.danger, Tilawa.colors.surface2)
            else if (l.status == "DONE") Pill("✓")
        }
    }
}

@Composable
private fun AssessmentRow(a: Assessment) {
    Column(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        Text(localDate(a.date) + (a.enrollment?.studentName?.let { " · $it" } ?: ""), fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall)
        Text(
            listOfNotNull(
                a.memorization?.let { "${label(ASSESS_CRITERIA, "memorization")} $it" }, a.recitation?.let { "${label(ASSESS_CRITERIA, "recitation")} $it" },
                a.tajweed?.let { "${label(ASSESS_CRITERIA, "tajweed")} $it" }, a.revision?.let { "${label(ASSESS_CRITERIA, "revision")} $it" },
                a.commitment?.let { "${label(ASSESS_CRITERIA, "commitment")} $it" },
            ).joinToString(" · ") + " /10",
            style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted,
        )
        a.comment?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
    }
}

@Composable
private fun ProgressRow(p: Progress, ar: Boolean) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Pill(if (p.kind == "REVISION") t(T3.revisionMem) else t(T3.newMem))
        Text(refLabel(p.surahNumber, p.ayahFrom, p.ayahTo, ar), Modifier.weight(1f), fontFamily = quranFont())
        Text(localDate(p.date), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
    }
}

/** Teacher workspace: dashboard, students and lessons. */
@Composable
fun WorkspaceScreen() {
    val nav = nav()
    var tab by remember { mutableIntStateOf(0) }
    ScreenFrame(title = t(T3.workspace)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            TabRow(selectedTabIndex = tab, containerColor = Tilawa.colors.surface) {
                listOf(T.home, T3.students, T3.lessons).forEachIndexed { i, s -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t(s)) }) }
            }
            when (tab) {
                0 -> {
                    val st = rememberLoad(Unit) { AppState.api.dashboard() }
                    Loaded(st) { d ->
                        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            item {
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    StatCard("${d.students.active}", t(T3.students), Modifier.weight(1f))
                                    StatCard("${d.students.pending}", t(T3.pending), Modifier.weight(1f))
                                    StatCard(d.attendanceThisMonth.rate?.let { "$it%" } ?: "—", t(T3.attendance), Modifier.weight(1f))
                                }
                            }
                            item { StudentOfMonthCard() }
                            item {
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    OutlinedButton(onClick = { nav.push(Screen.WsCertificates) }, modifier = Modifier.weight(1f)) { Text("🏅 " + t(T6.certificates)) }
                                }
                            }
                            item { SectionTitle(t(T3.upcoming)) }
                            if (d.upcomingLessons.isEmpty()) item { Text(t(T3.noLessons), color = Tilawa.colors.muted) }
                            items(d.upcomingLessons, key = { it.id }) { l -> LessonRow(l) { nav.push(Screen.WsLesson(l.id)) } }
                            if (d.recentAssessments.isNotEmpty()) {
                                item { SectionTitle(t(T3.assessments)) }
                                item { Card { Column(Modifier.padding(14.dp)) { d.recentAssessments.forEach { AssessmentRow(it) } } } }
                            }
                        }
                    }
                }
                1 -> StudentsTab()
                else -> LessonsTab()
            }
        }
    }
}

@Composable
private fun StatCard(value: String, label: String, modifier: Modifier) {
    Card(modifier) {
        Column(Modifier.fillMaxWidth().padding(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.headlineSmall, color = Tilawa.colors.brand)
            Text(label, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun StudentsTab() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val st = rememberLoad(Unit) { AppState.api.students() }
    val groups = rememberLoad("groups") { AppState.api.groups() }
    var groupFilter by remember { mutableStateOf<String?>(null) }
    var addingGroup by remember { mutableStateOf(false) }
    var adding by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxSize()) {
        Loaded(st) { all ->
            val list = all.filter { groupFilter == null || it.group?.id == groupFilter }
            LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 90.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(groupFilter == null, { groupFilter = null }, label = { Text(t(T3.all)) })
                        groups.data.orEmpty().forEach { g -> FilterChip(groupFilter == g.id, { groupFilter = if (groupFilter == g.id) null else g.id }, label = { Text(g.name) }) }
                        FilterChip(false, { addingGroup = true }, label = { Text("+ ${t(T7.group)}") })
                    }
                }
                if (list.isEmpty()) item { EmptyState(t(T3.noStudents)) }
                items(list, key = { it.id }) { e ->
                    Card(Modifier.clickable { nav.push(Screen.WsStudent(e.id)) }) {
                        ListRow(null) {
                            Avatar(e.studentName, e.student?.avatarUrl, size = 40.dp)
                            Column(Modifier.weight(1f)) {
                                Text(e.studentName, fontWeight = FontWeight.SemiBold)
                                Text(listOfNotNull(e.student?.username?.let { "@$it" }, e.group?.name).joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                            }
                            if (e.status == "INVITED") Pill(t(T3.pending), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                        }
                    }
                }
            }
        }
        FloatingActionButton(onClick = { adding = true }, containerColor = Tilawa.colors.brand, modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp)) {
            Icon(PhR.Plus, t(T3.addStudent), tint = Color.White)
        }
    }
    if (adding) {
        var name by remember { mutableStateOf("") }
        var username by remember { mutableStateOf("") }
        var target by remember { mutableStateOf("") }
        var error by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { adding = false },
            title = { Text(t(T3.addStudent)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(name, { name = it.take(120) }, label = { Text(t(T3.studentName)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(username, { username = it.take(40) }, label = { Text(t(T3.orUsername)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(target, { target = it.take(500) }, label = { Text(t(T3.target)) }, modifier = Modifier.fillMaxWidth())
                    error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(enabled = name.isNotBlank() || username.isNotBlank(), onClick = {
                    scope.launch {
                        runCatching { AppState.api.addStudent(name, username, target) }.onSuccess { adding = false; st.reload() }.onFailure { error = it.userMessage() }
                    }
                }) { Text(t(T.save)) }
            },
            dismissButton = { TextButton(onClick = { adding = false }) { Text(t(T.cancel)) } },
        )
    }
    if (addingGroup) {
        var name by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { addingGroup = false },
            title = { Text(t(T7.newGroup)) },
            text = { OutlinedTextField(name, { name = it.take(100) }, label = { Text(t(T4.name)) }, singleLine = true, modifier = Modifier.fillMaxWidth()) },
            confirmButton = { Button(enabled = name.isNotBlank(), onClick = { scope.launch { runCatching { AppState.api.createGroup(name.trim()) }; addingGroup = false; groups.reload() } }) { Text(t(T.save)) } },
            dismissButton = { TextButton(onClick = { addingGroup = false }) { Text(t(T.cancel)) } },
        )
    }
}

/** This month's student of the month (pick one of your active students). */
@Composable
private fun StudentOfMonthCard() {
    val scope = rememberCoroutineScope()
    val items = rememberLoad("som") { AppState.api.studentsOfMonth() }
    val students = rememberLoad("som-students") { AppState.api.students() }
    val now = remember { Clock.System.now().toLocalDateTime(TimeZone.currentSystemDefault()) }
    val month = "${now.year}-${now.monthNumber.toString().padStart(2, '0')}"
    val current = items.data?.firstOrNull { it.month == month }
    var picking by remember { mutableStateOf(false) }
    Card(Modifier.clickable { picking = true }) {
        ListRow(null) {
            Text("🏆", style = MaterialTheme.typography.headlineSmall)
            Column(Modifier.weight(1f)) {
                Text(t(T6.studentOfMonth), fontWeight = FontWeight.SemiBold)
                Text(current?.enrollment?.studentName ?: t(T7.choose), color = if (current != null) Tilawa.colors.brand else Tilawa.colors.muted)
            }
        }
    }
    if (picking) AlertDialog(
        onDismissRequest = { picking = false },
        title = { Text(t(T6.studentOfMonth)) },
        text = {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                students.data.orEmpty().filter { it.status == "ACTIVE" }.forEach { s ->
                    FilterChip(current?.enrollment?.id == s.id, { picking = false; scope.launch { runCatching { AppState.api.setStudentOfMonth(month, s.id, null) }; items.reload() } }, label = { Text(s.studentName) })
                }
            }
        },
        confirmButton = { TextButton(onClick = { picking = false }) { Text(t(T.cancel)) } },
    )
}

@Composable
private fun LessonsTab() {
    val nav = nav()
    val from = remember { Clock.System.now().minus(7.days).toString() }
    val st = rememberLoad(Unit) { AppState.api.lessons(from) }
    Box(Modifier.fillMaxSize()) {
        Loaded(st) { list ->
            LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 90.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (list.isEmpty()) item { EmptyState(t(T3.noLessons)) }
                items(list, key = { it.id }) { l -> LessonRow(l) { nav.push(Screen.WsLesson(l.id)) } }
            }
        }
        FloatingActionButton(onClick = { nav.push(Screen.NewLesson) }, containerColor = Tilawa.colors.brand, modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp)) {
            Icon(PhR.Plus, t(T3.addLesson), tint = Color.White)
        }
    }
}

/** One student: memorization log and assessments, with quick entry for both. */
@Composable
fun WsStudentScreen(id: String) {
    val nav = nav()
    val ar = isAr()
    val scope = rememberCoroutineScope()
    val st = rememberLoad(id) { AppState.api.student(id) }
    var dialog by remember { mutableStateOf<String?>(null) } // progress | assessment
    ScreenFrame(title = st.data?.studentName ?: t(T3.students)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { e ->
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item {
                    Card {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(e.studentName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                            e.student?.let { Text("\u2066@${it.username}\u2069", color = Tilawa.colors.muted) }
                            e.memorizationTarget?.takeIf { it.isNotBlank() }?.let { Text("${t(T3.target)}: $it") }
                            e.guardianUser?.let { Text("👪 ${it.displayName} (${e.guardianStatus})", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted) }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(onClick = { dialog = "progress" }, modifier = Modifier.weight(1f)) { Text(t(T3.addProgress)) }
                                OutlinedButton(onClick = { dialog = "assessment" }, modifier = Modifier.weight(1f)) { Text(t(T3.addAssessment)) }
                            }
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                TextButton(onClick = { nav.push(Screen.Report("workspace", e.id)) }) { Text("📊 " + t(T6.report)) }
                                TextButton(onClick = { dialog = "group" }) { Text("👥 " + (e.group?.name ?: t(T7.group))) }
                                if (e.guardianStatus != "LINKED") TextButton(onClick = { dialog = "guardian" }) { Text("👪 " + t(T7.inviteParent)) }
                                TextButton(onClick = { dialog = "remove" }) { Text(t(T7.removeStudent), color = Tilawa.colors.danger) }
                            }
                        }
                    }
                }
                item { SectionTitle(t(T3.progress)) }
                if (e.progress.isEmpty()) item { Text("—", color = Tilawa.colors.muted) }
                item { Card { Column(Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) { e.progress.forEach { ProgressRow(it, ar) } } } }
                item { SectionTitle(t(T3.assessments)) }
                item { Card { Column(Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) { if (e.assessments.isEmpty()) Text("—", color = Tilawa.colors.muted); e.assessments.forEach { AssessmentRow(it) } } } }
                if (e.attendance.isNotEmpty()) {
                    item { SectionTitle(t(T3.attendance)) }
                    item {
                        Card {
                            Column(Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) {
                                e.attendance.forEach { a ->
                                    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
                                        Text(a.lesson?.let { "${it.title} · ${localDate(it.startsAt)}" } ?: "", Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                                        Text(ATT[a.status]?.let { t(it) } ?: a.status, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    when (dialog) {
        "progress" -> ProgressDialog(onDismiss = { dialog = null }) { surah, from, to, kind, note ->
            scope.launch { runCatching { AppState.api.addProgress(id, surah, from, to, kind, note) }; dialog = null; st.reload() }
        }
        "assessment" -> AssessmentDialog(onDismiss = { dialog = null }) { scores, comment ->
            scope.launch { runCatching { AppState.api.addAssessment(id, scores, comment) }; dialog = null; st.reload() }
        }
        "group" -> {
            val groups = rememberLoad("g-$id") { AppState.api.groups() }
            AlertDialog(
                onDismissRequest = { dialog = null },
                title = { Text(t(T7.group)) },
                text = {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(st.data?.group == null, { scope.launch { runCatching { AppState.api.setStudentGroup(id, null) }; dialog = null; st.reload() } }, label = { Text("—") })
                        groups.data.orEmpty().forEach { g -> FilterChip(st.data?.group?.id == g.id, { scope.launch { runCatching { AppState.api.setStudentGroup(id, g.id) }; dialog = null; st.reload() } }, label = { Text(g.name) }) }
                    }
                },
                confirmButton = { TextButton(onClick = { dialog = null }) { Text(t(T.cancel)) } },
            )
        }
        "guardian" -> {
            var user by remember { mutableStateOf("") }
            var err by remember { mutableStateOf<String?>(null) }
            AlertDialog(
                onDismissRequest = { dialog = null },
                title = { Text(t(T7.inviteParent)) },
                text = {
                    Column {
                        OutlinedTextField(user, { user = it.take(40) }, label = { Text(t(T.username)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                        err?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                    }
                },
                confirmButton = { Button(enabled = user.isNotBlank(), onClick = { scope.launch { runCatching { AppState.api.inviteGuardian(id, user.trim()) }.onSuccess { dialog = null; st.reload() }.onFailure { err = it.userMessage() } } }) { Text(t(T3.send)) } },
                dismissButton = { TextButton(onClick = { dialog = null }) { Text(t(T.cancel)) } },
            )
        }
        "remove" -> AlertDialog(
            onDismissRequest = { dialog = null },
            title = { Text(t(T7.removeStudent)) },
            confirmButton = { TextButton(onClick = { scope.launch { runCatching { AppState.api.removeStudent(id) }.onSuccess { dialog = null; nav.pop() } } }) { Text(t(T3.delete), color = Tilawa.colors.danger) } },
            dismissButton = { TextButton(onClick = { dialog = null }) { Text(t(T.cancel)) } },
        )
    }
}

@Composable
private fun ProgressDialog(onDismiss: () -> Unit, onSave: (Int, Int?, Int?, String, String?) -> Unit) {
    val ar = isAr()
    var surah by remember { mutableStateOf<Int?>(null) }
    var from by remember { mutableStateOf("") }
    var to by remember { mutableStateOf("") }
    var kind by remember { mutableStateOf("NEW") }
    var note by remember { mutableStateOf("") }
    var menu by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(t(T3.addProgress)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(kind == "NEW", { kind = "NEW" }, label = { Text(t(T3.newMem)) })
                    FilterChip(kind == "REVISION", { kind = "REVISION" }, label = { Text(t(T3.revisionMem)) })
                }
                Box {
                    OutlinedButton(onClick = { menu = true }, modifier = Modifier.fillMaxWidth()) { Text(surah?.let { refLabel(it, null, null, ar) } ?: t(T.selectSurah)) }
                    DropdownMenu(menu, { menu = false }, modifier = Modifier.heightIn(max = 380.dp)) {
                        SURAHS.forEach { s -> DropdownMenuItem(text = { Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}") }, onClick = { surah = s.number; menu = false }) }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(from, { from = it.filter(Char::isDigit).take(3) }, label = { Text(t(T.fromAyah)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                    OutlinedTextField(to, { to = it.filter(Char::isDigit).take(3) }, label = { Text(t(T.toAyah)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                }
                OutlinedTextField(note, { note = it.take(1000) }, label = { Text(t(T3.comment)) }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            Button(enabled = surah != null, onClick = {
                val f = from.toIntOrNull()
                onSave(surah!!, f, to.toIntOrNull()?.takeIf { f != null }, kind, note.trim().ifBlank { null })
            }) { Text(t(T.save)) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}

@Composable
private fun AssessmentDialog(onDismiss: () -> Unit, onSave: (Map<String, Int>, String?) -> Unit) {
    val scores = remember { mutableStateMapOf<String, Float>().apply { ASSESS_CRITERIA.keys.forEach { put(it, 8f) } } }
    var comment by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(t(T3.addAssessment)) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                ASSESS_CRITERIA.forEach { (k, v) ->
                    Text("${t(v)}: ${scores[k]?.toInt()} / 10", style = MaterialTheme.typography.bodySmall)
                    Slider(scores[k] ?: 8f, { scores[k] = it }, valueRange = 0f..10f, steps = 9)
                }
                OutlinedTextField(comment, { comment = it.take(3000) }, label = { Text(t(T3.comment)) }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = { Button(onClick = { onSave(scores.mapValues { it.value.toInt() }, comment.trim().ifBlank { null }) }) { Text(t(T.save)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}

/** A lesson: take attendance, send a reminder, cancel. */
@Composable
fun WsLessonScreen(id: String) {
    val scope = rememberCoroutineScope()
    val st = rememberLoad(id) { AppState.api.lesson(id) }
    val marks = remember(id) { mutableStateMapOf<String, String>() }
    var note by remember { mutableStateOf<String?>(null) }
    val savedText = t(T3.saved)
    val reminderText = t(T3.reminderSent)
    ScreenFrame(title = st.data?.lesson?.title ?: t(T3.lessons)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { d ->
            LaunchedEffect(d) {
                if (marks.isEmpty()) d.students.forEach { s -> marks[s.id] = d.lesson.attendance.firstOrNull { it.enrollmentId == s.id }?.status ?: "PRESENT" }
            }
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                item {
                    Card {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(d.lesson.title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                            Text("${localDateTime(d.lesson.startsAt)} · ${d.lesson.durationMin}′", color = Tilawa.colors.muted)
                            d.lesson.location?.let { Text("📍 $it") }
                            d.lesson.onlineUrl?.let { url -> TextButton(onClick = { openUrl(url) }) { Text("🔗 ${t(T3.onlineLink)}") } }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedButton(onClick = { scope.launch { runCatching { AppState.api.remindLesson(id) }.onSuccess { note = reminderText } } }) { Text(t(T3.remind)) }
                                if (d.lesson.status == "SCHEDULED") TextButton(onClick = { scope.launch { runCatching { AppState.api.updateLessonStatus(id, "CANCELLED") }; st.reload() } }) {
                                    Text(t(T3.cancelLesson), color = Tilawa.colors.danger)
                                }
                            }
                            note?.let { Text(it, color = Tilawa.colors.brand, style = MaterialTheme.typography.bodySmall) }
                        }
                    }
                }
                item { SectionTitle(t(T3.attendance)) }
                if (d.students.isEmpty()) item { Text(t(T3.noStudents), color = Tilawa.colors.muted) }
                items(d.students, key = { it.id }) { s ->
                    Card {
                        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(s.studentName, fontWeight = FontWeight.SemiBold)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                ATT.forEach { (k, v) -> FilterChip(marks[s.id] == k, { marks[s.id] = k }, label = { Text(t(v)) }) }
                            }
                        }
                    }
                }
                if (d.students.isNotEmpty()) item {
                    Button(onClick = { scope.launch { runCatching { AppState.api.saveAttendance(id, marks.toMap()) }.onSuccess { note = savedText } } }, modifier = Modifier.fillMaxWidth()) {
                        Text(t(T3.saveAttendance))
                    }
                }
            }
        }
    }
}

/** New lesson (one-off or weekly) for a student or a group. */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun NewLessonScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val students = rememberLoad(Unit) { AppState.api.students() }
    val groups = rememberLoad("g") { AppState.api.groups() }
    var title by remember { mutableStateOf("") }
    val tz = TimeZone.currentSystemDefault()
    val tomorrow = remember { Clock.System.now().plus(1.days).toLocalDateTime(tz) }
    val dateState = rememberDatePickerState(initialSelectedDateMillis = LocalDateTime(tomorrow.year, tomorrow.monthNumber, tomorrow.dayOfMonth, 12, 0).toInstant(TimeZone.UTC).toEpochMilliseconds())
    val timeState = rememberTimePickerState(initialHour = 17, initialMinute = 0, is24Hour = true)
    var pickDate by remember { mutableStateOf(false) }
    var pickTime by remember { mutableStateOf(false) }
    var duration by remember { mutableFloatStateOf(60f) }
    var weeks by remember { mutableFloatStateOf(1f) }
    var target by remember { mutableStateOf<Pair<String, String>?>(null) } // ("group"|"student", id)
    var location by remember { mutableStateOf("") }
    var link by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val dateText = dateState.selectedDateMillis?.let { Instant.fromEpochMilliseconds(it).toLocalDateTime(TimeZone.UTC).date.toString() } ?: "—"
    val timeText = "${timeState.hour.toString().padStart(2, '0')}:${timeState.minute.toString().padStart(2, '0')}"

    ScreenFrame(title = t(T3.addLesson)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(title, { title = it.take(160) }, label = { Text(t(T3.lessonTitle)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(onClick = { pickDate = true }, modifier = Modifier.weight(1f)) { Text("📅 $dateText") }
                OutlinedButton(onClick = { pickTime = true }, modifier = Modifier.weight(1f)) { Text("🕐 $timeText") }
            }
            Labeled("${t(T3.duration)}: ${duration.toInt()}") { Slider(duration, { duration = it }, valueRange = 15f..180f, steps = 10) }
            Labeled("${t(T3.repeatWeeks)}: ${weeks.toInt()}") { Slider(weeks, { weeks = it }, valueRange = 1f..12f, steps = 10) }
            Labeled(t(T3.forGroup)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    groups.data.orEmpty().forEach { g -> FilterChip(target == ("group" to g.id), { target = "group" to g.id }, label = { Text(g.name) }) }
                }
            }
            Labeled(t(T3.forStudent)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    students.data.orEmpty().filter { it.status == "ACTIVE" }.forEach { s -> FilterChip(target == ("student" to s.id), { target = "student" to s.id }, label = { Text(s.studentName) }) }
                }
            }
            OutlinedTextField(location, { location = it.take(300) }, label = { Text(t(T3.location)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(link, { link = it.take(500) }, label = { Text(t(T3.onlineLink)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = title.isNotBlank() && dateState.selectedDateMillis != null && !busy, modifier = Modifier.fillMaxWidth(),
                onClick = {
                    val day = Instant.fromEpochMilliseconds(dateState.selectedDateMillis!!).toLocalDateTime(TimeZone.UTC).date
                    val startsAt = LocalDateTime(day.year, day.monthNumber, day.dayOfMonth, timeState.hour, timeState.minute).toInstant(tz).toString()
                    busy = true; error = null
                    scope.launch {
                        runCatching {
                            AppState.api.createLesson(
                                title.trim(), startsAt, duration.toInt(), weeks.toInt(),
                                target?.takeIf { it.first == "group" }?.second, target?.takeIf { it.first == "student" }?.second, location, link,
                            )
                        }.onSuccess { nav.pop() }.onFailure { error = it.userMessage() }
                        busy = false
                    }
                },
            ) { Text(t(T.save)) }
        }
    }
    if (pickDate) DatePickerDialog(
        onDismissRequest = { pickDate = false },
        confirmButton = { TextButton(onClick = { pickDate = false }) { Text("OK") } },
    ) { DatePicker(dateState) }
    if (pickTime) AlertDialog(
        onDismissRequest = { pickTime = false },
        confirmButton = { TextButton(onClick = { pickTime = false }) { Text("OK") } },
        text = { TimeInput(timeState) },
    )
}

// ── Student side ──

/** My teachers: invitations to accept and the classes I'm in. */
@Composable
fun LearningScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val st = rememberLoad(Unit) { AppState.api.myEnrollments() }
    ScreenFrame(title = t(T3.myLearning)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { list ->
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                item { OutlinedButton(onClick = { nav.push(Screen.MyCertificates) }, modifier = Modifier.fillMaxWidth()) { Text("🏅 " + t(T6.certificates)) } }
                if (list.isEmpty()) item { EmptyState(t(T3.myLearningHint)) { Button(onClick = { nav.push(Screen.Teachers) }) { Text(t(T3.teachers)) } } }
                items(list, key = { it.id }) { e ->
                    val teacher = e.teacher
                    Card(if (e.status == "ACTIVE") Modifier.clickable { nav.push(Screen.LearningDetail(e.id)) } else Modifier) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                Avatar(teacher?.displayName ?: "", teacher?.avatarUrl, size = 44.dp)
                                Column(Modifier.weight(1f)) {
                                    Text(teacher?.displayName ?: "", fontWeight = FontWeight.SemiBold)
                                    Text(if (e.status == "INVITED") t(T3.invitedYou) else (e.group?.name ?: "\u2066@${teacher?.username}\u2069"), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                            if (e.status == "INVITED") Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(onClick = { scope.launch { runCatching { AppState.api.respondEnrollment(e.id, true) }; st.reload() } }, modifier = Modifier.weight(1f)) { Text(t(T3.accept)) }
                                OutlinedButton(onClick = { scope.launch { runCatching { AppState.api.respondEnrollment(e.id, false) }; st.reload() } }, modifier = Modifier.weight(1f)) { Text(t(T3.decline)) }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun LearningDetailScreen(id: String) {
    val nav = nav()
    val ar = isAr()
    val st = rememberLoad(id) { AppState.api.myEnrollment(id) }
    ScreenFrame(title = st.data?.enrollment?.teacher?.displayName ?: t(T3.myLearning)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { d ->
            val e: Enrollment = d.enrollment
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item { OutlinedButton(onClick = { nav.push(Screen.Report("learning", id)) }, modifier = Modifier.fillMaxWidth()) { Text("📊 " + t(T6.report)) } }
                e.memorizationTarget?.takeIf { it.isNotBlank() }?.let { item { Card { Text("${t(T3.target)}: $it", Modifier.padding(16.dp)) } } }
                item { SectionTitle(t(T3.upcoming)) }
                if (d.upcomingLessons.isEmpty()) item { Text(t(T3.noLessons), color = Tilawa.colors.muted) }
                items(d.upcomingLessons, key = { it.id }) { l -> LessonRow(l, null) }
                item { SectionTitle(t(T3.progress)) }
                item { Card { Column(Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) { if (e.progress.isEmpty()) Text("—", color = Tilawa.colors.muted); e.progress.forEach { ProgressRow(it, ar) } } } }
                item { SectionTitle(t(T3.assessments)) }
                item { Card { Column(Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) { if (e.assessments.isEmpty()) Text("—", color = Tilawa.colors.muted); e.assessments.forEach { AssessmentRow(it) } } } }
            }
        }
    }
}
