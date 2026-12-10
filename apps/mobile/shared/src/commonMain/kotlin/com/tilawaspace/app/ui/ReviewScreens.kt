package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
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
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FiberManualRecord
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.AudioRecorder
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.RecitationRequest
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.body
import com.tilawaspace.app.data.createReviewRequest
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.data.reviewAction
import com.tilawaspace.app.data.reviewRequest
import com.tilawaspace.app.data.reviewRequests
import com.tilawaspace.app.data.reviewerMe
import com.tilawaspace.app.data.reviewers
import com.tilawaspace.app.data.updateReviewerMe
import com.tilawaspace.app.rememberMicrophonePermission
import com.tilawaspace.app.util.timeAgo
import io.github.vinceglb.filekit.compose.rememberFilePickerLauncher
import io.github.vinceglb.filekit.core.PickerMode
import io.github.vinceglb.filekit.core.PickerType
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private fun surahLabel(n: Int, from: Int?, to: Int?, ar: Boolean): String {
    val s = SURAHS.getOrNull(n - 1) ?: return "$n"
    val name = if (ar) "سورة ${s.nameAr}" else s.nameTranslit
    return when {
        from == null -> name
        to == null || to == from -> "$name · $from"
        else -> "$name · $from–$to"
    }
}

/** Recitation review: available reviewers, my requests and (for reviewers) incoming requests. */
@Composable
fun ReviewScreen() {
    val nav = nav()
    val ar = isAr()
    val lang = LocalLang.current
    var tab by remember { mutableIntStateOf(0) }
    var closed by remember { mutableStateOf(false) }
    val meInfo = rememberLoad(Unit) { AppState.api.reviewerMe() }
    val eligible = meInfo.data?.eligible == true
    var service by remember { mutableStateOf<String?>(null) }
    ScreenFrame(
        title = t(T3.review),
        actions = { if (eligible) IconButton(onClick = { nav.push(Screen.ReviewerSettings) }) { Icon(PhR.Gear, t(T3.reviewerSettings)) } },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            val tabs = if (eligible) listOf(T3.reviewers, T3.myRequests, T3.incoming) else listOf(T3.reviewers, T3.myRequests)
            TabRow(selectedTabIndex = tab.coerceAtMost(tabs.lastIndex), containerColor = Tilawa.colors.surface) {
                tabs.forEachIndexed { i, s -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t(s), maxLines = 1) }) }
            }
            when (tab) {
                0 -> {
                    val st = rememberLoad(service) { AppState.api.reviewers(service) }
                    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        item {
                            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                FilterChip(service == null, { service = null }, label = { Text(t(T3.all), maxLines = 1, softWrap = false) })
                                SERVICES.forEach { (k, v) -> FilterChip(service == k, { service = k }, label = { Text(t(v), maxLines = 1, softWrap = false) }) }
                            }
                        }
                        val list = st.data
                        when {
                            list == null && st.error != null -> item { ErrorState(t(T.loadError), st.error) { st.reload() } }
                            list == null -> item { Loading(kind = SkeletonKind.Block, count = 3) }
                            list.isEmpty() -> item { EmptyState(t(T3.noResults)) }
                            else -> items(list, key = { it.user.id }) { r ->
                                Card {
                                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.clickable { nav.push(Screen.Profile(r.user.username)) }) {
                                            Avatar(r.user.displayName, r.user.avatarUrl, size = 48.dp)
                                            Column(Modifier.weight(1f)) {
                                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                                    Text(r.user.displayName, fontWeight = FontWeight.Bold); if (r.user.isVerified) VerifiedBadge()
                                                }
                                                Text("${r.completed} ${t(T3.completedCount)}" + (r.rating?.let { " · ★ $it (${r.ratingCount})" } ?: ""), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                                            }
                                            if (r.isFull) Pill(t(T3.full), Tilawa.colors.danger, Tilawa.colors.surface2)
                                        }
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { r.services.forEach { Pill(label(SERVICES, it)) } }
                                        r.note?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                                        Button(
                                            enabled = !r.isFull, modifier = Modifier.fillMaxWidth(),
                                            onClick = { nav.push(Screen.NewReviewRequest(r.user.id, r.user.displayName, r.services.joinToString(","))) },
                                        ) { Text(t(T3.requestReview)) }
                                    }
                                }
                            }
                        }
                    }
                }
                else -> {
                    val role = if (tab == 1) "member" else "reviewer"
                    val st = rememberLoad(role to closed) { AppState.api.reviewRequests(role, if (closed) "closed" else "open") }
                    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        item {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                FilterChip(!closed, { closed = false }, label = { Text(t(T3.open)) })
                                FilterChip(closed, { closed = true }, label = { Text(t(T3.openClosed)) })
                            }
                        }
                        val list = st.data
                        when {
                            list == null && st.error != null -> item { ErrorState(t(T.loadError), st.error) { st.reload() } }
                            list == null -> item { Loading(kind = SkeletonKind.Rows, count = 5) }
                            list.isEmpty() -> item { EmptyState(t(T3.noResults)) }
                            else -> items(list, key = { it.id }) { r ->
                                val other = if (role == "member") r.reviewer else r.member
                                Card(Modifier.clickable { nav.push(Screen.ReviewRequest(r.id)) }) {
                                    ListRow(null) {
                                        Avatar(other.displayName, other.avatarUrl, size = 44.dp)
                                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Text(other.displayName, fontWeight = FontWeight.SemiBold)
                                            Text("${label(SERVICES, r.service)} · ${surahLabel(r.surahNumber, r.ayahFrom, r.ayahTo, ar)}", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted)
                                            Text(timeAgo(r.updatedAt.ifBlank { r.createdAt }, lang), style = MaterialTheme.typography.labelSmall, color = Tilawa.colors.muted)
                                        }
                                        Pill(label(REQUEST_STATUS, r.status))
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NewReviewRequestScreen(reviewerId: String, name: String, services: String) {
    val nav = nav()
    val ar = isAr()
    val scope = rememberCoroutineScope()
    val offered = services.split(',').filter { it.isNotBlank() }.ifEmpty { SERVICES.keys.toList() }
    var service by remember { mutableStateOf(offered.first()) }
    var surah by remember { mutableStateOf<Int?>(null) }
    var from by remember { mutableStateOf("") }
    var to by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var menu by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    ScreenFrame(title = t(T3.requestReview)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Labeled(t(T3.service)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { offered.forEach { k -> FilterChip(service == k, { service = k }, label = { Text(label(SERVICES, k)) }) } }
            }
            Box {
                OutlinedButton(onClick = { menu = true }, modifier = Modifier.fillMaxWidth()) {
                    Text(surah?.let { surahLabel(it, null, null, ar) } ?: t(T.selectSurah))
                }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }, modifier = Modifier.heightIn(max = 420.dp)) {
                    SURAHS.forEach { s -> DropdownMenuItem(text = { Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}") }, onClick = { surah = s.number; menu = false }) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(from, { from = it.filter(Char::isDigit).take(3) }, label = { Text(t(T.fromAyah)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                OutlinedTextField(to, { to = it.filter(Char::isDigit).take(3) }, label = { Text(t(T.toAyah)) }, singleLine = true, modifier = Modifier.weight(1f), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
            }
            OutlinedTextField(message, { message = it.take(1000) }, label = { Text(t(T3.noteToReviewer)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 100.dp))
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = surah != null && !busy, modifier = Modifier.fillMaxWidth(),
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        val f = from.toIntOrNull()
                        runCatching { AppState.api.createReviewRequest(reviewerId, service, surah!!, f, to.toIntOrNull()?.takeIf { f != null }, message) }
                            .onSuccess { nav.replace(Screen.ReviewRequest(it.id)) }.onFailure { error = it.userMessage() }
                        busy = false
                    }
                },
            ) { Text(t(T3.send)) }
        }
    }
}

/** One review request: the next step for whichever side is looking at it. */
@Composable
fun ReviewRequestScreen(id: String) {
    val scope = rememberCoroutineScope()
    val ar = isAr()
    val me = AppState.me.value
    var r by remember { mutableStateOf<RecitationRequest?>(null) }
    var failed by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    LaunchedEffect(id, reload) { runCatching { AppState.api.reviewRequest(id) }.onSuccess { r = it }.onFailure { failed = true } }
    fun act(action: String, payload: kotlinx.serialization.json.JsonObject = body()) {
        busy = true; error = null
        scope.launch {
            runCatching { AppState.api.reviewAction(id, action, payload) }.onSuccess { r = it }.onFailure { error = it.userMessage() }
            busy = false
        }
    }
    ScreenFrame(title = t(T3.review)) { padding ->
        val req = r
        when {
            failed -> Box(Modifier.padding(padding)) { ErrorState(t(T.loadError)) { failed = false; reload++ } }
            req == null -> Loading(Modifier.padding(padding).padding(16.dp), kind = SkeletonKind.Block, count = 2)
            else -> Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                val iAmMember = req.member.id == me?.id
                val other = if (iAmMember) req.reviewer else req.member
                Card {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Avatar(other.displayName, other.avatarUrl, size = 44.dp)
                            Column(Modifier.weight(1f)) {
                                Text(other.displayName, fontWeight = FontWeight.Bold)
                                Text(label(SERVICES, req.service), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                            }
                            Pill(label(REQUEST_STATUS, req.status))
                        }
                        Text(surahLabel(req.surahNumber, req.ayahFrom, req.ayahTo, ar), fontFamily = quranFont(), style = MaterialTheme.typography.titleMedium)
                        req.message?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                        req.declineReason?.takeIf { it.isNotBlank() }?.let { Text(it, color = Tilawa.colors.danger) }
                        req.resubmitNote?.takeIf { it.isNotBlank() && req.status == "ACCEPTED" }?.let { Text(it, color = Tilawa.colors.gold) }
                    }
                }
                mediaUrl(req.recordingUrl)?.let { if (req.recordingKind == "VIDEO") VideoBox(it) else AudioRow(it) }
                req.memberNote?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted) }

                if (req.status == "COMPLETED") Card {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(t(T3.feedback), fontWeight = FontWeight.Bold)
                        req.overall?.let { Text("${t(Str("التقييم العام", "Overall"))}: $it / 10", color = Tilawa.colors.brand, fontWeight = FontWeight.SemiBold) }
                        listOfNotNull(
                            req.memorization?.let { "${label(ASSESS_CRITERIA, "memorization")}: $it/10" },
                            req.tajweed?.let { "${label(ASSESS_CRITERIA, "tajweed")}: $it/10" },
                            req.fluency?.let { "${label(EVAL_CRITERIA, "fluency")}: $it/10" },
                        ).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), style = MaterialTheme.typography.bodySmall) }
                        req.feedbackText?.let { Text(it) }
                        mediaUrl(req.feedbackAudioUrl)?.let { AudioRow(it) }
                        req.mistakes.forEach { m -> Text("• ${t(T.ayah)} ${m.ayah}: ${m.type}${m.note?.let { " — $it" } ?: ""}", style = MaterialTheme.typography.bodySmall) }
                        req.memberRating?.let { Stars(it) }
                    }
                }

                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                // Actions
                when {
                    !iAmMember && req.status == "PENDING" -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(onClick = { act("accept") }, enabled = !busy, modifier = Modifier.weight(1f)) { Text(t(T3.accept)) }
                        OutlinedButton(onClick = { act("decline") }, enabled = !busy, modifier = Modifier.weight(1f)) { Text(t(T3.decline)) }
                    }
                    iAmMember && req.status == "PENDING" -> OutlinedButton(onClick = { act("cancel") }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text(t(T3.cancelRequest)) }
                    iAmMember && req.status == "ACCEPTED" -> SubmitRecording(busy) { bytes, name, mime ->
                        busy = true; error = null
                        scope.launch {
                            runCatching {
                                val up = AppState.api.upload(bytes, name, mime)
                                AppState.api.reviewAction(id, "submit", body("recordingUrl" to up.url, "recordingKind" to "AUDIO"))
                            }.onSuccess { r = it }.onFailure { error = it.userMessage() }
                            busy = false
                        }
                    }
                    !iAmMember && req.status == "SUBMITTED" -> FeedbackForm(busy, canRedo = req.attempt < 3, onRedo = { note -> act("resubmit", body("note" to note)) }) { overall, text ->
                        act("feedback", body("overall" to overall, "feedbackText" to text))
                    }
                    iAmMember && req.status == "COMPLETED" && req.memberRating == null -> {
                        var rating by remember { mutableIntStateOf(0) }
                        Text(t(T3.rateReview), fontWeight = FontWeight.SemiBold)
                        Stars(rating, size = 36.dp) { rating = it }
                        Button(onClick = { act("rate", body("rating" to rating)) }, enabled = rating > 0 && !busy, modifier = Modifier.fillMaxWidth()) { Text(t(T3.send)) }
                    }
                    !iAmMember && req.status == "ACCEPTED" -> OutlinedButton(onClick = { act("decline") }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text(t(T3.decline)) }
                }
            }
        }
    }
}

@Composable
private fun SubmitRecording(busy: Boolean, onSend: (ByteArray, String, String) -> Unit) {
    val recorder = remember { AudioRecorder() }
    var recording by remember { mutableStateOf(false) }
    var seconds by remember { mutableIntStateOf(0) }
    var error by remember { mutableStateOf<String?>(null) }
    DisposableEffect(Unit) { onDispose { recorder.cancel() } }
    LaunchedEffect(recording) { seconds = 0; while (recording) { delay(1000); seconds++ } }
    val micDenied = t(T.micDenied)
    val ask = rememberMicrophonePermission { ok -> if (ok && recorder.start()) recording = true else error = micDenied }
    val scope = rememberCoroutineScope()
    val pick = rememberFilePickerLauncher(type = PickerType.File(listOf("mp3", "m4a", "wav", "ogg", "aac")), mode = PickerMode.Single) { f ->
        if (f != null) scope.launch {
            val bytes = runCatching { f.readBytes() }.getOrNull() ?: return@launch
            val ext = f.name.substringAfterLast('.', "mp3").lowercase()
            onSend(bytes, "recitation.$ext", mapOf("mp3" to "audio/mpeg", "m4a" to "audio/mp4", "wav" to "audio/wav", "ogg" to "audio/ogg", "aac" to "audio/aac")[ext] ?: "audio/mpeg")
        }
    }
    Card {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(t(T3.sendRecording), fontWeight = FontWeight.Bold)
            if (recording) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Icon(PhF.Record, null, tint = Tilawa.colors.danger)
                Text("${t(T.recording)} ${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}", Modifier.weight(1f))
                Button(onClick = { recording = false; recorder.stop()?.let { onSend(it, "recitation.m4a", "audio/mp4") } }) { Text(t(T.stop)) }
            } else Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(onClick = { ask() }, enabled = !busy, modifier = Modifier.weight(1f)) { Text(t(T.record)) }
                OutlinedButton(onClick = { pick.launch() }, enabled = !busy, modifier = Modifier.weight(1f)) { Text(t(T.attachAudio)) }
            }
            if (busy) Text(t(T.uploading), color = Tilawa.colors.muted)
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
        }
    }
}

@Composable
private fun FeedbackForm(busy: Boolean, canRedo: Boolean, onRedo: (String) -> Unit, onSend: (Int, String) -> Unit) {
    var overall by remember { mutableFloatStateOf(8f) }
    var text by remember { mutableStateOf("") }
    Card {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("${t(Str("التقييم العام", "Overall"))}: ${overall.toInt()} / 10", fontWeight = FontWeight.Bold)
            Slider(overall, { overall = it }, valueRange = 0f..10f, steps = 9)
            OutlinedTextField(text, { text = it.take(5000) }, placeholder = { Text(t(T3.writeFeedback)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 120.dp))
            Button(onClick = { onSend(overall.toInt(), text.trim()) }, enabled = text.isNotBlank() && !busy, modifier = Modifier.fillMaxWidth()) { Text(t(T3.sendFeedback)) }
            if (canRedo) TextButton(onClick = { onRedo(text.trim()) }, enabled = text.trim().length >= 3 && !busy) { Text(t(T3.askRedo)) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ReviewerSettingsScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val st = rememberLoad(Unit) { AppState.api.reviewerMe() }
    ScreenFrame(title = t(T3.reviewerSettings)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { info ->
            val p = info.profile
            var available by remember { mutableStateOf(p?.isAvailable ?: false) }
            val services = remember { mutableStateListOf<String>().apply { addAll(p?.services ?: emptyList()) } }
            var maxOpen by remember { mutableFloatStateOf((p?.maxOpen ?: 5).toFloat()) }
            var note by remember { mutableStateOf(p?.note ?: "") }
            var error by remember { mutableStateOf<String?>(null) }
            Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                if (!info.eligible) Text(t(T3.notEligible)) else {
                Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T3.availableToReview), Modifier.weight(1f)); AppSwitch(available, { available = it }) }
                Labeled(t(T3.service)) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        SERVICES.forEach { (k, v) -> FilterChip(k in services, { if (k in services) services.remove(k) else services.add(k) }, label = { Text(t(v)) }) }
                    }
                }
                Labeled("${t(T3.maxOpen)}: ${maxOpen.toInt()}") { Slider(maxOpen, { maxOpen = it }, valueRange = 1f..30f, steps = 28) }
                OutlinedTextField(note, { note = it.take(1000) }, label = { Text(t(T3.description)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 100.dp))
                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                Button(onClick = {
                    scope.launch {
                        runCatching { AppState.api.updateReviewerMe(available, services.toList(), maxOpen.toInt(), note) }
                            .onSuccess { nav.pop() }.onFailure { error = it.userMessage() }
                    }
                }, modifier = Modifier.fillMaxWidth()) { Text(t(T.save)) }
                }
            }
        }
    }
}
