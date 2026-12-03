package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.Box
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
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class Tab(val label: Str, val icon: ImageVector, val selectedIcon: ImageVector)

/** Bottom navigation: Home · Post · Notifications · Profile. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen() {
    val nav = nav()
    val me by AppState.me.collectAsState()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var unread by remember { mutableIntStateOf(0) }
    var feedKey by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()
    fun refreshUnread() { if (me != null) scope.launch { runCatching { AppState.api.unreadCount() }.onSuccess { unread = it } } }
    LaunchedEffect(me?.id) {
        while (me != null) { refreshUnread(); delay(30_000) }
    }

    val tabs = listOf(
        Tab(T.home, Icons.Outlined.Home, Icons.Filled.Home),
        Tab(T.newPost, Icons.Outlined.AddCircleOutline, Icons.Filled.AddCircle),
        Tab(T.notifications, Icons.Outlined.Notifications, Icons.Filled.Notifications),
        Tab(T.profile, Icons.Outlined.Person, Icons.Filled.Person),
    )
    Scaffold(
        containerColor = Tilawa.colors.bg,
        topBar = {
            if (tab == 0) TopAppBar(
                title = { Text(t(T.appName), fontWeight = FontWeight.Bold, color = Tilawa.colors.brand) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Tilawa.colors.surface),
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Tilawa.colors.surface) {
                tabs.forEachIndexed { i, tb ->
                    NavigationBarItem(
                        selected = tab == i,
                        onClick = {
                            when {
                                i == 1 -> if (me == null) nav.push(Screen.Login) else nav.push(Screen.Compose)
                                i >= 2 && me == null -> nav.push(Screen.Login)
                                i == 0 && tab == 0 -> feedKey++ // tap Home again: back to the top, fresh
                                else -> tab = i
                            }
                        },
                        icon = {
                            if (i == 2 && unread > 0) BadgedBox(badge = { Badge { Text(if (unread > 99) "99+" else "$unread") } }) {
                                Icon(if (tab == i) tb.selectedIcon else tb.icon, null)
                            } else Icon(if (tab == i) tb.selectedIcon else tb.icon, null)
                        },
                        label = { Text(t(tb.label)) },
                        colors = NavigationBarItemDefaults.colors(selectedIconColor = Tilawa.colors.brand, selectedTextColor = Tilawa.colors.brand, indicatorColor = Tilawa.colors.brandSoft),
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize()) {
            when (tab) {
                0 -> androidx.compose.runtime.key(feedKey) { FeedScreen(padding) }
                2 -> NotificationsScreen(padding) { refreshUnread() }
                3 -> me?.let { ProfileScreen(it.username, asTab = true, contentPadding = padding) }
            }
        }
    }
}
