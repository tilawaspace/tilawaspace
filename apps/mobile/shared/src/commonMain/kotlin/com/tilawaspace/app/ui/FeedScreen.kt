package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Post

/** Home: the ranked "for you" feed (posts from your country first) and "following". */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FeedScreen(contentPadding: PaddingValues) {
    val me by AppState.me.collectAsState()
    var tab by rememberSaveable { mutableStateOf(0) }
    val scope = rememberCoroutineScope()
    val scopeName = if (tab == 0 || me == null) "all" else "following"
    val pager = remember(scopeName, me?.id) { Pager<Post>(scope, { it.id }) { AppState.api.feed(scopeName, it) } }
    val list = rememberLazyListState()
    AutoLoad(pager, list)

    Column(Modifier.fillMaxSize().padding(top = contentPadding.calculateTopPadding())) {
        if (me != null) {
            PrimaryTabRow(selectedTabIndex = tab, containerColor = Tilawa.colors.surface) {
                Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text(t(T.forYou)) })
                Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text(t(T.following)) })
            }
        }
        PullToRefreshBox(isRefreshing = pager.refreshing, onRefresh = { pager.refresh() }, modifier = Modifier.fillMaxSize()) {
            LazyColumn(
                state = list,
                contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 12.dp, bottom = contentPadding.calculateBottomPadding() + 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                if (me == null) item { WelcomeCard() }
                items(pager.items, key = { it.id }) { PostCard(it) }
                item {
                    when {
                        pager.loading && !pager.refreshing -> Loading()
                        pager.error != null -> ErrorState(t(T.loadError)) { pager.retry() }
                        pager.endReached && pager.items.isEmpty() -> EmptyState(t(T.emptyFeed))
                    }
                }
            }
        }
    }
}

@Composable
private fun WelcomeCard() {
    val nav = nav()
    val c = Tilawa.colors
    // Always the deep brand green (as on the website), so white text stays readable in dark mode too.
    Surface(shape = RoundedCornerShape(20.dp), color = Color(0xFF0F5F4A), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(t(T.welcomeTitle), color = Color.White, style = MaterialTheme.typography.titleLarge)
            Text(t(T.welcomeText), color = Color.White.copy(alpha = 0.9f), style = MaterialTheme.typography.bodyMedium)
            Button(
                onClick = { nav.push(Screen.Register) },
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color(0xFF0F5F4A)),
            ) { Text(t(T.register)) }
        }
    }
}
