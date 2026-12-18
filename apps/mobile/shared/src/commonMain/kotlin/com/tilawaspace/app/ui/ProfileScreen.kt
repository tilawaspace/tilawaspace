package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.ui.draw.drawBehind
import androidx.compose.foundation.background
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.border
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
import androidx.compose.material3.Surface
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
    // Shown at once from the phone (header and latest posts), then refreshed quietly from the server.
    var profile by remember(username) { mutableStateOf(com.tilawaspace.app.data.ProfileCache.profile(username)) }
    var error by remember(username) { mutableStateOf<String?>(null) }
    val pager = remember(username) {
        Pager<Post>(
            scope, { it.id },
            initial = com.tilawaspace.app.data.ProfileCache.posts(username),
            onFirstPage = { com.tilawaspace.app.data.ProfileCache.savePosts(username, it) },
        ) { AppState.api.userPosts(username, it) }
    }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    suspend fun load() {
        error = null
        try {
            val p = AppState.api.profile(username)
            profile = p
            com.tilawaspace.app.data.ProfileCache.saveProfile(username, p)
        } catch (e: kotlinx.coroutines.CancellationException) {
            throw e
        } catch (e: Exception) {
            // With a saved copy on screen, a failed refresh stays quiet; with nothing to show, say why.
            if (profile == null) error = e.userMessage()
        }
    }
    LaunchedEffect(username) { load() }
    // Back on the screen later (or the network returns): refresh again, without a loading state.
    LaunchedEffect(username) {
        com.tilawaspace.app.Network.online.collect { online -> if (online && error != null) load() }
    }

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
                    pager.endReached && pager.items.isEmpty() && profile?.postsLocked == true ->
                        EmptyState(if (isAr()) "🔒 هذا الحساب خاص — تابِعه لرؤية منشوراته." else "🔒 This account is private — follow it to see its posts.")
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T.emptyFeed))
                }
            }
        }
    }
    if (asTab) {
        ScreenFrame(title = t(T.profile), actions = {
            IconButton(onClick = { nav.push(Screen.Hub) }) { Icon(PhR.DotsNine, t(T3.explore)) }
            IconButton(onClick = { nav.push(Screen.Settings) }) { Icon(PhR.Gear, t(T.settings)) }
        }) { inner ->
            body(PaddingValues(top = inner.calculateTopPadding(), bottom = contentPadding.calculateBottomPadding()))
        }
    } else {
        // The ⋮ menu (share, report, block…) sits in the top bar, not on the cover.
        ScreenFrame(title = profile?.displayName ?: "", actions = {
            profile?.takeIf { it.username != me?.username }?.let { ProfileMenu(it.id, it.username) }
        }) { body(it) }
    }
}

/** Profile header laid out like the website: gradient/photo cover, a card overlapping it, the avatar at the start with the actions beside it. */
@Composable
private fun Header(p: Profile, isMe: Boolean, onFollow: (Boolean) -> Unit) {
    val nav = nav()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    var chatError by remember { mutableStateOf<String?>(null) }
    val shape = RoundedCornerShape(14.dp)
    Box(Modifier.fillMaxWidth()) {
        CoverImage(p.coverUrl)
        // Not a clipped Card: the avatar sticks out over the cover.
        Column(
            // The outline is drawn behind the content: the avatar that sticks out above the card stays on top of it
            // (a .border() is drawn over the content and showed as a line across the avatar).
            Modifier.fillMaxWidth().padding(top = 80.dp).background(c.surface, shape)
                .drawBehind { drawRoundRect(c.border, cornerRadius = androidx.compose.ui.geometry.CornerRadius(14.dp.toPx()), style = androidx.compose.ui.graphics.drawscope.Stroke(1.dp.toPx())) }
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Bottom) {
                // 88 dp avatar (with its 4 dp ring), 50 dp of it above the card.
                Box(Modifier.height(38.dp), contentAlignment = Alignment.BottomStart) {
                    Box(
                        Modifier.wrapContentHeight(Alignment.Bottom, unbounded = true)
                            .shadow(4.dp, CircleShape).background(c.surface, CircleShape).padding(4.dp),
                    ) { Avatar(p.displayName, p.avatarUrl, size = 80.dp) }
                }
                Spacer(Modifier.weight(1f))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    val small = Modifier.heightIn(min = 36.dp)
                    val pad = PaddingValues(horizontal = 14.dp, vertical = 0.dp)
                    if (isMe) {
                        OutlinedButton(onClick = { nav.push(Screen.EditProfile) }, modifier = small, contentPadding = pad) { Text(t(T4.editProfile)) }
                    } else {
                        if (p.isFollowing) OutlinedButton(onClick = { onFollow(false) }, modifier = small, contentPadding = pad) { Text(t(T.unfollow)) }
                        else Button(onClick = { onFollow(true) }, modifier = small, contentPadding = pad) { Text(t(T.follow)) }
                        if (p.canMessage) OutlinedButton(onClick = { openChat(scope, nav, p.id) { chatError = it } }, modifier = small, contentPadding = pad) {
                            Icon(PhR.ChatCircle, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text(t(T3.message))
                        }
                    }
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(p.displayName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    if (p.isVerified) VerifiedBadge(20.dp)
                    if (p.isTeacher) Chip(t(T.teacher), gold = true)
                    if (p.accountType == "INSTITUTION") Chip(t(T.institution))
                }
                val place = listOfNotNull(p.city, p.country).filter { it.isNotBlank() }.joinToString("، ")
                Text("⁦@${p.username}⁩" + (if (place.isNotEmpty()) "  ·  $place" else ""), color = c.muted, style = MaterialTheme.typography.bodyMedium)
                p.teacherProfile?.headline?.takeIf { p.isTeacher && it.isNotBlank() }?.let { Text(it, fontWeight = FontWeight.SemiBold) }
                p.bio?.takeIf { it.isNotBlank() }?.let { Text(it, Modifier.padding(top = 4.dp)) }
                listOfNotNull(p.contactEmail, p.contactPhone).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = c.muted, style = MaterialTheme.typography.bodySmall) }
                chatError?.let { Text(it, color = c.danger, style = MaterialTheme.typography.bodySmall) }
            }
            // Stats in a bordered strip with dividers, as on the website.
            val sm = RoundedCornerShape(9.dp)
            Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).clip(sm).border(1.dp, c.border, sm)) {
                Stat(compact(p.stats.posts), t(T.posts), Modifier.weight(1f))
                Box(Modifier.width(1.dp).fillMaxHeight().background(c.border))
                // Who follows whom is private: only your own lists open (others see the counts).
                val own = AppState.me.collectAsState().value?.username.equals(p.username, ignoreCase = true)
                Stat(compact(p.stats.followers), t(T.followers), Modifier.weight(1f).then(if (own) Modifier.clickable { nav.push(Screen.FollowList(p.username, "followers")) } else Modifier))
                Box(Modifier.width(1.dp).fillMaxHeight().background(c.border))
                Stat(compact(p.stats.following), t(T.followingCount), Modifier.weight(1f).then(if (own) Modifier.clickable { nav.push(Screen.FollowList(p.username, "following")) } else Modifier))
            }
            // Private to the owner: their adhan recordings (only shown on their own profile).
            if (isMe) Surface(
                shape = RoundedCornerShape(12.dp), color = c.brandSoft,
                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { nav.push(Screen.MyAdhan) },
            ) {
                Row(Modifier.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(PhR.Microphone, null, Modifier.size(20.dp), tint = c.brand)
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text(if (LocalLang.current == "ar") "أذاني بصوتي" else "My adhan", fontWeight = FontWeight.SemiBold, color = c.brand)
                        Text(if (LocalLang.current == "ar") "تسجيلاتك خاصة بك 🔒 — سجّل، استخدم، أو شارك" else "Private to you 🔒 — record, use or share", color = c.muted, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            p.reputation?.takeIf { it.score > 0 }?.let { r ->
                Text(
                    (if (LocalLang.current == "ar") "التقييم ${r.score}/100" else "Rating ${r.score}/100") + (r.recitation.communityAverage?.let { " · ★ $it" } ?: ""),
                    color = c.gold, style = MaterialTheme.typography.bodySmall, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center,
                )
            }
        }
    }
}

@Composable
private fun Stat(value: String, label: String, modifier: Modifier = Modifier) {
    Column(modifier.padding(vertical = 10.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
        Text(label, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall, maxLines = 1)
    }
}
