package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.ui.unit.dp
import com.tilawaspace.shared.res.logo
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.fillMaxHeight
import com.tilawaspace.app.data.sharedAudio
import com.tilawaspace.app.data.NowPlaying
import com.tilawaspace.app.data.Realtime
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.IconButton
import androidx.compose.material.icons.outlined.Apps
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Search
import com.tilawaspace.app.data.messageUnread
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.QuranPlayer
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class Tab(val label: Str, val icon: ImageVector, val selectedIcon: ImageVector)

/** Bottom navigation: Home · Quran · Post · Prayer · Profile (notifications: bell on Home). */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen() {
    val nav = nav()
    val me by AppState.me.collectAsState()
    var tab by rememberSaveable { mutableIntStateOf(nav.startTab) }
    var unread by remember { mutableIntStateOf(0) }
    // Cleared at once when the notifications are opened.
    val badge by NotifBadge.count.collectAsState()
    LaunchedEffect(badge) { unread = badge }
    var feedKey by remember { mutableIntStateOf(0) }
    val feedList = androidx.compose.runtime.key(feedKey) { androidx.compose.foundation.lazy.rememberLazyListState() }
    var feedRefresh by remember { mutableIntStateOf(0) }
    val feedScrolled = feedList.firstVisibleItemIndex > 0 || feedList.firstVisibleItemScrollOffset > 0
    // System back: other tab → Home; Home scrolled down → top + refresh; Home at the top → leave the app.
    com.tilawaspace.app.PlatformBackHandler(enabled = !nav.canGoBack && (tab != 0 || feedScrolled)) {
        if (tab != 0) tab = 0 else feedRefresh++
    }
    val scope = rememberCoroutineScope()
    var unreadMsgs by remember { mutableIntStateOf(0) }
    fun refreshUnread() {
        if (me != null) scope.launch {
            runCatching { AppState.api.unreadCount() }.onSuccess { unread = it; NotifBadge.count.value = it }
            runCatching { AppState.api.messageUnread() }.onSuccess { unreadMsgs = it.inbox + it.requests }
        }
    }
    LaunchedEffect(me?.id) {
        while (me != null) { refreshUnread(); delay(60_000) }
    }
    // Live: badges change the moment a notification or message arrives.
    LaunchedEffect(me?.id) { Realtime.events.collect { if (it.type == "notification" || it.type == "message" || it.type == "read") refreshUnread() } }

    val tabs = listOf(
        Tab(T.home, PhR.House, PhF.House),
        Tab(T.quran, PhR.BookOpenText, PhF.BookOpenText),
        Tab(T.newPost, PhR.PlusCircle, PhF.PlusCircle),
        Tab(T.prayer, PhR.Mosque, PhF.Mosque),
        Tab(T.profile, PhR.User, PhF.User),
    )
    val quranNow by QuranPlayer.current.collectAsState()
    val quranPlaying by QuranPlayer.playing.collectAsState()
    val quranFailed by QuranPlayer.failed.collectAsState()
    val quranMissing by QuranPlayer.offlineMissing.collectAsState()
    // Signed out while on "Profile" (logout, deleted account, expired session): back to Home, never a blank tab.
    LaunchedEffect(me == null) { if (me == null && tab == 4) tab = 0 }
    val onTab: (Int) -> Unit = { i ->
        when {
            i == 2 -> if (me == null) nav.push(Screen.Login) else nav.push(Screen.Compose)
            i == 4 && me == null -> nav.push(Screen.Login)
            i == 0 && tab == 0 -> feedKey++ // tap Home again: back to the top, fresh
            else -> tab = i
        }
    }
    // Large screens (tablets, unfolded foldables, wide split-screen windows): a navigation rail on the side
    // instead of the bottom bar, and the content kept to a readable width. Recomputed live on fold/resize.
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize()) {
    val wide = maxWidth >= 600.dp
    androidx.compose.foundation.layout.Row(Modifier.fillMaxSize()) {
    if (wide) androidx.compose.material3.NavigationRail(
        containerColor = Tilawa.colors.surface,
        header = {
            androidx.compose.foundation.Image(
                org.jetbrains.compose.resources.painterResource(com.tilawaspace.shared.res.Res.drawable.logo), null,
                Modifier.padding(top = 12.dp, bottom = 8.dp).size(40.dp),
            )
        },
        modifier = Modifier.fillMaxHeight(),
    ) {
        androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
        tabs.forEachIndexed { i, tb ->
            androidx.compose.material3.NavigationRailItem(
                selected = tab == i, onClick = { onTab(i) },
                icon = { Icon(if (tab == i) tb.selectedIcon else tb.icon, null) },
                label = { Text(t(tb.label), maxLines = 1) },
                colors = androidx.compose.material3.NavigationRailItemDefaults.colors(selectedIconColor = Tilawa.colors.brand, selectedTextColor = Tilawa.colors.brand, indicatorColor = Tilawa.colors.brandSoft),
            )
        }
        androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
    }
    Box(Modifier.weight(1f).fillMaxHeight()) {
    Scaffold(
        containerColor = Tilawa.colors.bg,
        topBar = {
            if (tab != 4) TopAppBar(
                title = {
                    Text(
                        when (tab) { 1 -> t(T.quran); 3 -> t(T.prayerTimes); else -> t(T.appName) },
                        fontWeight = FontWeight.Bold, color = Tilawa.colors.brand,
                    )
                },
                actions = {
                    if (tab == 0) IconButton(onClick = { nav.push(Screen.Search) }) { Icon(PhR.MagnifyingGlass, t(T3.search)) }
                    if (tab == 0) IconButton(onClick = { if (me == null) nav.push(Screen.Login) else nav.push(Screen.Inbox) }) {
                        if (unreadMsgs > 0) BadgedBox(badge = { CountBadge(unreadMsgs) }) { Icon(PhR.ChatsCircle, t(T3.messages)) }
                        else Icon(PhR.ChatsCircle, t(T3.messages))
                    }
                    if (tab == 0) IconButton(onClick = { if (me == null) nav.push(Screen.Login) else { NotifBadge.clear(); nav.push(Screen.Notifications) } }) {
                        if (unread > 0) BadgedBox(badge = { CountBadge(unread) }) {
                            Icon(PhR.Bell, t(T.notifications))
                        } else Icon(PhR.Bell, t(T.notifications))
                    }
                    if (tab == 3) IconButton(onClick = { nav.push(Screen.Qibla) }) { Icon(PhR.Compass, t(T.qibla)) }
                    IconButton(onClick = { nav.push(Screen.Hub) }) { Icon(PhR.DotsNine, t(T3.explore)) }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Tilawa.colors.surface),
            )
        },
        bottomBar = {
          // Without the bottom bar (wide screens) the mini players keep clear of the system navigation bar.
          Column(if (wide) Modifier.navigationBarsPadding() else Modifier) {
            // Post audio scrolled off screen → sticky mini player (it takes the place of the Quran bar).
            val loadedUrl by sharedAudio.loadedUrl.collectAsState()
            val onScreen by NowPlaying.visible.collectAsState()
            val postTitle by NowPlaying.title.collectAsState()
            val nowUrl by sharedAudio.playingUrl.collectAsState()
            // Another audio (a post, a message) took over the player: the Quran is no longer playing.
            LaunchedEffect(nowUrl) { QuranPlayer.syncWith(nowUrl) }
            val postUrl = loadedUrl?.takeIf { it != QuranPlayer.url }
            val postPlaying = postUrl != null && nowUrl == postUrl
            // A post playing: its own bar when its card is off screen, never the Quran bar (wrong title and
            // buttons). Once it is paused or over, the Quran bar comes back, paused, to carry on from there.
            if (postUrl != null && postUrl !in onScreen) PostAudioBar(postUrl, postTitle)
            else if (!postPlaying) quranNow?.let { c ->
                PlayerBar(c.surah, if (c.basmala) 0 else c.ayah, quranPlaying, quranFailed, insetBottom = false, offlineMissing = quranMissing) {
                    nav.push(Screen.Surah(c.surah, if (c.basmala) 1 else c.ayah))
                }
            }
            if (!wide) NavigationBar(containerColor = Tilawa.colors.surface) {
                tabs.forEachIndexed { i, tb ->
                    NavigationBarItem(
                        selected = tab == i,
                        onClick = { onTab(i) },
                        icon = { Icon(if (tab == i) tb.selectedIcon else tb.icon, null) },
                        label = { Text(t(tb.label), maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(selectedIconColor = Tilawa.colors.brand, selectedTextColor = Tilawa.colors.brand, indicatorColor = Tilawa.colors.brandSoft),
                    )
                }
            }
          }
        },
    ) { padding ->
        AdaptiveWidth {
            when (tab) {
                0 -> androidx.compose.runtime.key(feedKey) { FeedScreen(padding, feedList, feedRefresh) }
                1 -> QuranScreen(padding)
                3 -> PrayerScreen(padding)
                4 -> if (me != null) ProfileScreen(me!!.username, asTab = true, contentPadding = padding)
                     else androidx.compose.foundation.layout.Box(androidx.compose.ui.Modifier.padding(padding)) {
                         EmptyState(t(Str("سجّل الدخول لعرض حسابك ومنشوراتك.", "Sign in to see your profile and posts."))) {
                             Column(horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally, verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(8.dp)) {
                                 androidx.compose.material3.Button(onClick = { nav.push(Screen.Login) }) { Text(t(T.login)) }
                                 androidx.compose.material3.OutlinedButton(onClick = { nav.push(Screen.Register) }) { Text(t(T.register)) }
                             }
                         }
                     }
            }
        }
    }
    }
    }
    }
}
