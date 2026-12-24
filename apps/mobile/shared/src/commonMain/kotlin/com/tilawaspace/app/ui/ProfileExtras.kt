package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.EvalSummary
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.Profile
import com.tilawaspace.app.data.evaluate
import com.tilawaspace.app.data.evaluations
import com.tilawaspace.app.data.userReviews
import com.tilawaspace.app.data.writeReview
import kotlinx.coroutines.launch

/** "Message" button on a profile (when the member accepts messages from the viewer). */
@Composable
fun MessageButton(p: Profile, modifier: Modifier = Modifier) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var error by remember { mutableStateOf<String?>(null) }
    Column(modifier) {
        OutlinedButton(onClick = { openChat(scope, nav, p.id) { error = it } }, modifier = Modifier.fillMaxWidth()) { Text(t(T3.message)) }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
    }
}

/** Teacher details, rating and student reviews on a teacher's profile. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TeacherSection(p: Profile, isMe: Boolean) {
    val tp = p.teacherProfile ?: return
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    val reviews = rememberLoad(p.id) { AppState.api.userReviews(p.id).data }
    var writing by remember { mutableStateOf(false) }
    Card {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            tp.headline?.takeIf { it.isNotBlank() }?.let { Text(it, fontWeight = FontWeight.SemiBold) }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                tp.specializations.forEach { Pill(label(SPECIALIZATIONS, it)) }
                tp.teachingModes.forEach { Pill(label(MODES, it), Tilawa.colors.muted, Tilawa.colors.surface2) }
                if (tp.isFree) Pill(t(T3.free), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                else if (tp.priceMin != null) Pill("${tp.priceMin}${tp.priceMax?.let { "–$it" } ?: ""} ${tp.currency ?: ""}".trim(), Tilawa.colors.gold, Tilawa.colors.goldSoft)
            }
            tp.experienceYears?.let { Text("$it ${t(T3.experience)}", color = Tilawa.colors.muted) }
            tp.teachingLanguages.takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            tp.qualifications?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
            tp.availability?.takeIf { it.isNotBlank() }?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            HorizontalDivider(color = Tilawa.colors.border)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(t(T3.reviewsOf), fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                if (!isMe) TextButton(onClick = { if (me == null) nav.push(Screen.Login) else writing = true }) { Text(t(T3.writeReview)) }
            }
            val list = reviews.data
            when {
                list == null -> Loading(kind = SkeletonKind.Rows, count = 2)
                list.isEmpty() -> Text(t(T3.noResults), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                else -> {
                    val avg = list.map { it.rating }.average()
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(((avg * 10).toInt() / 10.0).toString(), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                        Stars(kotlin.math.round(avg).toInt())
                        Text("(${list.size})", color = Tilawa.colors.muted)
                    }
                    list.take(10).forEach { r ->
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Avatar(r.author.displayName, r.author.avatarUrl, size = 28.dp)
                                Text(r.author.displayName, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                                Stars(r.rating, size = 14.dp)
                            }
                            r.comment?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodyMedium) }
                        }
                    }
                }
            }
        }
    }
    if (writing) {
        var rating by remember { mutableStateOf(5) }
        var comment by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { writing = false },
            title = { Text(t(T3.writeReview)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Stars(rating, size = 34.dp) { rating = it }
                    OutlinedTextField(comment, { comment = it.take(2000) }, placeholder = { Text(t(T3.comment)) }, modifier = Modifier.fillMaxWidth())
                    err?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(onClick = {
                    scope.launch {
                        runCatching { AppState.api.writeReview(p.id, rating, comment.trim().ifBlank { null }) }
                            .onSuccess { writing = false; reviews.reload() }.onFailure { err = it.userMessage() }
                    }
                }) { Text(t(T3.send)) }
            },
            dismissButton = { TextButton(onClick = { writing = false }) { Text(t(T.cancel)) } },
        )
    }
}

/** Community and teacher evaluations of a recitation post, and the viewer's own evaluation. */
@Composable
fun EvaluationsSection(post: Post) {
    if (!post.evaluationEnabled) return
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    val st = rememberLoad(post.id) { AppState.api.evaluations(post.id) }
    var open by remember { mutableStateOf(false) }
    Card {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(t(T3.evaluations), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            val data = st.data
            if (data == null) Loading(kind = SkeletonKind.Rows, count = 2) else {
                data.summary.teachers?.let { SummaryBlock(t(T3.teachersEval), it) }
                data.summary.community?.let { SummaryBlock(t(T3.community), it) }
                data.evaluations.take(10).forEach { e ->
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Avatar(e.evaluator.displayName, e.evaluator.avatarUrl, size = 28.dp)
                        Column(Modifier.weight(1f)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(e.evaluator.displayName, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodySmall)
                                if (e.isTeacherReview) Chip(t(T.teacher), gold = true)
                            }
                            e.comment?.takeIf { it.isNotBlank() }?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                        }
                        Stars(e.overall, size = 14.dp)
                    }
                }
            }
            if (me?.id != post.author.id) {
                val alreadyRated = data?.evaluations?.any { it.evaluator.id == me?.id } == true
                Button(onClick = { if (me == null) nav.push(Screen.Login) else open = true }, modifier = Modifier.fillMaxWidth()) { Text(t(if (alreadyRated) T3.editEvaluation else T3.yourEvaluation)) }
            }
        }
    }
    if (open) {
        val scores = remember { mutableStateMapOf<String, Int>().apply { EVAL_CRITERIA.keys.forEach { put(it, 0) } } }
        var comment by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { open = false },
            title = { Text(t(T3.yourEvaluation)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    EVAL_CRITERIA.forEach { (k, v) ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(t(v), Modifier.weight(1f))
                            Stars(scores[k] ?: 0, size = 26.dp) { scores[k] = it }
                        }
                    }
                    OutlinedTextField(comment, { comment = it.take(2000) }, placeholder = { Text(t(T3.comment)) }, modifier = Modifier.fillMaxWidth())
                    err?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(enabled = scores.values.all { it > 0 }, onClick = {
                    scope.launch {
                        runCatching { AppState.api.evaluate(post.id, scores.toMap(), comment.trim()) }
                            .onSuccess { open = false; st.reload() }.onFailure { err = it.userMessage() }
                    }
                }) { Text(t(T3.send)) }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text(t(T.cancel)) } },
        )
    }
}

@Composable
private fun SummaryBlock(title: String, s: EvalSummary) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text("$title (${s.count}) · ★ ${s.overall}", fontWeight = FontWeight.SemiBold, color = Tilawa.colors.brand)
        listOf("pronunciation" to s.pronunciation, "tajweed" to s.tajweed, "makharij" to s.makharij, "fluency" to s.fluency, "memorization" to s.memorization).forEach { (k, v) ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(label(EVAL_CRITERIA, k), Modifier.weight(0.4f), style = MaterialTheme.typography.bodySmall)
                LinearProgressIndicator(progress = { (v / 5.0).toFloat() }, modifier = Modifier.weight(0.5f), color = Tilawa.colors.brand, trackColor = Tilawa.colors.surface2)
                Text("$v", style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}
