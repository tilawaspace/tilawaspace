package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.InstitutionCard
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.UserSummary
import com.tilawaspace.app.data.block
import com.tilawaspace.app.data.deletePost
import com.tilawaspace.app.data.editPost
import com.tilawaspace.app.data.explore
import com.tilawaspace.app.data.followList
import com.tilawaspace.app.data.institutions
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.data.report
import com.tilawaspace.app.data.saved
import com.tilawaspace.app.shareText
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

object T5 {
    val edit = Str("تعديل", "Edit")
    val report = Str("إبلاغ", "Report")
    val block = Str("حظر", "Block")
    val unblock = Str("إلغاء الحظر", "Unblock")
    val blocked = Str("تم الحظر. لن ترى منشوراته ولن يتمكن من مراسلتك.", "Blocked. You won't see their posts and they can't message you.")
    val reported = Str("شكرًا، وصل بلاغك وسيراجعه المشرفون.", "Thanks — the moderators will review your report.")
    val reason = Str("السبب", "Reason")
    val details = Str("تفاصيل (اختياري)", "Details (optional)")
    val copyLink = Str("مشاركة الرابط", "Share link")
    val deleteConfirm = Str("حذف هذا المنشور نهائيًا؟", "Delete this post permanently?")
    val reply = Str("رد", "Reply")
    val replyingTo = Str("الرد على", "Replying to")
    val explorePosts = Str("استكشف المنشورات", "Explore posts")
    val recent = Str("الأحدث", "Recent")
    val popular = Str("الأكثر تفاعلًا", "Popular")
    val teachersOnly = Str("المعلمون فقط", "Teachers only")
    val institutions = Str("المؤسسات القرآنية", "Quran institutions")
    val institutionsHint = Str("مراكز ودور تحفيظ", "Centers and memorization schools")
}

private val REASONS = linkedMapOf(
    "SPAM" to Str("محتوى مزعج", "Spam"), "INAPPROPRIATE" to Str("غير لائق", "Inappropriate"), "HARASSMENT" to Str("إساءة أو تحرش", "Harassment"),
    "MISINFORMATION" to Str("معلومات خاطئة", "Misinformation"), "FAKE_ACCOUNT" to Str("حساب مزيف", "Fake account"),
    "CHILD_SAFETY" to Str("سلامة الأطفال", "Child safety"), "FRAUD" to Str("احتيال", "Fraud"), "OTHER" to Str("أخرى", "Other"),
)

/** Report dialog for a post, comment, member, review, opportunity or message. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ReportDialog(targetType: String, targetId: String, onDone: () -> Unit) {
    val scope = rememberCoroutineScope()
    var reason by remember { mutableStateOf("SPAM") }
    var details by remember { mutableStateOf("") }
    var sent by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = onDone,
        title = { Text(t(T5.report)) },
        text = {
            if (sent) Text(t(T5.reported)) else Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { REASONS.forEach { (k, v) -> FilterChip(reason == k, { reason = k }, label = { Text(t(v)) }) } }
                OutlinedTextField(details, { details = it.take(2000) }, label = { Text(t(T5.details)) }, modifier = Modifier.fillMaxWidth())
                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            }
        },
        confirmButton = {
            if (sent) TextButton(onClick = onDone) { Text("OK") }
            else Button(onClick = { scope.launch { runCatching { AppState.api.report(targetType, targetId, reason, details) }.onSuccess { sent = true }.onFailure { error = it.userMessage() } } }) { Text(t(T3.send)) }
        },
        dismissButton = { if (!sent) TextButton(onClick = onDone) { Text(t(T.cancel)) } },
    )
}

/** ⋮ menu on a post: share, edit / delete (mine) or report. */
@Composable
fun PostMenu(post: Post, content: String, onEdited: (String) -> Unit, onDeleted: () -> Unit) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var open by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var reporting by remember { mutableStateOf(false) }
    val mine = me?.id == post.author.id
    Box {
        IconButton(onClick = { open = true }) { Icon(PhR.DotsThreeVertical, null, tint = Tilawa.colors.muted) }
        DropdownMenu(open, { open = false }) {
            DropdownMenuItem(text = { Text(t(T5.copyLink)) }, onClick = { open = false; shareText("https://tilawaspace.com/p/${post.id}") })
            if (mine) {
                if (post.type != "COMPETITION") DropdownMenuItem(text = { Text(t(T5.edit)) }, onClick = { open = false; editing = true })
                DropdownMenuItem(text = { Text(t(T3.delete), color = Tilawa.colors.danger) }, onClick = { open = false; deleting = true })
            } else {
                DropdownMenuItem(text = { Text(t(T5.report)) }, onClick = { open = false; if (me == null) nav.push(Screen.Login) else reporting = true })
            }
        }
    }
    if (editing) {
        var text by remember { mutableStateOf(content) }
        var error by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { editing = false },
            title = { Text(t(T5.edit)) },
            text = {
                Column {
                    OutlinedTextField(text, { text = it.take(5000) }, modifier = Modifier.fillMaxWidth().heightIn(min = 140.dp))
                    error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(onClick = {
                    scope.launch { runCatching { AppState.api.editPost(post.id, text.trim(), post.visibility) }.onSuccess { onEdited(it.content); editing = false }.onFailure { error = it.userMessage() } }
                }) { Text(t(T.save)) }
            },
            dismissButton = { TextButton(onClick = { editing = false }) { Text(t(T.cancel)) } },
        )
    }
    if (deleting) AlertDialog(
        onDismissRequest = { deleting = false },
        title = { Text(t(T5.deleteConfirm)) },
        confirmButton = { TextButton(onClick = { deleting = false; scope.launch { runCatching { AppState.api.deletePost(post.id) }.onSuccess { onDeleted() } } }) { Text(t(T3.delete), color = Tilawa.colors.danger) } },
        dismissButton = { TextButton(onClick = { deleting = false }) { Text(t(T.cancel)) } },
    )
    if (reporting) ReportDialog("POST", post.id) { reporting = false }
}

/** ⋮ menu on someone's profile: share, report, block. */
@Composable
fun ProfileMenu(userId: String, username: String) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var open by remember { mutableStateOf(false) }
    var reporting by remember { mutableStateOf(false) }
    var confirmBlock by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { open = true }) { Icon(PhR.DotsThreeVertical, null) }
        DropdownMenu(open, { open = false }) {
            DropdownMenuItem(text = { Text(t(T5.copyLink)) }, onClick = { open = false; shareText("https://tilawaspace.com/u/$username") })
            if (me != null && me?.id != userId) {
                DropdownMenuItem(text = { Text(t(T5.report)) }, onClick = { open = false; reporting = true })
                DropdownMenuItem(text = { Text(t(T5.block), color = Tilawa.colors.danger) }, onClick = { open = false; confirmBlock = true })
            }
        }
    }
    if (reporting) ReportDialog("USER", userId) { reporting = false }
    if (confirmBlock) AlertDialog(
        onDismissRequest = { confirmBlock = false },
        title = { Text("${t(T5.block)} \u2066@$username\u2069") },
        text = { Text(t(T5.blocked)) },
        confirmButton = { TextButton(onClick = { confirmBlock = false; scope.launch { runCatching { AppState.api.block(userId, true) }.onSuccess { nav.pop() } } }) { Text(t(T5.block), color = Tilawa.colors.danger) } },
        dismissButton = { TextButton(onClick = { confirmBlock = false }) { Text(t(T.cancel)) } },
    )
}

/** Cover photo strip at the top of a profile. */
@Composable
fun CoverImage(url: String?, modifier: Modifier = Modifier.fillMaxWidth().height(120.dp)) {
    // As on the website: a brand → gold gradient (135°) until the member adds a cover photo.
    Box(
        modifier.clip(RoundedCornerShape(14.dp))
            .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(Tilawa.colors.brand, Tilawa.colors.gold))),
    ) {
        if (url != null) AsyncImage(mediaUrl(url), null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
    }
}

/** Followers / following of a member. */
@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
@Composable
fun FollowListScreen(username: String, kind: String) {
    val nav = nav()
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    var tab by remember { mutableStateOf(kind) }
    val pager = remember(username, tab) { Pager<UserSummary>(scope, { it.id }) { AppState.api.followList(username, tab, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    // Confirm before removing a follower / unfollowing.
    var confirm by remember { mutableStateOf<UserSummary?>(null) }
    var busy by remember { mutableStateOf<String?>(null) }
    confirm?.let { u ->
        val removing = tab == "followers"
        androidx.compose.material3.AlertDialog(
            onDismissRequest = { confirm = null },
            title = { Text(if (removing) (if (ar) "إزالة متابع" else "Remove follower") else (if (ar) "إلغاء المتابعة" else "Unfollow")) },
            text = {
                Text(
                    if (removing) (if (ar) "سيتوقف ${u.displayName} عن متابعتك، ولن يُبلَّغ بذلك." else "${u.displayName} will stop following you. They won't be told.")
                    else (if (ar) "هل تريد إلغاء متابعة ${u.displayName}؟" else "Unfollow ${u.displayName}?"),
                )
            },
            confirmButton = {
                androidx.compose.material3.TextButton(onClick = {
                    confirm = null; busy = u.id
                    scope.launch {
                        runCatching { if (removing) AppState.api.removeFollower(u.id) else AppState.api.follow(u.id, false) }
                            .onSuccess { pager.remove { it.id == u.id } }
                        busy = null
                    }
                }) { Text(if (removing) (if (ar) "إزالة" else "Remove") else (if (ar) "إلغاء المتابعة" else "Unfollow"), color = c.danger) }
            },
            dismissButton = { androidx.compose.material3.TextButton(onClick = { confirm = null }) { Text(if (ar) "تراجع" else "Cancel") } },
        )
    }
    ScreenFrame(title = if (ar) "المتابِعون والمتابَعون" else "Followers & following") { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            androidx.compose.material3.PrimaryTabRow(selectedTabIndex = if (tab == "followers") 0 else 1, containerColor = c.surface) {
                androidx.compose.material3.Tab(tab == "followers", { tab = "followers" }, text = { Text(t(T.followers)) })
                androidx.compose.material3.Tab(tab == "following", { tab = "following" }, text = { Text(t(T.followingCount)) })
            }
            Text(
                if (ar) "هذه القائمة تظهر لك وحدك." else "Only you can see this list.",
                color = c.muted, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            )
            LazyColumn(state = list, modifier = Modifier.fillMaxSize()) {
                items(pager.items, key = { it.id }) { u ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.weight(1f)) { UserRow(u) { nav.push(Screen.Profile(u.username)) } }
                        androidx.compose.material3.OutlinedButton(
                            onClick = { confirm = u }, enabled = busy != u.id,
                            modifier = Modifier.padding(end = 12.dp, start = 4.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                        ) { Text(if (tab == "followers") (if (ar) "إزالة" else "Remove") else (if (ar) "إلغاء المتابعة" else "Unfollow"), style = MaterialTheme.typography.labelMedium) }
                    }
                }
                item {
                    when {
                        pager.loading -> Loading(kind = SkeletonKind.Rows, count = if (pager.items.isEmpty()) 8 else 1)
                        pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                        pager.endReached && pager.items.isEmpty() -> EmptyState(
                            if (tab == "followers") (if (ar) "لا يتابعك أحد بعد." else "No followers yet.") else (if (ar) "لا تتابع أحدًا بعد." else "You don't follow anyone yet."),
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun UserRow(u: UserSummary, onClick: () -> Unit) {
    ListRow(onClick) {
        Avatar(u.displayName, u.avatarUrl, size = 44.dp)
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(u.displayName, fontWeight = FontWeight.SemiBold); if (u.isVerified) VerifiedBadge()
            }
            Text("\u2066@${u.username}\u2069", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
        }
        if (u.isTeacher) Chip(t(T.teacher), gold = true)
    }
}

@Composable
fun SavedScreen() {
    val scope = rememberCoroutineScope()
    val pager = remember { Pager<Post>(scope, { it.id }) { AppState.api.saved(it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    ScreenFrame(title = t(T4.saved)) { padding ->
        LazyColumn(state = list, modifier = Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(pager.items, key = { it.id }) { PostCard(it) }
            item {
                when {
                    pager.loading -> Loading(count = if (pager.items.isEmpty()) 3 else 1)
                    pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T3.noResults))
                }
            }
        }
    }
}

/** All posts with filters (type, surah, teachers only, recent / popular) — the website's Explore page. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ExplorePostsScreen() {
    val scope = rememberCoroutineScope()
    val ar = isAr()
    var sort by remember { mutableStateOf("recent") }
    var type by remember { mutableStateOf<String?>(null) }
    var surah by remember { mutableStateOf<Int?>(null) }
    var teachers by remember { mutableStateOf(false) }
    var surahMenu by remember { mutableStateOf(false) }
    val pager = remember(sort, type, surah, teachers) { Pager<Post>(scope, { it.id }) { AppState.api.explore(sort, type, surah, teachers, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    ScreenFrame(title = t(T5.explorePosts)) { padding ->
        LazyColumn(state = list, modifier = Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(sort == "recent", { sort = "recent" }, label = { Text(t(T5.recent)) })
                        FilterChip(sort == "popular", { sort = "popular" }, label = { Text(t(T5.popular)) })
                        FilterChip(teachers, { teachers = !teachers }, label = { Text(t(T5.teachersOnly)) })
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(type == null, { type = null }, label = { Text(t(T3.all)) })
                        listOf("RECITATION", "COMPETITION", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD", "IMAGE", "AUDIO", "TEXT").forEach { k -> FilterChip(type == k, { type = if (type == k) null else k }, label = { Text(postTypeName(k)) }) }
                    }
                    Box {
                        FilterChip(surah != null, { surahMenu = true }, label = { Text(surah?.let { n -> SURAHS[n - 1].let { if (ar) it.nameAr else it.nameTranslit } } ?: t(T.selectSurah)) })
                        DropdownMenu(surahMenu, { surahMenu = false }, modifier = Modifier.heightIn(max = 400.dp)) {
                            DropdownMenuItem(text = { Text(t(T3.all)) }, onClick = { surah = null; surahMenu = false })
                            SURAHS.forEach { s -> DropdownMenuItem(text = { Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}") }, onClick = { surah = s.number; surahMenu = false }) }
                        }
                    }
                }
            }
            items(pager.items, key = { it.id }) { PostCard(it) }
            item {
                when {
                    pager.loading -> Loading(count = if (pager.items.isEmpty()) 3 else 1)
                    pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T3.noResults))
                }
            }
        }
    }
}

@Composable
fun InstitutionsScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var q by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }
    LaunchedEffect(q) { delay(400); query = q.trim() }
    val pager = remember(query) { Pager<InstitutionCard>(scope, { it.id }) { AppState.api.institutions(query, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    ScreenFrame(title = t(T5.institutions)) { padding ->
        LazyColumn(state = list, modifier = Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item { SearchField(q, { q = it }, t(T3.search)) }
            items(pager.items, key = { it.id }) { i ->
                Card(Modifier.clickable { nav.push(Screen.Profile(i.username)) }) {
                    ListRow(null) {
                        Avatar(i.displayName, i.avatarUrl, size = 48.dp)
                        Column(Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) { Text(i.displayName, fontWeight = FontWeight.Bold); if (i.isVerified) VerifiedBadge() }
                            listOfNotNull(i.city, i.country).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                            i.bio?.takeIf { it.isNotBlank() }?.let { Text(it, maxLines = 2, style = MaterialTheme.typography.bodySmall) }
                        }
                        i.rating.average?.let { Text("★ $it", color = Tilawa.colors.gold, fontWeight = FontWeight.Bold) }
                    }
                }
            }
            item {
                when {
                    pager.loading -> Loading(kind = SkeletonKind.Rows, count = if (pager.items.isEmpty()) 6 else 1)
                    pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T3.noResults))
                }
            }
        }
    }
}
