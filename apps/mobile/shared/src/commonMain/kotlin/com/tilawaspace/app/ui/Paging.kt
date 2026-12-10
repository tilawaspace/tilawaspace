package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import com.tilawaspace.app.data.Page
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.launch

/**
 * Cursor paging for API lists: first page, more pages near the end, pull-to-refresh.
 * Items with the same id are never shown twice.
 */
class Pager<T>(
    private val scope: CoroutineScope,
    private val id: (T) -> String,
    /** Items saved from last time, shown at once while the first page loads (or when offline). */
    initial: List<T> = emptyList(),
    /** Called with the fresh first page, to save it for next time. */
    private val onFirstPage: ((List<T>) -> Unit)? = null,
    private val load: suspend (cursor: String?) -> Page<T>,
) {
    val items = mutableStateListOf<T>().apply { addAll(initial) }
    /** The list shows saved items that haven't been refreshed from the server yet. */
    var stale by mutableStateOf(initial.isNotEmpty()); private set
    /** The last refresh failed while saved items were on screen (no connection): they stay visible. */
    var offline by mutableStateOf(false); private set
    var loading by mutableStateOf(false); private set
    var refreshing by mutableStateOf(false); private set
    var error by mutableStateOf<String?>(null); private set
    var endReached by mutableStateOf(false); private set
    private var cursor: String? = null
    private var job: Job? = null

    /** [silent]: no pull-to-refresh spinner (used when saved items are already on screen at start). */
    fun refresh(silent: Boolean = false) {
        job?.cancel()
        refreshing = !silent && items.isNotEmpty()
        cursor = null
        endReached = false
        fetch(reset = true)
    }

    fun loadMore() {
        if (loading || endReached || error != null || stale) return
        fetch(reset = false)
    }

    fun retry() { error = null; if (items.isEmpty()) refresh() else loadMore() }

    fun update(transform: (T) -> T) { for (i in items.indices) items[i] = transform(items[i]) }
    fun remove(predicate: (T) -> Boolean) { items.removeAll(predicate) }
    fun prepend(item: T) { items.add(0, item) }

    private fun fetch(reset: Boolean) {
        loading = true
        error = null
        job = scope.launch {
            try {
                val page = load(if (reset) null else cursor)
                if (reset) {
                    // Swap in place: rows that are still there keep their position on screen.
                    val fresh = page.data.distinctBy(id)
                    items.clear(); items.addAll(fresh)
                    stale = false; offline = false
                    onFirstPage?.invoke(fresh)
                } else {
                    val seen = items.map(id).toHashSet()
                    items.addAll(page.data.filter { seen.add(id(it)) })
                }
                cursor = page.nextCursor
                endReached = page.nextCursor == null
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                // Saved items on screen and the first page failed: keep them and say we're offline.
                if (reset && stale && items.isNotEmpty()) offline = true
                else error = e.userMessage()
            } finally {
                loading = false
                refreshing = false
            }
        }
    }
}

/** Load the first page once, then the next page when the list nears its end. */
@Composable
fun <T> AutoLoad(pager: Pager<T>, list: LazyListState) {
    LaunchedEffect(pager) { if (pager.items.isEmpty()) pager.refresh() else if (pager.stale) pager.refresh(silent = true) }
    // The connection came back: reload what failed or is still showing saved items.
    LaunchedEffect(pager) {
        var was = com.tilawaspace.app.Network.online.value
        com.tilawaspace.app.Network.online.collect { now ->
            if (now && !was && !pager.loading && (pager.offline || pager.error != null || pager.stale || pager.items.isEmpty())) pager.refresh(silent = true)
            was = now
        }
    }
    val nearEnd by remember(list) {
        derivedStateOf {
            val last = list.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0
            last >= list.layoutInfo.totalItemsCount - 4
        }
    }
    LaunchedEffect(nearEnd) {
        snapshotFlow { nearEnd }.distinctUntilChanged().filter { it }.collect { pager.loadMore() }
    }
}
