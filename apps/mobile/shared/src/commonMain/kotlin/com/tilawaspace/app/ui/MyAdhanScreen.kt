package com.tilawaspace.app.ui

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.AudioPlayer
import com.tilawaspace.app.AudioRecorder
import com.tilawaspace.app.LocalFiles
import com.tilawaspace.app.data.Adhan
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.VoiceAdhan
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.rememberMicrophonePermission
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private fun clock(sec: Int) = "${sec / 60}:${(sec % 60).toString().padStart(2, '0')}"
private const val MAX_SECONDS = 6 * 60
private const val DRAFT = "adhan/draft.m4a"
private val Hero = Brush.linearGradient(listOf(Color(0xFF13755A), Color(0xFF0B4A39)))
private val Gold = Color(0xFFF3D991)

/**
 * "My adhan": record the adhan in your own voice. The recordings are private (only you see them here);
 * use one as your adhan at prayer time, share it as an audio post, or delete it.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MyAdhanScreen() {
    val ar = isAr()
    val c = Tilawa.colors
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()

    var list by remember { mutableStateOf<List<VoiceAdhan>?>(null) }
    var loadFailed by remember { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    var message by remember { mutableStateOf<String?>(null) }

    val player = remember { AudioPlayer() }
    val playing by player.playingUrl.collectAsState()
    val recorder = remember { AudioRecorder() }
    var recording by remember { mutableStateOf(false) }
    var seconds by remember { mutableIntStateOf(0) }
    var draft by remember { mutableStateOf<ByteArray?>(null) }
    var draftSeconds by remember { mutableIntStateOf(0) }
    var title by remember { mutableStateOf("") }
    var isFajr by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var sharing by remember { mutableStateOf<VoiceAdhan?>(null) }
    var deleting by remember { mutableStateOf<VoiceAdhan?>(null) }
    var busyId by remember { mutableStateOf<String?>(null) }
    var mineId by remember { mutableStateOf(Adhan.mineId()) }
    var mineFajrId by remember { mutableStateOf(Adhan.mineFajrId()) }
    val usingMine = Adhan.voice == Adhan.MINE

    DisposableEffect(Unit) { onDispose { recorder.cancel(); player.release() } }
    LaunchedEffect(me?.id, reload) {
        if (me == null) return@LaunchedEffect
        loadFailed = false
        runCatching { AppState.api.myAdhans() }.onSuccess { list = it }.onFailure { if (list == null) loadFailed = true }
    }
    fun stopRec() {
        val bytes = recorder.stop()
        recording = false
        if (bytes != null && bytes.size > 1000) {
            draft = bytes; draftSeconds = seconds
            LocalFiles.write(DRAFT, bytes)
        } else message = if (ar) "التسجيل قصير جدًا، حاول مرة أخرى" else "The recording is too short, try again"
    }
    LaunchedEffect(recording) {
        seconds = 0
        while (recording) { delay(1000); seconds++; if (seconds >= MAX_SECONDS) stopRec() }
    }
    val micDenied = t(T.micDenied)
    val askMic = rememberMicrophonePermission { granted ->
        if (!granted) message = micDenied
        else {
            player.pause()
            if (recorder.start()) { message = null; draft = null; recording = true } else message = micDenied
        }
    }

    fun play(url: String) { if (playing == url) player.pause() else player.play(url) }
    fun localOrRemote(a: VoiceAdhan) = Adhan.mineFile(a.id).let { f -> if (LocalFiles.exists(f)) LocalFiles.url(f) else mediaUrl(a.url) ?: "" }

    ScreenFrame(title = if (ar) "أذاني بصوتي" else "My adhan") { padding ->
        if (me == null) {
            Column(Modifier.fillMaxSize().padding(padding).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterVertically)) {
                Text("🕌", fontSize = 52.sp)
                Text(if (ar) "سجّل الأذان بصوتك" else "Record the adhan in your voice", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
                Text(if (ar) "سجّل الدخول لحفظ تسجيلاتك في حسابك" else "Sign in to keep your recordings in your account", color = c.muted, textAlign = TextAlign.Center)
                Button(onClick = { nav.push(Screen.Login) }) { Text(t(T.login)) }
            }
            return@ScreenFrame
        }
        LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // ---------------- Recorder
            item {
                Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(Hero).padding(20.dp)) {
                    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(if (ar) "سجّل الأذان بصوتك" else "Record the adhan in your voice", color = Color.White, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                        Text(
                            if (ar) "في مكان هادئ، والهاتف على بُعد شبر من فمك. تسجيلاتك خاصة بك 🔒 ولا تظهر لأحد إلا إذا نشرتها."
                            else "Somewhere quiet, the phone a hand-span from your mouth. Your recordings are private 🔒 until you share one.",
                            color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center,
                        )
                        Spacer(Modifier.height(4.dp))
                        val pulse = rememberInfiniteTransition(label = "pulse")
                        val s by pulse.animateFloat(1f, 1.14f, infiniteRepeatable(tween(700), RepeatMode.Reverse), label = "s")
                        Box(
                            Modifier.size(92.dp).scale(if (recording) s else 1f).clip(CircleShape)
                                .background(if (recording) Color(0xFFE5484D) else Color.White)
                                .border(4.dp, Gold.copy(alpha = 0.7f), CircleShape)
                                .clickable(enabled = !saving) { if (recording) stopRec() else askMic() },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(if (recording) PhF.Stop else PhF.Microphone, if (recording) t(T.stop) else (if (ar) "تسجيل" else "Record"),
                                Modifier.size(40.dp), tint = if (recording) Color.White else c.brand)
                        }
                        Text(
                            when {
                                recording -> (if (ar) "جارٍ التسجيل  " else "Recording  ") + clock(seconds) + " / " + clock(MAX_SECONDS)
                                draft != null -> if (ar) "راجع تسجيلك ثم احفظه" else "Review your recording, then save it"
                                else -> if (ar) "اضغط للبدء" else "Tap to start"
                            },
                            color = if (recording) Gold else Color.White, fontWeight = FontWeight.SemiBold,
                        )
                        if (recording) TextButton(onClick = { recorder.cancel(); recording = false }) { Text(t(T.cancel), color = Color.White.copy(alpha = 0.85f)) }
                    }
                }
            }
            message?.let { m -> item { Text(m, color = c.danger, style = MaterialTheme.typography.bodySmall) } }

            // ---------------- Review the new recording
            draft?.let { bytes ->
                item {
                    Surface(shape = RoundedCornerShape(20.dp), color = c.surface, modifier = Modifier.fillMaxWidth().border(1.dp, c.border, RoundedCornerShape(20.dp))) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            val url = LocalFiles.url(DRAFT)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                PlayCircle(playing == url) { play(url) }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(if (ar) "التسجيل الجديد" else "New recording", fontWeight = FontWeight.SemiBold)
                                    Text(clock(draftSeconds), color = c.muted, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                            OutlinedTextField(
                                title, { title = it.take(60) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                                label = { Text(if (ar) "الاسم (اختياري)" else "Name (optional)") },
                                placeholder = { Text(if (ar) "مثال: أذان الظهر" else "e.g. Dhuhr adhan") },
                            )
                            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { isFajr = !isFajr }, verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(isFajr, { isFajr = it })
                                Text(if (ar) "هذا أذان الفجر (فيه «الصلاة خير من النوم»)" else "This is a Fajr adhan (with \"As-salatu khayrun min an-nawm\")", style = MaterialTheme.typography.bodyMedium)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(
                                    enabled = !saving,
                                    onClick = {
                                        saving = true; message = null; player.pause()
                                        scope.launch {
                                            runCatching {
                                                val up = AppState.api.upload(bytes, "adhan.m4a", "audio/mp4")
                                                val name = title.trim().ifEmpty { if (isFajr) (if (ar) "أذان الفجر بصوتي" else "My Fajr adhan") else (if (ar) "أذاني بصوتي" else "My adhan") }
                                                val a = AppState.api.saveAdhan(up.url, name, draftSeconds, isFajr)
                                                LocalFiles.write(Adhan.mineFile(a.id), bytes)
                                                a
                                            }.onSuccess { a ->
                                                list = listOf(a) + list.orEmpty()
                                                draft = null; title = ""; isFajr = false; LocalFiles.delete(DRAFT)
                                                message = null
                                            }.onFailure { e -> message = e.message ?: (if (ar) "تعذّر الحفظ" else "Couldn't save") }
                                            saving = false
                                        }
                                    },
                                ) {
                                    if (saving) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = Color.White) else Icon(PhR.CheckCircle, null, Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp)); Text(if (ar) "حفظ في حسابي" else "Save to my account")
                                }
                                OutlinedButton(enabled = !saving, onClick = { player.pause(); draft = null; LocalFiles.delete(DRAFT); askMic() }) { Text(if (ar) "إعادة" else "Redo") }
                            }
                        }
                    }
                }
            }

            // ---------------- My recordings
            item {
                Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(if (ar) "تسجيلاتي" else "My recordings", Modifier.weight(1f), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                    Text("🔒 " + (if (ar) "خاصة بك" else "Only you"), color = c.muted, style = MaterialTheme.typography.bodySmall)
                }
            }
            val l = list
            when {
                l == null && loadFailed -> item { ErrorState(t(T.loadError)) { reload++ } }
                l == null -> item { Loading(kind = SkeletonKind.Block, count = 2) }
                l.isEmpty() -> item {
                    Text(
                        if (ar) "لا توجد تسجيلات بعد. سجّل أذانك الأول ثم اختره ليُرفع في وقت الصلاة." else "No recordings yet. Record your first adhan, then choose it to play at prayer time.",
                        color = c.muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(vertical = 18.dp),
                    )
                }
                else -> items(l, key = { it.id }) { a ->
                    val url = localOrRemote(a)
                    val inUse = (usingMine && mineId == a.id) || mineFajrId == a.id
                    Surface(
                        shape = RoundedCornerShape(18.dp), color = if (inUse) c.brandSoft else c.surface,
                        modifier = Modifier.fillMaxWidth().border(1.dp, if (inUse) c.brand.copy(alpha = 0.4f) else c.border, RoundedCornerShape(18.dp)),
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                PlayCircle(playing == url) { play(url) }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(a.title.ifBlank { if (ar) "أذاني" else "My adhan" }, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(
                                        listOfNotNull(clock(a.durationSec), a.createdAt.take(10).takeIf { it.isNotBlank() }).joinToString(" · "),
                                        color = c.muted, style = MaterialTheme.typography.bodySmall,
                                    )
                                }
                                IconButton(onClick = { deleting = a }) { Icon(PhR.Trash, if (ar) "حذف" else "Delete", tint = c.muted, modifier = Modifier.size(20.dp)) }
                            }
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                if (a.fajr) Pill(if (ar) "أذان الفجر" else "Fajr adhan", c.gold, c.goldSoft)
                                if (usingMine && mineId == a.id) Pill(if (ar) "✓ يُرفع في وقت الصلاة" else "✓ Plays at prayer time")
                                if (mineFajrId == a.id) Pill(if (ar) "✓ يُرفع في الفجر" else "✓ Plays at Fajr")
                                if (a.postId != null) Pill(if (ar) "منشور" else "Shared", c.muted, c.surface2)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                val isThisInUse = if (a.fajr) mineFajrId == a.id else (usingMine && mineId == a.id)
                                if (busyId == a.id) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = c.brand)
                                else if (!isThisInUse) FilterChip(
                                    selected = false,
                                    onClick = {
                                        busyId = a.id
                                        scope.launch {
                                            if (!LocalFiles.exists(Adhan.mineFile(a.id))) runCatching { AppState.api.download(mediaUrl(a.url)!!) }.getOrNull()?.let { LocalFiles.write(Adhan.mineFile(a.id), it) }
                                            Adhan.full = true
                                            Adhan.useMine(a, forFajr = a.fajr)
                                            mineId = Adhan.mineId(); mineFajrId = Adhan.mineFajrId(); busyId = null
                                            message = null
                                        }
                                    },
                                    label = { Text(if (a.fajr) (if (ar) "استخدمه لأذان الفجر" else "Use for Fajr") else (if (ar) "استخدمه للأذان" else "Use as my adhan")) },
                                    leadingIcon = { Icon(PhR.BellRinging, null, Modifier.size(16.dp)) },
                                )
                                if (a.postId != null) TextButton(onClick = { nav.push(Screen.PostDetail(a.postId)) }) { Text(if (ar) "عرض المنشور" else "View post") }
                                else FilterChip(
                                    selected = false, onClick = { sharing = a },
                                    label = { Text(if (ar) "مشاركة كمنشور" else "Share as a post") },
                                    leadingIcon = { Icon(PhR.ShareFat, null, Modifier.size(16.dp)) },
                                )
                            }
                        }
                    }
                }
            }
            item {
                Text(
                    if (ar) "الأذان المختار يُحفظ على هاتفك ويعمل بدون إنترنت. يمكنك الرجوع لأصوات المؤذنين من شاشة مواقيت الصلاة."
                    else "The chosen adhan is kept on your phone and works offline. You can switch back to the muezzin voices on the prayer times screen.",
                    color = c.muted, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                )
            }
        }
    }

    sharing?.let { a -> ShareAdhanDialog(a, onDismiss = { sharing = null }) { postId ->
        list = list?.map { if (it.id == a.id) it.copy(postId = postId) else it }
        sharing = null
    } }
    deleting?.let { a ->
        var busy by remember { mutableStateOf(false) }
        AlertDialog(
            onDismissRequest = { if (!busy) deleting = null },
            title = { Text(if (ar) "حذف هذا التسجيل؟" else "Delete this recording?") },
            text = {
                Text(
                    (if (ar) "سيُحذف «${a.title}» من حسابك نهائيًا." else "\"${a.title}\" will be deleted from your account.") +
                        (if (a.postId != null) (if (ar) "\nالمنشور الذي شاركته يبقى كما هو (يمكنك حذفه من المنشور نفسه)." else "\nThe post you shared stays (delete it from the post itself).") else "") +
                        (if (mineId == a.id || mineFajrId == a.id) (if (ar) "\nوسيعود الأذان لصوت المؤذن الافتراضي." else "\nThe adhan goes back to the default muezzin.") else ""),
                )
            },
            confirmButton = {
                TextButton(enabled = !busy, onClick = {
                    busy = true
                    scope.launch {
                        runCatching { AppState.api.deleteAdhan(a.id) }
                            .onSuccess {
                                if (playing == localOrRemote(a)) player.pause()
                                Adhan.forgetMine(a.id)
                                mineId = Adhan.mineId(); mineFajrId = Adhan.mineFajrId()
                                list = list?.filterNot { it.id == a.id }
                                deleting = null
                            }
                            .onFailure { message = it.message; deleting = null }
                        busy = false
                    }
                }) { if (busy) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp) else Text(if (ar) "حذف" else "Delete", color = c.danger) }
            },
            dismissButton = { TextButton(enabled = !busy, onClick = { deleting = null }) { Text(t(T.cancel)) } },
        )
    }
}

@Composable
private fun PlayCircle(playing: Boolean, onClick: () -> Unit) {
    val ar = isAr()
    Box(Modifier.size(46.dp).clip(CircleShape).background(Tilawa.colors.brand).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        Icon(
            if (playing) PhF.Pause else PhF.Play, if (playing) (if (ar) "إيقاف مؤقت" else "Pause") else (if (ar) "استماع" else "Listen"),
            Modifier.size(22.dp).graphicsLayer { scaleX = if (ar && !playing) -1f else 1f }, tint = Color.White,
        )
    }
}

/** Share a recording as an audio post: a preview of how it will look, a caption and who can see it. */
@Composable
private fun ShareAdhanDialog(a: VoiceAdhan, onDismiss: () -> Unit, onShared: (String) -> Unit) {
    val ar = isAr()
    val c = Tilawa.colors
    val nav = nav()
    val scope = rememberCoroutineScope()
    var caption by remember { mutableStateOf(if (ar) "🕌 أذان بصوتي — ${a.title}" else "🕌 The adhan in my voice — ${a.title}") }
    var visibility by remember { mutableStateOf("PUBLIC") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var postedId by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = { if (!busy) { postedId?.let(onShared) ?: onDismiss() } },
        title = { Text(if (postedId != null) (if (ar) "تم النشر ✓" else "Shared ✓") else (if (ar) "مشاركة أذانك" else "Share your adhan")) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                // Preview card (how the post's audio will read in the feed).
                Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Hero).padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(48.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) { Text("🕌", fontSize = 24.sp) }
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(a.title.ifBlank { if (ar) "أذاني" else "My adhan" }, color = Color.White, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text((if (ar) "صوت · " else "Audio · ") + clock(a.durationSec), color = Gold, style = MaterialTheme.typography.bodySmall)
                        }
                        Icon(PhR.Waveform, null, tint = Gold)
                    }
                }
                if (postedId == null) {
                    OutlinedTextField(caption, { caption = it.take(500) }, modifier = Modifier.fillMaxWidth(), minLines = 2, label = { Text(if (ar) "نص المنشور" else "Caption") })
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(visibility == "PUBLIC", { visibility = "PUBLIC" }, label = { Text(if (ar) "🌍 للجميع" else "🌍 Everyone") })
                        FilterChip(visibility == "FOLLOWERS", { visibility = "FOLLOWERS" }, label = { Text(if (ar) "👥 المتابعون" else "👥 Followers") })
                    }
                    Text(
                        if (ar) "يُنشر تحت «صوت» في حسابك. التسجيل نفسه يبقى في «أذاني بصوتي»." else "Posted under \"Audio\" on your profile. The recording also stays in \"My adhan\".",
                        color = c.muted, style = MaterialTheme.typography.bodySmall,
                    )
                } else Text(if (ar) "أصبح أذانك منشورًا في حسابك، جزاك الله خيرًا." else "Your adhan is now a post on your profile.", style = MaterialTheme.typography.bodyMedium)
                error?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
            }
        },
        confirmButton = {
            val id = postedId
            if (id != null) TextButton(onClick = { onShared(id); nav.push(Screen.PostDetail(id)) }) { Text(if (ar) "عرض المنشور" else "View post") }
            else Button(enabled = !busy, onClick = {
                busy = true; error = null
                scope.launch {
                    runCatching {
                        val post = AppState.api.createPost("AUDIO", caption.trim(), visibility, com.tilawaspace.app.data.UploadResult(url = a.url, kind = "AUDIO"))
                        runCatching { AppState.api.updateAdhan(a.id, postId = post.id) }
                        post.id
                    }.onSuccess { postedId = it }.onFailure { error = it.message ?: (if (ar) "تعذّر النشر" else "Couldn't share") }
                    busy = false
                }
            }) {
                if (busy) CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = Color.White)
                else { Icon(PhR.ShareFat, null, Modifier.size(16.dp)); Spacer(Modifier.width(6.dp)); Text(if (ar) "نشر" else "Share") }
            }
        },
        dismissButton = {
            if (postedId != null) TextButton(onClick = { onShared(postedId!!) }) { Text(if (ar) "تم" else "Done") }
            else TextButton(enabled = !busy, onClick = onDismiss) { Text(t(T.cancel)) }
        },
    )
}
