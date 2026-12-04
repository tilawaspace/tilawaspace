package com.tilawaspace.app.ui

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
            runCatching { AppState.api.unreadCount() }.onSuccess { unread = it }
            runCatching { AppState.api.messageUnread() }.onSuccess { unreadMsgs = it.inbox + it.requests }
        }
    }
    LaunchedEffect(me?.id) {
        while (me != null) { refreshUnread(); delay(60_000) }
    }
    // Live: badges change the moment a notification or message arrives.
    LaunchedEffect(me?.id) { Realtime.events.collect { if (it.type == "notification" || it.type == "message" || it.type == "read") refreshUnread() } }

    val tabs = listOf(
        Tab(T.home, Icons.Outlined.Home, Icons.Filled.Home),
        Tab(T.quran, Icons.AutoMirrored.Outlined.MenuBook, Icons.AutoMirrored.Filled.MenuBook),
        Tab(T.newPost, Icons.Outlined.AddCircleOutline, Icons.Filled.AddCircle),
        Tab(T.prayer, Icons.Outlined.Schedule, Icons.Filled.Schedule),
        Tab(T.profile, Icons.Outlined.Person, Icons.Filled.Person),
    )
    val quranNow by QuranPlayer.current.collectAsState()
    val quranPlaying by QuranPlayer.playing.collectAsState()
    val quranFailed by QuranPlayer.failed.collectAsState()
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
                    if (tab == 0) IconButton(onClick = { nav.push(Screen.Search) }) { Icon(Icons.Outlined.Search, t(T3.search)) }
                    if (tab == 0) IconButton(onClick = { if (me == null) nav.push(Screen.Login) else nav.push(Screen.Inbox) }) {
                        if (unreadMsgs > 0) BadgedBox(badge = { Badge { Text("$unreadMsgs") } }) { Icon(Icons.Outlined.Email, t(T3.messages)) }
                        else Icon(Icons.Outlined.Email, t(T3.messages))
                    }
                    if (tab == 0) IconButton(onClick = { if (me == null) nav.push(Screen.Login) else nav.push(Screen.Notifications) }) {
                        if (unread > 0) BadgedBox(badge = { Badge { Text(if (unread > 99) "99+" else "$unread") } }) {
                            Icon(Icons.Outlined.Notifications, t(T.notifications))
                        } else Icon(Icons.Outlined.Notifications, t(T.notifications))
                    }
                    if (tab == 3) IconButton(onClick = { nav.push(Screen.Qibla) }) { Icon(Icons.Outlined.Explore, t(T.qibla)) }
                    IconButton(onClick = { nav.push(Screen.Hub) }) { Icon(Icons.Outlined.Apps, t(T3.explore)) }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Tilawa.colors.surface),
            )
        },
        bottomBar = {
          Column {
            // Post audio scrolled off screen → sticky mini player (it takes the place of the Quran bar).
            val loadedUrl by sharedAudio.loadedUrl.collectAsState()
            val onScreen by NowPlaying.visible.collectAsState()
            val postTitle by NowPlaying.title.collectAsState()
            val postUrl = loadedUrl?.takeIf { it != QuranPlayer.url }
            if (postUrl != null && postUrl !in onScreen) PostAudioBar(postUrl, postTitle)
            else quranNow?.let { c ->
                PlayerBar(c.surah, if (c.basmala) 0 else c.ayah, quranPlaying, quranFailed, insetBottom = false) {
                    nav.push(Screen.Surah(c.surah, if (c.basmala) 1 else c.ayah))
                }
            }
            NavigationBar(containerColor = Tilawa.colors.surface) {
                tabs.forEachIndexed { i, tb ->
                    NavigationBarItem(
                        selected = tab == i,
                        onClick = {
                            when {
                                i == 2 -> if (me == null) nav.push(Screen.Login) else nav.push(Screen.Compose)
                                i == 4 && me == null -> nav.push(Screen.Login)
                                i == 0 && tab == 0 -> feedKey++ // tap Home again: back to the top, fresh
                                else -> tab = i
                            }
                        },
                        icon = { Icon(if (tab == i) tb.selectedIcon else tb.icon, null) },
                        label = { Text(t(tb.label), maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(selectedIconColor = Tilawa.colors.brand, selectedTextColor = Tilawa.colors.brand, indicatorColor = Tilawa.colors.brandSoft),
                    )
                }
            }
          }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize()) {
            when (tab) {
                0 -> androidx.compose.runtime.key(feedKey) { FeedScreen(padding, feedList, feedRefresh) }
                1 -> QuranScreen(padding)
                3 -> PrayerScreen(padding)
                4 -> me?.let { ProfileScreen(it.username, asTab = true, contentPadding = padding) }
            }
        }
    }
}
