package com.tilawaspace.app.data

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

/**
 * Live counters: likes, comments and reviews of the posts on screen are re-checked every 15 s,
 * so they change by themselves when other members interact.
 */
object Live {
    private val watched = mutableMapOf<String, Int>()
    private val _counts = MutableStateFlow<Map<String, LiveCount>>(emptyMap())
    val counts: StateFlow<Map<String, LiveCount>> = _counts
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var started = false

    fun watch(id: String) {
        watched[id] = (watched[id] ?: 0) + 1
        if (!started) { started = true; scope.launch { loop() } }
    }

    fun unwatch(id: String) {
        val n = (watched[id] ?: 1) - 1
        if (n > 0) watched[id] = n else watched.remove(id)
    }

    /** Refresh now (e.g. after returning to the app). */
    fun refresh() = scope.launch { poll() }

    private suspend fun loop() {
        while (true) {
            delay(15_000)
            poll()
        }
    }

    private suspend fun poll() {
        val ids = watched.keys.toList()
        if (ids.isEmpty()) return
        runCatching { AppState.api.counts(ids) }.onSuccess { list ->
            _counts.value = _counts.value + list.associateBy { it.id }
        }
    }
}
