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
import com.tilawaspace.shared.res.logo
import androidx.compose.ui.unit.sp
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.TextButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.Box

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
    // Opening the screen counts the notifications as seen: the server marks them read (the bell badge clears),
    // while the list keeps the new ones highlighted for as long as they are on screen.
    LaunchedEffect(Unit) { runCatching { AppState.api.markAllRead() }; NotifBadge.clear(); onChanged() }

    ScreenFrame(
        title = t(T.notifications),
        actions = {
            val anyUnread = pager.items.any { it.readAt == null }
            TextButton(enabled = anyUnread, onClick = {
                pager.update { n -> n.copy(readAt = n.readAt ?: "read") }
                scope.launch { runCatching { AppState.api.markAllRead() }; onChanged() }
            }) {
                Icon(PhR.Checks, null, Modifier.size(18.dp)); Spacer(Modifier.width(4.dp)); Text(t(T.markAllRead), maxLines = 1)
            }
        },
    ) { inner ->
        PullToRefreshBox(isRefreshing = pager.refreshing, onRefresh = { pager.refresh(); onChanged() }, modifier = Modifier.fillMaxSize().padding(top = inner.calculateTopPadding())) {
            LazyColumn(state = list, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = contentPadding.calculateBottomPadding())) {
                items(pager.items, key = { it.id }) { n ->
                    val unread = n.readAt == null
                    val open: () -> Unit = {
                        // Opening a notification marks it as read.
                        if (unread) {
                            pager.update { x -> if (x.id == n.id) x.copy(readAt = "read") else x }
                            scope.launch { runCatching { AppState.api.markRead(listOf(n.id)) }; onChanged() }
                        }
                        openNotification(nav, n)
                    }
                    if (n.type == "ANNOUNCEMENT") AnnouncementRow(n, unread, lang, open) {
                        pager.remove { it.id == n.id }
                        scope.launch { runCatching { AppState.api.deleteNotification(n.id) }; onChanged() }
                    } else Row(
                        Modifier.fillMaxWidth()
                            .background(if (unread) Tilawa.colors.brandSoft else Tilawa.colors.bg)
                            .clickable(onClick = open)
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
                                n.str("title")?.let { append(" — “$it”") }
                            }, style = MaterialTheme.typography.bodyMedium)
                            Text(timeAgo(n.createdAt, lang), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        }
                        if (unread) Box(Modifier.padding(horizontal = 4.dp).size(9.dp).background(Tilawa.colors.brand, androidx.compose.foundation.shape.CircleShape))
                        IconButton(onClick = {
                            pager.remove { it.id == n.id }
                            scope.launch { runCatching { AppState.api.deleteNotification(n.id) }; onChanged() }
                        }) { Icon(PhR.Trash, t(T.delete), tint = Tilawa.colors.muted) }
                    }
                    HorizontalDivider(color = Tilawa.colors.border.copy(alpha = 0.6f))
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


private fun NotificationItem.str(key: String): String? =
    (data?.get(key) as? kotlinx.serialization.json.JsonPrimitive)?.takeIf { it.isString }?.content?.takeIf { it.isNotBlank() }

/** Where a notification leads (same targets as the website). */
private fun openNotification(nav: Navigator, n: NotificationItem) {
    when (n.type) {
        "ANNOUNCEMENT" -> n.str("link")?.let { l -> if (l.startsWith("https://")) com.tilawaspace.app.openUrl(l) else if (l.startsWith("/")) nav.openLink(l) }
        "LIKE", "COMMENT", "REPLY", "EVALUATION" -> n.entityId?.let { nav.push(Screen.PostDetail(it)) }
        "COMPETITION_REQUEST" -> n.str("competitionId")?.let { nav.push(Screen.Competition(it)) } ?: n.entityId?.let { nav.push(Screen.PostDetail(it)) }
        "COMPETITION_JOINED", "COMPETITION_APPROVED", "COMPETITION_DECLINED", "COMPETITION_REMOVED", "COMPETITION_UPDATED",
        "COMPETITION_REMINDER", "COMPETITION_RESULTS", "COMPETITION_WON", "COMPETITION_CANCELLED" ->
            n.entityId?.let { nav.push(Screen.PostDetail(it)) } ?: n.str("competitionId")?.let { nav.push(Screen.Competition(it)) }
        "FOLLOW" -> n.actor?.let { nav.push(Screen.Profile(it.username)) }
        "REVIEW" -> nav.push(Screen.TeacherProfile)
        "REVIEW_REQUESTED", "REVIEW_ACCEPTED", "REVIEW_DECLINED", "REVIEW_CANCELLED", "REVIEW_SUBMITTED",
        "REVIEW_COMPLETED", "REVIEW_RESUBMIT", "REVIEW_RATED" -> n.entityId?.let { nav.push(Screen.ReviewRequest(it)) }
        "INVITATION", "ASSESSMENT", "LESSON_SCHEDULED", "LESSON_UPDATED", "LESSON_CANCELLED", "LESSON_REMINDER", "ABSENCE", "STUDENT_OF_MONTH" ->
            if (n.data?.get("childId") != null) nav.push(Screen.Kids) else nav.push(Screen.Learning)
        "INVITATION_ACCEPTED", "INVITATION_DECLINED", "GUARDIAN_LINKED", "GUARDIAN_DECLINED", "GUARDIAN_UNLINKED" -> nav.push(Screen.Workspace)
        "GUARDIAN_INVITATION" -> nav.push(Screen.Kids)
        "CERTIFICATE" -> n.entityId?.let { nav.push(Screen.CertificateCheck(it)) }
        "VERIFICATION_APPROVED", "VERIFICATION_REJECTED" -> nav.push(Screen.Verification)
    }
}

/** An announcement sent from the admin panel: logo, "Announcement" tag, title, text, image and its link. */
@Composable
private fun AnnouncementRow(n: NotificationItem, unread: Boolean, lang: String, onOpen: () -> Unit, onDelete: () -> Unit) {
    val c = Tilawa.colors
    val ar = lang == "ar"
    val title = (if (!ar) n.str("titleEn") else null) ?: n.str("titleAr") ?: n.str("titleEn") ?: ""
    val body = (if (!ar) n.str("bodyEn") else null) ?: n.str("bodyAr") ?: n.str("bodyEn") ?: ""
    val image = n.str("imageUrl")
    val link = n.str("link")
    Column(
        Modifier.fillMaxWidth().background(if (unread) c.goldSoft else c.bg).clickable(onClick = onOpen).padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(Modifier.size(42.dp).background(c.brand, androidx.compose.foundation.shape.CircleShape), contentAlignment = Alignment.Center) {
                androidx.compose.foundation.Image(org.jetbrains.compose.resources.painterResource(com.tilawaspace.shared.res.Res.drawable.logo), null, Modifier.size(42.dp).clip(androidx.compose.foundation.shape.CircleShape))
            }
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(t(T.appName), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
                    Text(
                        if (ar) "إعلان" else "Announcement",
                        Modifier.clip(RoundedCornerShape(50)).background(c.gold.copy(alpha = 0.18f)).padding(horizontal = 8.dp, vertical = 1.dp),
                        color = c.gold, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold,
                    )
                }
                Text(timeAgo(n.createdAt, lang), color = c.muted, style = MaterialTheme.typography.bodySmall)
            }
            if (unread) Box(Modifier.size(9.dp).background(c.gold, androidx.compose.foundation.shape.CircleShape))
            IconButton(onClick = onDelete) { Icon(PhR.Trash, t(T.delete), tint = c.muted) }
        }
        if (title.isNotBlank()) Text(title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
        if (body.isNotBlank()) Text(body, style = MaterialTheme.typography.bodyMedium, lineHeight = 22.sp)
        if (image != null) coil3.compose.AsyncImage(
            com.tilawaspace.app.data.mediaUrl(image), null, contentScale = androidx.compose.ui.layout.ContentScale.Crop,
            modifier = Modifier.fillMaxWidth().aspectRatio(2f).clip(RoundedCornerShape(12.dp)),
        )
        if (link != null) Row(
            Modifier.clip(RoundedCornerShape(50)).background(c.brandSoft).padding(start = 14.dp, end = 8.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(if (ar) "فتح" else "Open", color = c.brand, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge)
            RowChevron(tint = c.brand, size = 18.dp)
        }
    }
}


/** The unread-notifications count shown on the bell, shared so opening the notifications clears it at once. */
object NotifBadge {
    val count = kotlinx.coroutines.flow.MutableStateFlow(0)
    fun clear() { count.value = 0 }
}
