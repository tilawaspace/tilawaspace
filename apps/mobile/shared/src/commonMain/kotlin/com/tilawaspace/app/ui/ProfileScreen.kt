package com.tilawaspace.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Apps
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.Profile
import com.tilawaspace.app.util.compact
import kotlinx.coroutines.launch

/** A member's profile with their posts. [asTab] = "My profile" tab (no back arrow, settings button). */
@Composable
fun ProfileScreen(username: String, asTab: Boolean = false, contentPadding: PaddingValues = PaddingValues()) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var profile by remember(username) { mutableStateOf<Profile?>(null) }
    var error by remember(username) { mutableStateOf<String?>(null) }
    val pager = remember(username) { Pager<Post>(scope, { it.id }) { AppState.api.userPosts(username, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    suspend fun load() { error = null; runCatching { AppState.api.profile(username) }.onSuccess { profile = it }.onFailure { error = it.message } }
    LaunchedEffect(username) { load() }

    val body: @Composable (PaddingValues) -> Unit = { padding ->
        LazyColumn(
            state = list,
            modifier = Modifier.fillMaxSize().padding(top = padding.calculateTopPadding()),
            contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 12.dp, bottom = padding.calculateBottomPadding() + 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                val p = profile
                when {
                    p != null -> Header(p, isMe = me?.username == p.username) { on ->
                        if (me == null) { nav.push(Screen.Login); return@Header }
                        profile = p.copy(isFollowing = on, stats = p.stats.copy(followers = p.stats.followers + if (on) 1 else -1))
                        scope.launch { runCatching { AppState.api.follow(p.id, on) }.onFailure { profile = p } }
                    }
                    error != null -> ErrorState(error!!) { scope.launch { load() } }
                    else -> Loading(kind = SkeletonKind.Block, count = 1)
                }
            }
            profile?.takeIf { it.teacherProfile != null && it.isTeacher }?.let { p -> item { TeacherSection(p, isMe = me?.username == p.username) } }
            items(pager.items, key = { it.id }) { PostCard(it) }
            item {
                when {
                    pager.loading -> Loading(count = if (pager.items.isEmpty()) 3 else 1)
                    pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T.emptyFeed))
                }
            }
        }
    }
    if (asTab) {
        ScreenFrame(title = t(T.profile), actions = {
            IconButton(onClick = { nav.push(Screen.Hub) }) { Icon(Icons.Outlined.Apps, t(T3.explore)) }
            IconButton(onClick = { nav.push(Screen.Settings) }) { Icon(Icons.Outlined.Settings, t(T.settings)) }
        }) { inner ->
            body(PaddingValues(top = inner.calculateTopPadding(), bottom = contentPadding.calculateBottomPadding()))
        }
    } else {
        ScreenFrame(title = profile?.displayName ?: "") { body(it) }
    }
}

@Composable
private fun Header(p: Profile, isMe: Boolean, onFollow: (Boolean) -> Unit) {
    val nav = nav()
    Card {
      Column {
        Box {
            CoverImage(p.coverUrl)
            Box(Modifier.align(Alignment.TopEnd).padding(4.dp).background(androidx.compose.ui.graphics.Color.White.copy(alpha = 0.85f), CircleShape)) { ProfileMenu(p.id, p.username) }
        }
        Column(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, bottom = 20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            // The avatar overlaps the cover: a 52 dp slot with the 96 dp avatar growing upwards.
            Box(Modifier.height(52.dp), contentAlignment = Alignment.BottomCenter) {
                Box(Modifier.wrapContentHeight(Alignment.Bottom, unbounded = true).background(Tilawa.colors.surface, CircleShape).padding(4.dp)) {
                    Avatar(p.displayName, p.avatarUrl, size = 88.dp)
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(p.displayName, style = MaterialTheme.typography.titleLarge)
                if (p.isVerified) VerifiedBadge(20.dp)
            }
            Text("@${p.username}", color = Tilawa.colors.muted)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                if (p.isTeacher) Chip(t(T.teacher), gold = true)
                if (p.accountType == "INSTITUTION") Chip(t(T.institution))
            }
            p.bio?.takeIf { it.isNotBlank() }?.let { Text(it, textAlign = TextAlign.Center) }
            listOfNotNull(p.city, p.country).takeIf { it.isNotEmpty() }?.let { Text("📍 " + it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            listOfNotNull(p.contactEmail, p.contactPhone).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            p.reputation?.takeIf { it.score > 0 }?.let { r ->
                Text(
                    (if (LocalLang.current == "ar") "السمعة ${r.score}/100" else "Reputation ${r.score}/100") + (r.recitation.communityAverage?.let { " · ★ $it" } ?: ""),
                    color = Tilawa.colors.gold, style = MaterialTheme.typography.bodySmall,
                )
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                Stat(compact(p.stats.posts), t(T.posts))
                Box(Modifier.clickable { nav.push(Screen.FollowList(p.username, "followers")) }) { Stat(compact(p.stats.followers), t(T.followers)) }
                Box(Modifier.clickable { nav.push(Screen.FollowList(p.username, "following")) }) { Stat(compact(p.stats.following), t(T.followingCount)) }
            }
            if (isMe) OutlinedButton(onClick = { nav.push(Screen.EditProfile) }, modifier = Modifier.fillMaxWidth()) { Text(t(T4.editProfile)) }
            if (!isMe) {
                if (p.isFollowing) OutlinedButton(onClick = { onFollow(false) }, modifier = Modifier.fillMaxWidth()) { Text(t(T.unfollow)) }
                else Button(onClick = { onFollow(true) }, modifier = Modifier.fillMaxWidth()) { Text(t(T.follow)) }
                if (p.canMessage) MessageButton(p, Modifier.fillMaxWidth())
            }
        }
      }
    }
}

@Composable
private fun Stat(value: String, label: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
        Text(label, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
    }
}
