package com.tilawaspace.app.ui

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
    private val load: suspend (cursor: String?) -> Page<T>,
) {
    val items = mutableStateListOf<T>()
    var loading by mutableStateOf(false); private set
    var refreshing by mutableStateOf(false); private set
    var error by mutableStateOf<String?>(null); private set
    var endReached by mutableStateOf(false); private set
    private var cursor: String? = null
    private var job: Job? = null

    fun refresh() {
        job?.cancel()
        refreshing = items.isNotEmpty()
        cursor = null
        endReached = false
        fetch(reset = true)
    }

    fun loadMore() {
        if (loading || endReached || error != null) return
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
                if (reset) items.clear()
                val seen = items.map(id).toHashSet()
                items.addAll(page.data.filter { seen.add(id(it)) })
                cursor = page.nextCursor
                endReached = page.nextCursor == null
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                error = e.message ?: "error"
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
    LaunchedEffect(pager) { if (pager.items.isEmpty()) pager.refresh() }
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
