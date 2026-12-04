package com.tilawaspace.app.ui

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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AccountBalance
import androidx.compose.material.icons.outlined.Bookmarks
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material.icons.outlined.Calculate
import androidx.compose.material.icons.outlined.ContactSupport
import androidx.compose.material.icons.outlined.ChildCare
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Event
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.School
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Work
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Opportunity
import com.tilawaspace.app.data.SearchResult
import com.tilawaspace.app.data.TeacherCard
import com.tilawaspace.app.data.body
import com.tilawaspace.app.data.createOpportunity
import com.tilawaspace.app.data.deleteOpportunity
import com.tilawaspace.app.data.opportunities
import com.tilawaspace.app.data.opportunity
import com.tilawaspace.app.data.search
import com.tilawaspace.app.data.teachers
import com.tilawaspace.app.shareText
import com.tilawaspace.app.util.localDate
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class HubItem(val icon: ImageVector, val title: Str, val hint: Str?, val screen: Screen, val needsLogin: Boolean = true)

/** Everything beyond the bottom tabs: teachers, opportunities, messages, review, kids, workspace… */
@Composable
fun HubScreen() {
    val nav = nav()
    val me by AppState.me.collectAsState()
    val items = buildList {
        add(HubItem(Icons.Outlined.Search, T3.search, null, Screen.Search, needsLogin = false))
        add(HubItem(Icons.Outlined.School, T3.teachers, T3.teachersHint, Screen.Teachers, needsLogin = false))
        add(HubItem(Icons.Outlined.Explore, T5.explorePosts, null, Screen.ExplorePosts, needsLogin = false))
        add(HubItem(Icons.Outlined.Event, T3.opportunities, T3.opportunitiesHint, Screen.Opportunities, needsLogin = false))
        add(HubItem(Icons.Outlined.AccountBalance, T5.institutions, T5.institutionsHint, Screen.Institutions, needsLogin = false))
        add(HubItem(Icons.Outlined.Email, T3.messages, null, Screen.Inbox))
        add(HubItem(Icons.Outlined.Mic, T3.review, T3.reviewHint, Screen.Review))
        add(HubItem(Icons.AutoMirrored.Outlined.MenuBook, T3.myLearning, T3.myLearningHint, Screen.Learning))
        add(HubItem(Icons.Outlined.ChildCare, T3.kids, T3.kidsHint, Screen.Kids))
        if (me?.isTeacher == true) add(HubItem(Icons.Outlined.Work, T3.workspace, T3.workspaceHint, Screen.Workspace))
        add(HubItem(Icons.Outlined.Bookmarks, T4.saved, null, Screen.Saved))
        add(HubItem(Icons.Outlined.AutoAwesome, T6.aiTitle, null, Screen.AiTasmee, needsLogin = false))
        add(HubItem(Icons.Outlined.WbSunny, T6.azkar, null, Screen.Azkar, needsLogin = false))
        add(HubItem(Icons.Outlined.Calculate, Str("حاسبة الزكاة", "Zakat calculator"), Str("المال والذهب والتجارة والزروع والأنعام والفطر", "Money, gold, trade, crops, livestock, fitr"), Screen.Zakat, needsLogin = false))
        add(HubItem(Icons.Outlined.Explore, T.qibla, null, Screen.Qibla, needsLogin = false))
        add(HubItem(Icons.Outlined.ContactSupport, T4.contactUs, null, Screen.Contact, needsLogin = false))
        add(HubItem(Icons.Outlined.Settings, T.settings, null, Screen.Settings, needsLogin = false))
    }
    ScreenFrame(title = t(T3.explore)) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            // The admin panel (moderation, users, push campaigns…) is a desktop-sized tool on the website.
            if (me?.role == "ADMIN" || me?.role == "MODERATOR") item {
                Button(onClick = { com.tilawaspace.app.openUrl("https://tilawaspace.com/admin") }, modifier = Modifier.fillMaxWidth()) {
                    Text(if (isAr()) "لوحة الإدارة (على الموقع)" else "Admin panel (website)")
                }
            }
            items(items) { it ->
                Surface(
                    shape = RoundedCornerShape(16.dp), color = Tilawa.colors.surface,
                    modifier = Modifier.fillMaxWidth().clickable { if (it.needsLogin && me == null) nav.push(Screen.Login) else nav.push(it.screen) },
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Surface(shape = RoundedCornerShape(12.dp), color = Tilawa.colors.brandSoft) {
                            Icon(it.icon, null, tint = Tilawa.colors.brand, modifier = Modifier.padding(10.dp).size(24.dp))
                        }
                        Column(Modifier.weight(1f)) {
                            Text(t(it.title), fontWeight = FontWeight.SemiBold)
                            it.hint?.let { h -> Text(t(h), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                        }
                    }
                }
            }
        }
    }
}

/** Search people, posts, opportunities and surahs (results as you type). */
@Composable
fun SearchScreen() {
    val nav = nav()
    val ar = isAr()
    var q by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<SearchResult?>(null) }
    var loading by remember { mutableStateOf(false) }
    LaunchedEffect(q) {
        val query = q.trim()
        if (query.isEmpty()) { result = null; return@LaunchedEffect }
        delay(350) // wait until typing pauses
        loading = true
        result = runCatching { AppState.api.search(query) }.getOrNull()
        loading = false
    }
    ScreenFrame(title = t(T3.search)) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(padding).imePadding(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                OutlinedTextField(
                    q, { q = it }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(50),
                    leadingIcon = { Icon(Icons.Outlined.Search, null) },
                    trailingIcon = { if (q.isNotEmpty()) IconButton(onClick = { q = "" }) { Icon(Icons.Outlined.Close, null) } },
                    placeholder = { Text(t(T3.searchHint)) },
                )
            }
            val r = result
            if (loading && r == null) item { Loading(kind = SkeletonKind.Rows, count = 6) }
            if (r != null) {
                if (r.users.isEmpty() && r.posts.isEmpty() && r.opportunities.isEmpty() && r.surahs.isEmpty()) item { EmptyState(t(T3.noResults)) }
                if (r.surahs.isNotEmpty()) {
                    item { SectionTitle(t(T.quran)) }
                    items(r.surahs, key = { "s${it.number}" }) { s ->
                        Card(Modifier.clickable { nav.push(Screen.Surah(s.number, 1)) }) {
                            ListRow(null) {
                                Icon(Icons.AutoMirrored.Outlined.MenuBook, null, tint = Tilawa.colors.brand)
                                Text(if (ar) "سورة ${s.nameAr}" else s.nameTranslit, Modifier.weight(1f))
                                Text("${s.ayahs} ${t(T.ayahCount)}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
                if (r.users.isNotEmpty()) {
                    item { SectionTitle(t(T3.people)) }
                    items(r.users, key = { "u${it.id}" }) { u ->
                        Card(Modifier.clickable { nav.push(Screen.Profile(u.username)) }) {
                            ListRow(null) {
                                Avatar(u.displayName, u.avatarUrl, size = 40.dp)
                                Column(Modifier.weight(1f)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(u.displayName, fontWeight = FontWeight.SemiBold); if (u.isVerified) VerifiedBadge()
                                    }
                                    Text("@${u.username}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                                }
                                if (u.isTeacher) Chip(t(T.teacher), gold = true)
                            }
                        }
                    }
                }
                if (r.opportunities.isNotEmpty()) {
                    item { SectionTitle(t(T3.opportunities)) }
                    items(r.opportunities, key = { "o${it.id}" }) { OpportunityCard(it) }
                }
                if (r.posts.isNotEmpty()) {
                    item { SectionTitle(t(T.posts)) }
                    items(r.posts, key = { "p${it.id}" }) { PostCard(it) }
                }
            }
        }
    }
}

// ── Teachers ──

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TeachersScreen() {
    val scope = rememberCoroutineScope()
    var q by remember { mutableStateOf("") }
    var spec by remember { mutableStateOf<String?>(null) }
    var mode by remember { mutableStateOf<String?>(null) }
    var freeOnly by remember { mutableStateOf(false) }
    var query by remember { mutableStateOf("") }
    LaunchedEffect(q) { delay(400); query = q.trim() }
    val key = listOf(query, spec, mode, freeOnly)
    val pager = remember(key) { Pager<TeacherCard>(scope, { it.id }) { AppState.api.teachers(query, spec, mode, if (freeOnly) true else null, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    ScreenFrame(title = t(T3.teachers)) { padding ->
        LazyColumn(state = list, modifier = Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        q, { q = it }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(50),
                        leadingIcon = { Icon(Icons.Outlined.Search, null) }, placeholder = { Text(t(T3.teachersHint)) },
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        SPECIALIZATIONS.forEach { (k, v) -> FilterChip(spec == k, { spec = if (spec == k) null else k }, label = { Text(t(v)) }) }
                    }
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        MODES.forEach { (k, v) -> FilterChip(mode == k, { mode = if (mode == k) null else k }, label = { Text(t(v)) }) }
                        FilterChip(freeOnly, { freeOnly = !freeOnly }, label = { Text(t(T3.free)) })
                    }
                }
            }
            items(pager.items, key = { it.id }) { TeacherRow(it) }
            item {
                when {
                    pager.loading -> Loading(kind = SkeletonKind.Block, count = if (pager.items.isEmpty()) 4 else 1)
                    pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                    pager.endReached && pager.items.isEmpty() -> EmptyState(t(T3.noResults))
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TeacherRow(tc: TeacherCard) {
    val nav = nav()
    val tp = tc.teacherProfile
    Card(Modifier.clickable { nav.push(Screen.Profile(tc.username)) }) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Avatar(tc.displayName, tc.avatarUrl, size = 52.dp)
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(tc.displayName, fontWeight = FontWeight.Bold); if (tc.isVerified || tp?.isVerified == true) VerifiedBadge()
                    }
                    tp?.headline?.takeIf { it.isNotBlank() }?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall, maxLines = 2) }
                    listOfNotNull(tc.city, tc.country).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                }
                tc.rating.average?.let {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("★ $it", color = Tilawa.colors.gold, fontWeight = FontWeight.Bold)
                        Text("(${tc.rating.count})", color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
            if (tp != null) FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                tp.specializations.forEach { Pill(label(SPECIALIZATIONS, it)) }
                tp.teachingModes.forEach { Pill(label(MODES, it), Tilawa.colors.muted, Tilawa.colors.surface2) }
                if (tp.isFree) Pill(t(T3.free), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                else if (tp.priceMin != null) Pill("${tp.priceMin}${tp.priceMax?.let { "–$it" } ?: ""} ${tp.currency ?: ""}".trim(), Tilawa.colors.gold, Tilawa.colors.goldSoft)
            }
        }
    }
}

// ── Opportunities ──

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OpportunitiesScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var type by remember { mutableStateOf<String?>(null) }
    var q by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }
    LaunchedEffect(q) { delay(400); query = q.trim() }
    val pager = remember(type, query) { Pager<Opportunity>(scope, { it.id }) { AppState.api.opportunities(query, type, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)
    val canPublish = me?.isTeacher == true || me?.accountType == "INSTITUTION"
    ScreenFrame(title = t(T3.opportunities)) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            LazyColumn(state = list, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 90.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(q, { q = it }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(50), leadingIcon = { Icon(Icons.Outlined.Search, null) }, placeholder = { Text(t(T3.searchHint)) })
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            FilterChip(type == null, { type = null }, label = { Text(t(T3.all)) })
                            OPP_TYPES.forEach { (k, v) -> FilterChip(type == k, { type = if (type == k) null else k }, label = { Text(t(v)) }) }
                        }
                    }
                }
                items(pager.items, key = { it.id }) { OpportunityCard(it) }
                item {
                    when {
                        pager.loading -> Loading(count = if (pager.items.isEmpty()) 3 else 1)
                        pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                        pager.endReached && pager.items.isEmpty() -> EmptyState(t(T3.noResults))
                    }
                }
            }
            if (canPublish) FloatingActionButton(
                onClick = { nav.push(Screen.NewOpportunity) }, containerColor = Tilawa.colors.brand,
                modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp),
            ) { Icon(Icons.Outlined.Add, t(T3.newOpportunity), tint = androidx.compose.ui.graphics.Color.White) }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OpportunityCard(o: Opportunity) {
    val nav = nav()
    Card(Modifier.clickable { nav.push(Screen.OpportunityDetail(o.id)) }) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Pill(label(OPP_TYPES, o.type))
                if (o.isFree) Pill(t(T3.free), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                if (o.isOnline) Pill(t(T3.online), Tilawa.colors.muted, Tilawa.colors.surface2)
            }
            Text(o.title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            Text(o.description, maxLines = 3, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodyMedium)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Avatar(o.author.displayName, o.author.avatarUrl, size = 24.dp)
                Text(o.author.displayName, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                listOfNotNull(o.city, o.country).takeIf { it.isNotEmpty() }?.let { Text(it.joinToString(" · "), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OpportunityDetailScreen(id: String) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    val st = rememberLoad(id) { AppState.api.opportunity(id) }
    ScreenFrame(title = t(T3.opportunities)) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { o ->
            Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Pill(label(OPP_TYPES, o.type))
                    if (o.isFree) Pill(t(T3.free), Tilawa.colors.gold, Tilawa.colors.goldSoft)
                    if (o.isOnline) Pill(t(T3.online), Tilawa.colors.muted, Tilawa.colors.surface2)
                }
                Text(o.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Card(Modifier.clickable { nav.push(Screen.Profile(o.author.username)) }) {
                    ListRow(null) {
                        Avatar(o.author.displayName, o.author.avatarUrl, size = 40.dp)
                        Column(Modifier.weight(1f)) {
                            Text(o.author.displayName, fontWeight = FontWeight.SemiBold)
                            Text("@${o.author.username}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
                Text(o.description, style = MaterialTheme.typography.bodyLarge)
                listOfNotNull(o.city, o.country).takeIf { it.isNotEmpty() }?.let { Labeled(t(T3.city)) { Text(it.joinToString(" · ")) } }
                o.startsAt?.let { Labeled(t(T3.date)) { Text(localDate(it)) } }
                o.contactInfo?.takeIf { it.isNotBlank() }?.let { Labeled(t(T3.contact)) { Text(it) } }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (me != null && me?.id != o.author.id) Button(onClick = { openChat(scope, nav, o.author.id) }) { Text(t(T3.message)) }
                    TextButton(onClick = { shareText("${o.title}\nhttps://tilawaspace.com/opportunities/${o.id}") }) { Text(t(T.share)) }
                    if (me?.id == o.author.id) TextButton(onClick = { scope.launch { runCatching { AppState.api.deleteOpportunity(o.id) }.onSuccess { nav.pop() } } }) {
                        Text(t(T3.delete), color = Tilawa.colors.danger)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NewOpportunityScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var type by remember { mutableStateOf("FREE_CLASS") }
    var title by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    var free by remember { mutableStateOf(true) }
    var online by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    ScreenFrame(title = t(T3.newOpportunity)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) { OPP_TYPES.forEach { (k, v) -> FilterChip(type == k, { type = k }, label = { Text(t(v)) }) } }
            OutlinedTextField(title, { title = it.take(160) }, label = { Text(t(T3.title)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(desc, { desc = it.take(5000) }, label = { Text(t(T3.description)) }, modifier = Modifier.fillMaxWidth().heightIn(min = 140.dp))
            OutlinedTextField(city, { city = it.take(80) }, label = { Text(t(T3.city)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(contact, { contact = it.take(500) }, label = { Text(t(T3.contact)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T3.free), Modifier.weight(1f)); AppSwitch(free, { free = it }) }
            Row(verticalAlignment = Alignment.CenterVertically) { Text(t(T3.online), Modifier.weight(1f)); AppSwitch(online, { online = it }) }
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                enabled = !busy && title.trim().length >= 3 && desc.isNotBlank(), modifier = Modifier.fillMaxWidth(),
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        runCatching {
                            AppState.api.createOpportunity(body(
                                "type" to type, "title" to title.trim(), "description" to desc.trim(), "isFree" to free, "isOnline" to online,
                                "city" to city.trim().ifBlank { null }, "contactInfo" to contact.trim().ifBlank { null },
                            ))
                        }.onSuccess { nav.replace(Screen.OpportunityDetail(it.id)) }.onFailure { error = it.message }
                        busy = false
                    }
                },
            ) { Text(t(T.publish)) }
            Spacer(Modifier.size(8.dp))
        }
    }
}

