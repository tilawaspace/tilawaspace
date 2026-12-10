package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import com.tilawaspace.app.data.deleteComment
import com.tilawaspace.app.data.reply
import androidx.compose.foundation.clickable
import com.tilawaspace.app.data.Realtime
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Comment
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.util.timeAgo
import kotlinx.coroutines.launch

/** A post with its comments; members can comment at the bottom. */
@Composable
fun PostDetailScreen(id: String) {
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    val nav = nav()
    val lang = LocalLang.current
    var post by remember(id) { mutableStateOf<Post?>(null) }
    var error by remember(id) { mutableStateOf<String?>(null) }
    val comments = remember(id) { mutableStateListOf<Comment>() }
    var text by remember { mutableStateOf("") }
    var sending by remember { mutableStateOf(false) }
    var replyTo by remember { mutableStateOf<Comment?>(null) }
    var reportComment by remember { mutableStateOf<String?>(null) }
    // Replies are shown under their comment.
    val ordered = run {
        val top = comments.filter { it.parentId == null }
        val byParent = comments.filter { it.parentId != null }.groupBy { it.parentId }
        top.flatMap { listOf(it) + (byParent[it.id] ?: emptyList()) } + comments.filter { it.parentId != null && comments.none { p -> p.id == it.parentId } }
    }

    suspend fun load() {
        error = null
        runCatching { AppState.api.post(id) }.onSuccess { post = it }.onFailure { error = it.userMessage() }
        runCatching { AppState.api.comments(id) }.onSuccess { comments.clear(); comments.addAll(it.data) }
    }
    LaunchedEffect(id) { load() }
    // Live: others' comments and counters appear without refreshing.
    LaunchedEffect(id) {
        Realtime.events.collect { e ->
            if (e.type == "comments" && e.postId == id) runCatching { AppState.api.comments(id) }.onSuccess { comments.clear(); comments.addAll(it.data) }
            if (e.type == "post" && e.id == id) post = post?.copy(likeCount = e.likeCount, commentCount = e.commentCount, evaluationCount = e.evaluations)
        }
    }

    reportComment?.let { cid -> ReportDialog("COMMENT", cid) { reportComment = null } }
    ScreenFrame(title = t(T.comments)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding()) {
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item {
                    when {
                        post != null -> PostCard(post!!, openDetail = false)
                        error != null -> ErrorState(error!!) { scope.launch { load() } }
                        else -> Loading(count = 1)
                    }
                }
                post?.let { p -> if (p.evaluationEnabled) item { EvaluationsSection(p) } }
                if (post != null && comments.isEmpty()) item { EmptyState(t(T.noComments)) }
                items(ordered, key = { it.id }) { c ->
                    Row(Modifier.fillMaxWidth().padding(start = if (c.parentId != null) 40.dp else 0.dp)) {
                        Avatar(c.author.displayName, c.author.avatarUrl, size = 36.dp)
                        Spacer(Modifier.width(8.dp))
                        Surface(shape = RoundedCornerShape(14.dp), color = Tilawa.colors.surface2, modifier = Modifier.weight(1f)) {
                            Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                                Text(c.author.displayName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
                                Text(c.content, style = MaterialTheme.typography.bodyMedium)
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Text(timeAgo(c.createdAt, lang), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
                                    if (me != null && c.parentId == null) Text(t(T5.reply), color = Tilawa.colors.brand, style = MaterialTheme.typography.labelMedium, modifier = Modifier.clickable { replyTo = c })
                                    if (me != null && (c.author.id == me?.id || post?.author?.id == me?.id)) Text(t(T3.delete), color = Tilawa.colors.danger, style = MaterialTheme.typography.labelMedium, modifier = Modifier.clickable {
                                        scope.launch { runCatching { AppState.api.deleteComment(id, c.id) }.onSuccess { comments.removeAll { it.id == c.id || it.parentId == c.id } } }
                                    })
                                    if (me != null && c.author.id != me?.id) Text(t(T5.report), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelMedium, modifier = Modifier.clickable { reportComment = c.id })
                                }
                            }
                        }
                    }
                }
            }
            HorizontalDivider(color = Tilawa.colors.border)
            replyTo?.let { r ->
                Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("${t(T5.replyingTo)} ${r.author.displayName}", Modifier.weight(1f), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    Text("✕", Modifier.clickable { replyTo = null }.padding(6.dp), color = Tilawa.colors.muted)
                }
            }
            Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = text, onValueChange = { text = it }, modifier = Modifier.weight(1f),
                    placeholder = { Text(t(T.writeComment)) }, maxLines = 4, shape = RoundedCornerShape(22.dp),
                    enabled = !sending,
                )
                IconButton(
                    enabled = text.isNotBlank() && !sending,
                    onClick = {
                        if (me == null) { nav.push(Screen.Login); return@IconButton }
                        val body = text.trim()
                        sending = true
                        scope.launch {
                            val parent = replyTo
                            runCatching { if (parent != null) AppState.api.reply(id, parent.id, body) else AppState.api.addComment(id, body) }
                                .onSuccess { if (comments.none { c -> c.id == it.id }) comments.add(it); text = ""; replyTo = null; post = post?.copy(commentCount = (post?.commentCount ?: 0) + 1) }
                            sending = false
                        }
                    },
                ) { Icon(Icons.AutoMirrored.Filled.Send, contentDescription = t(T.send), tint = Tilawa.colors.brand) }
            }
        }
    }
}
