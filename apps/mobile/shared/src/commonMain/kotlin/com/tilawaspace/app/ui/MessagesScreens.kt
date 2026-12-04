package com.tilawaspace.app.ui

import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withTimeoutOrNull
import com.tilawaspace.app.data.Realtime
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.FiberManualRecord
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.Button
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.tilawaspace.app.AudioRecorder
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.ChatMessage
import com.tilawaspace.app.data.Conversation
import com.tilawaspace.app.data.ConversationItem
import com.tilawaspace.app.data.MessageUnread
import com.tilawaspace.app.data.acceptConversation
import com.tilawaspace.app.data.conversation
import com.tilawaspace.app.data.conversations
import com.tilawaspace.app.data.deleteConversation
import com.tilawaspace.app.data.markConversationRead
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.data.messageUnread
import com.tilawaspace.app.data.messages
import com.tilawaspace.app.data.sendMessage
import com.tilawaspace.app.data.startConversation
import com.tilawaspace.app.data.unsendMessage
import com.tilawaspace.app.imageToJpeg
import com.tilawaspace.app.rememberMicrophonePermission
import com.tilawaspace.app.util.localTime
import com.tilawaspace.app.util.timeAgo
import io.github.vinceglb.filekit.compose.rememberFilePickerLauncher
import io.github.vinceglb.filekit.core.PickerMode
import io.github.vinceglb.filekit.core.PickerType
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Opens (or starts) the conversation with a member. */
fun openChat(scope: CoroutineScope, nav: Navigator, userId: String, onError: (String) -> Unit = {}) {
    scope.launch {
        runCatching { AppState.api.startConversation(userId) }
            .onSuccess { nav.push(Screen.Chat(it)) }
            .onFailure { onError(it.message ?: "") }
    }
}

@Composable
fun InboxScreen() {
    val nav = nav()
    val lang = LocalLang.current
    var folder by remember { mutableIntStateOf(0) }
    var unread by remember { mutableStateOf(MessageUnread()) }
    val items = remember(folder) { mutableStateListOf<ConversationItem>() }
    var loaded by remember(folder) { mutableStateOf(false) }
    var failed by remember(folder) { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    // Live: refresh the list every 10 s while it's open.
    LaunchedEffect(folder, retry) {
        while (true) {
            runCatching { AppState.api.conversations(if (folder == 0) "inbox" else "requests", null) }
                .onSuccess { items.clear(); items.addAll(it.data); loaded = true; failed = false }
                .onFailure { if (!loaded) failed = true }
            runCatching { AppState.api.messageUnread() }.onSuccess { unread = it }
            // Next refresh: at once when a message arrives (live), otherwise in 30 s.
            withTimeoutOrNull(30_000) { Realtime.events.first { it.type == "message" || it.type == "read" } }
        }
    }
    ScreenFrame(title = t(T3.messages)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            TabRow(selectedTabIndex = folder, containerColor = Tilawa.colors.surface) {
                listOf(T3.inbox to unread.inbox, T3.requests to unread.requests).forEachIndexed { i, (label, n) ->
                    Tab(selected = folder == i, onClick = { folder = i }, text = {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(t(label)); if (n > 0) Badge { Text("$n") }
                        }
                    })
                }
            }
            when {
                failed -> ErrorState(t(T.loadError)) { failed = false; retry++ }
                !loaded -> Loading(kind = SkeletonKind.Rows, count = 7)
                items.isEmpty() -> EmptyState(t(T3.noMessages))
                else -> LazyColumn(Modifier.fillMaxSize()) {
                    items(items, key = { it.id }) { c ->
                        ListRow({ nav.push(Screen.Chat(c.id)) }) {
                            Avatar(c.other?.displayName ?: "?", c.other?.avatarUrl, size = 48.dp)
                            Column(Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(c.other?.displayName ?: "", fontWeight = if (c.unread > 0) FontWeight.Bold else FontWeight.SemiBold, maxLines = 1)
                                    if (c.other?.isVerified == true) VerifiedBadge()
                                }
                                Text(
                                    preview(c.lastMessage, lang), maxLines = 1, overflow = TextOverflow.Ellipsis,
                                    color = if (c.unread > 0) Tilawa.colors.text else Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall,
                                )
                            }
                            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                c.lastMessageAt?.let { Text(timeAgo(it, lang), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall) }
                                if (c.unread > 0) Badge(containerColor = Tilawa.colors.brand) { Text("${c.unread}", color = Color.White) }
                            }
                        }
                        HorizontalDivider(color = Tilawa.colors.border, modifier = Modifier.padding(start = 76.dp))
                    }
                }
            }
        }
    }
}

private fun preview(m: ChatMessage?, lang: String): String {
    val ar = lang == "ar"
    return when {
        m == null -> ""
        m.deleted -> if (ar) "تم حذف الرسالة" else "Message deleted"
        !m.body.isNullOrBlank() -> m.body
        m.mediaKind == "IMAGE" -> if (ar) "📷 صورة" else "📷 Photo"
        m.mediaKind == "AUDIO" -> if (ar) "🎙️ تسجيل صوتي" else "🎙️ Voice message"
        else -> "📎"
    }
}

/** One conversation: live updates every 4 s, read receipts, photos and voice messages. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun ChatScreen(id: String) {
    val scope = rememberCoroutineScope()
    val nav = nav()
    val me by AppState.me.collectAsState()
    var conv by remember { mutableStateOf<Conversation?>(null) }
    // Newest first (the list is drawn bottom-up).
    val msgs = remember { mutableStateListOf<ChatMessage>() }
    var error by remember { mutableStateOf<String?>(null) }
    var loadFailed by remember { mutableStateOf(false) }
    var olderCursor by remember { mutableStateOf<String?>(null) }
    var text by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var confirmUnsend by remember { mutableStateOf<ChatMessage?>(null) }
    var confirmDelete by remember { mutableStateOf(false) }
    val list = rememberLazyListState()
    val recorder = remember { AudioRecorder() }
    var recording by remember { mutableStateOf(false) }
    var seconds by remember { mutableIntStateOf(0) }
    DisposableEffect(Unit) { onDispose { recorder.cancel() } }
    LaunchedEffect(recording) { seconds = 0; while (recording) { delay(1000); seconds++ } }
    val micDenied = t(T.micDenied)

    suspend fun refreshConversation() { runCatching { AppState.api.conversation(id) }.onSuccess { conv = it } }

    LaunchedEffect(id) {
        runCatching {
            conv = AppState.api.conversation(id)
            val first = AppState.api.messages(id)
            msgs.clear(); msgs.addAll(first.data); olderCursor = first.nextCursor
        }.onFailure { loadFailed = true }
        runCatching { AppState.api.markConversationRead(id) }
        // New messages and read receipts: instantly through the live stream, with a 15 s safety poll.
        while (true) {
            withTimeoutOrNull(15_000) { Realtime.events.first { (it.type == "message" || it.type == "read") && it.conversationId == id } }
            val newest = msgs.firstOrNull()?.createdAt
            runCatching { AppState.api.messages(id, after = newest) }.onSuccess { page ->
                val known = msgs.map { it.id }.toHashSet()
                val fresh = page.data.filter { it.id !in known }
                if (fresh.isNotEmpty()) {
                    msgs.addAll(0, fresh.reversed())
                    if (list.firstVisibleItemIndex <= 1) list.animateScrollToItem(0)
                    runCatching { AppState.api.markConversationRead(id) }
                }
            }
            refreshConversation()
        }
    }
    // Older messages when scrolled to the top.
    val nearTop = list.layoutInfo.visibleItemsInfo.lastOrNull()?.index?.let { it >= msgs.size - 3 } == true
    LaunchedEffect(nearTop, olderCursor) {
        val c = olderCursor
        if (nearTop && c != null) runCatching { AppState.api.messages(id, before = c) }.onSuccess { page ->
            val known = msgs.map { it.id }.toHashSet()
            msgs.addAll(page.data.filter { it.id !in known }); olderCursor = page.nextCursor
        }
    }

    fun send(body: String?, bytes: ByteArray? = null, fileName: String = "", mime: String = "") {
        sending = true; error = null
        scope.launch {
            runCatching {
                val media = bytes?.let { AppState.api.upload(it, fileName, mime) }
                AppState.api.sendMessage(id, body, media)
            }.onSuccess { m -> msgs.add(0, m); text = ""; list.animateScrollToItem(0); refreshConversation() }
                .onFailure { error = it.message }
            sending = false
        }
    }
    val pickImage = rememberFilePickerLauncher(type = PickerType.Image, mode = PickerMode.Single) { file ->
        if (file != null) scope.launch {
            val raw = runCatching { file.readBytes() }.getOrNull() ?: return@launch
            imageToJpeg(raw)?.let { send(null, it, "photo.jpg", "image/jpeg") }
        }
    }
    val askMic = rememberMicrophonePermission { ok -> if (ok && recorder.start()) recording = true else error = micDenied }

    val c = conv
    ScreenFrame(
        title = c?.other?.displayName ?: "",
        actions = { IconButton(onClick = { confirmDelete = true }) { Icon(Icons.Outlined.DeleteOutline, t(T3.deleteConversation)) } },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding()) {
            if (c != null) Row(
                Modifier.fillMaxWidth().clickable { nav.push(Screen.Profile(c.other.username)) }.padding(horizontal = 16.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Avatar(c.other.displayName, c.other.avatarUrl, size = 32.dp)
                Text("@${c.other.username}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            }
            Box(Modifier.weight(1f)) {
                when {
                    loadFailed -> ErrorState(t(T.loadError)) { nav.replace(Screen.Chat(id)) }
                    c == null -> Loading(kind = SkeletonKind.Rows, count = 5)
                    else -> LazyColumn(
                        state = list, reverseLayout = true, modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        val lastMineSeen = msgs.firstOrNull { it.senderId == me?.id }?.takeIf { m ->
                            c.otherLastReadAt != null && c.otherLastReadAt >= m.createdAt
                        }
                        items(msgs, key = { it.id }) { m ->
                            val mine = m.senderId == me?.id
                            Column(Modifier.fillMaxWidth(), horizontalAlignment = if (mine) Alignment.End else Alignment.Start) {
                                Surface(
                                    color = if (mine) Tilawa.colors.brand else Tilawa.colors.surface,
                                    shape = RoundedCornerShape(18.dp),
                                    modifier = Modifier.widthIn(max = 300.dp).combinedClickable(onClick = {}, onLongClick = { if (mine && !m.deleted) confirmUnsend = m }),
                                ) {
                                    Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        val fg = if (mine) Color.White else Tilawa.colors.text
                                        when {
                                            m.deleted -> Text(t(T3.messageDeleted), color = fg.copy(alpha = 0.7f), style = MaterialTheme.typography.bodySmall)
                                            else -> {
                                                if (m.mediaKind == "IMAGE") AsyncImage(
                                                    mediaUrl(m.mediaUrl), null, contentScale = ContentScale.Crop,
                                                    modifier = Modifier.widthIn(max = 260.dp).heightIn(max = 300.dp).clip(RoundedCornerShape(12.dp)),
                                                )
                                                if (m.mediaKind == "AUDIO") mediaUrl(m.mediaUrl)?.let { Box(Modifier.widthIn(min = 200.dp)) { AudioRow(it) } }
                                                if (m.mediaKind == "VIDEO") mediaUrl(m.mediaUrl)?.let { Box(Modifier.widthIn(min = 240.dp, max = 280.dp)) { VideoBox(it) } }
                                                m.body?.takeIf { it.isNotBlank() }?.let { Text(it, color = fg) }
                                            }
                                        }
                                        Text(localTime(m.createdAt), color = fg.copy(alpha = 0.6f), style = MaterialTheme.typography.labelSmall)
                                    }
                                }
                                if (m == lastMineSeen) Text(t(T3.seen), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }
                }
            }
            // Composer
            if (c != null) Surface(color = Tilawa.colors.surface, shadowElevation = 6.dp) {
                Column(Modifier.navigationBarsPadding().padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                    when {
                        !c.accepted -> Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(t(T3.requestNote), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                            Button(onClick = { scope.launch { runCatching { AppState.api.acceptConversation(id) }; refreshConversation() } }, modifier = Modifier.fillMaxWidth()) { Text(t(T3.acceptRequest)) }
                        }
                        !c.canSend -> Text(if (c.reason == "AWAITING_ACCEPTANCE") t(T3.awaiting) else t(T3.cannotSend), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        recording -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Icon(Icons.Filled.FiberManualRecord, null, tint = Tilawa.colors.danger)
                            Text("${t(T.recording)} ${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}", Modifier.weight(1f))
                            IconButton(onClick = { recorder.cancel(); recording = false }) { Icon(Icons.Outlined.Close, t(T.cancel)) }
                            FilledIconButton(onClick = {
                                recording = false
                                recorder.stop()?.let { send(null, it, "voice.m4a", "audio/mp4") }
                            }, colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand)) { Icon(Icons.Filled.Stop, t(T.stop)) }
                        }
                        else -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            IconButton(onClick = { pickImage.launch() }, enabled = !sending) { Icon(Icons.Outlined.Image, t(T.attachPhoto)) }
                            OutlinedTextField(
                                text, { text = it.take(4000) }, placeholder = { Text(t(T3.typeMessage)) },
                                modifier = Modifier.weight(1f), shape = RoundedCornerShape(24.dp), maxLines = 5,
                            )
                            if (text.isBlank()) IconButton(onClick = { askMic() }, enabled = !sending) { Icon(Icons.Outlined.Mic, t(T.record)) }
                            else FilledIconButton(
                                onClick = { send(text.trim()) }, enabled = !sending,
                                colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand),
                            ) { Icon(Icons.AutoMirrored.Filled.Send, t(T3.send)) }
                        }
                    }
                }
            }
        }
    }
    confirmUnsend?.let { m ->
        AlertDialog(
            onDismissRequest = { confirmUnsend = null },
            title = { Text(t(T3.unsend)) },
            confirmButton = {
                TextButton(onClick = {
                    confirmUnsend = null
                    scope.launch {
                        runCatching { AppState.api.unsendMessage(m.id) }.onSuccess {
                            val i = msgs.indexOfFirst { it.id == m.id }
                            if (i >= 0) msgs[i] = m.copy(deleted = true, body = null, mediaUrl = null, mediaKind = null)
                        }
                    }
                }) { Text(t(T3.delete), color = Tilawa.colors.danger) }
            },
            dismissButton = { TextButton(onClick = { confirmUnsend = null }) { Text(t(T.cancel)) } },
        )
    }
    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text(t(T3.deleteConversation)) },
        confirmButton = {
            TextButton(onClick = { confirmDelete = false; scope.launch { runCatching { AppState.api.deleteConversation(id) }.onSuccess { nav.pop() } } }) {
                Text(t(T3.delete), color = Tilawa.colors.danger)
            }
        },
        dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text(t(T.cancel)) } },
    )
}

