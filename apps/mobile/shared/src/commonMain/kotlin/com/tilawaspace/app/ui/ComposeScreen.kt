package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import kotlinx.coroutines.launch

/** New post: text, type and who can see it. (Photos, audio and recording come in the next phase.) */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ComposeScreen(onPublished: () -> Unit) {
    val scope = rememberCoroutineScope()
    var text by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("TEXT") }
    var visibility by remember { mutableStateOf("PUBLIC") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    ScreenFrame(title = t(T.newPost)) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            OutlinedTextField(
                value = text, onValueChange = { if (it.length <= 5000) text = it },
                placeholder = { Text(t(T.composeHint)) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 160.dp), shape = RoundedCornerShape(16.dp),
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("TEXT", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD").forEach { tp ->
                    FilterChip(selected = type == tp, onClick = { type = tp }, label = { Text(postTypeName(tp)) })
                }
            }
            Text(t(T.visibility), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("PUBLIC" to T.visPublic, "FOLLOWERS" to T.visFollowers, "PRIVATE" to T.visPrivate).forEach { (v, label) ->
                    FilterChip(selected = visibility == v, onClick = { visibility = v }, label = { Text(t(label)) })
                }
            }
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        runCatching { AppState.api.createPost(type, text.trim(), visibility) }
                            .onSuccess { onPublished() }
                            .onFailure { error = it.message }
                        busy = false
                    }
                },
                enabled = text.isNotBlank() && !busy,
                modifier = Modifier.fillMaxWidth(),
            ) { Text(t(T.publish)) }
        }
    }
}
