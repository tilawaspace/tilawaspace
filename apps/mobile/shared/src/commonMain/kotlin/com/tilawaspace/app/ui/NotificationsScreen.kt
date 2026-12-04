package com.tilawaspace.app.ui

import androidx.compose.runtime.LaunchedEffect
import com.tilawaspace.app.data.Realtime
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.NotificationItem
import com.tilawaspace.app.util.timeAgo
import kotlinx.coroutines.launch

/** All notifications with paging, mark all as read and delete. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(contentPadding: PaddingValues, onChanged: () -> Unit) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val lang = LocalLang.current
    val pager = remember { Pager<NotificationItem>(scope, { it.id }) { AppState.api.notifications(it) } }
    // Live: new notifications appear at once.
    LaunchedEffect(Unit) { Realtime.events.collect { if (it.type == "notification") pager.refresh() } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)

    ScreenFrame(
        title = t(T.notifications),
        actions = {
            IconButton(onClick = {
                scope.launch { runCatching { AppState.api.markAllRead() }.onSuccess { pager.update { n -> n.copy(readAt = n.readAt ?: "read") }; onChanged() } }
            }) { Icon(Icons.Outlined.DoneAll, t(T.markAllRead)) }
        },
    ) { inner ->
        PullToRefreshBox(isRefreshing = pager.refreshing, onRefresh = { pager.refresh(); onChanged() }, modifier = Modifier.fillMaxSize().padding(top = inner.calculateTopPadding())) {
            LazyColumn(state = list, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = contentPadding.calculateBottomPadding())) {
                items(pager.items, key = { it.id }) { n ->
                    Row(
                        Modifier.fillMaxWidth()
                            .background(if (n.readAt == null) Tilawa.colors.brandSoft else Tilawa.colors.bg)
                            .clickable {
                                when (n.type) {
                                    "LIKE", "COMMENT", "REPLY", "EVALUATION" -> n.entityId?.let { nav.push(Screen.PostDetail(it)) }
                                    "FOLLOW", "REVIEW" -> n.actor?.let { nav.push(Screen.Profile(it.username)) }
                                    "REVIEW_REQUESTED", "REVIEW_ACCEPTED", "REVIEW_DECLINED", "REVIEW_CANCELLED", "REVIEW_SUBMITTED",
                                    "REVIEW_COMPLETED", "REVIEW_RESUBMIT", "REVIEW_RATED" -> n.entityId?.let { nav.push(Screen.ReviewRequest(it)) }
                                    "INVITATION", "ASSESSMENT", "LESSON_SCHEDULED", "LESSON_UPDATED", "LESSON_CANCELLED", "LESSON_REMINDER", "ABSENCE" ->
                                        if (n.data?.get("childId") != null) nav.push(Screen.Kids) else nav.push(Screen.Learning)
                                    "INVITATION_ACCEPTED", "INVITATION_DECLINED", "GUARDIAN_LINKED", "GUARDIAN_DECLINED", "GUARDIAN_UNLINKED" -> nav.push(Screen.Workspace)
                                    "GUARDIAN_INVITATION" -> nav.push(Screen.Kids)
                                }
                            }
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Avatar(n.actor?.displayName ?: "🔔", n.actor?.avatarUrl, size = 42.dp)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            val text = notificationText(n.type)
                            Text(buildAnnotatedString {
                                n.actor?.let { withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(it.displayName) }; append(" ") }
                                append(text)
                            }, style = MaterialTheme.typography.bodyMedium)
                            Text(timeAgo(n.createdAt, lang), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        }
                        IconButton(onClick = {
                            pager.remove { it.id == n.id }
                            scope.launch { runCatching { AppState.api.deleteNotification(n.id) }; onChanged() }
                        }) { Icon(Icons.Outlined.DeleteOutline, t(T.delete), tint = Tilawa.colors.muted) }
                    }
                }
                item {
                    when {
                        pager.loading && !pager.refreshing -> Loading(kind = SkeletonKind.Rows, count = if (pager.items.isEmpty()) 8 else 1)
                        pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                        pager.endReached && pager.items.isEmpty() -> EmptyState(t(T.noNotifications))
                    }
                }
            }
        }
    }
}
