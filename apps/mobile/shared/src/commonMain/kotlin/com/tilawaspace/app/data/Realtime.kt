package com.tilawaspace.app.data

import io.ktor.client.plugins.timeout
import io.ktor.client.request.header
import io.ktor.client.request.prepareGet
import io.ktor.client.statement.bodyAsChannel
import io.ktor.http.HttpHeaders
import io.ktor.http.isSuccess
import io.ktor.utils.io.readUTF8Line
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable

/** One live update from the server (/api/v1/realtime, Server-Sent Events). */
@Serializable
data class LiveEvent(
    val type: String,
    val id: String? = null,
    val postId: String? = null,
    val authorId: String? = null,
    val conversationId: String? = null,
    val likeCount: Int = 0,
    val commentCount: Int = 0,
    val evaluations: Int = 0,
)

/**
 * Keeps one live connection while the app is open: post counters and comments change as others
 * like/comment, new posts are announced, and — when signed in — notifications, messages and read
 * receipts arrive instantly. Reconnects by itself (and with the new token after sign-in/out).
 * Screens also keep a slow poll as a safety net in case a network blocks streaming.
 */
object Realtime {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var job: Job? = null
    private val _events = MutableSharedFlow<LiveEvent>(extraBufferCapacity = 64)
    val events: SharedFlow<LiveEvent> = _events
    private val _connected = MutableStateFlow(false)
    val connected: StateFlow<Boolean> = _connected

    /** (Re)connect, e.g. when the app comes to the foreground or the account changes. */
    fun start() {
        job?.cancel()
        job = scope.launch { loop() }
    }

    /** After the connection returns: reconnect now instead of waiting for the retry delay (only while running). */
    fun restartIfRunning() { if (job != null) start() }

    fun stop() {
        job?.cancel(); job = null
        _connected.value = false
    }

    private suspend fun loop() {
        var backoff = 1_000L
        while (true) {
            try {
                AppState.api.client.prepareGet("realtime") {
                    AppState.token()?.let { header(HttpHeaders.Authorization, "Bearer $it") }
                    header(HttpHeaders.Accept, "text/event-stream")
                    timeout { requestTimeoutMillis = Long.MAX_VALUE; socketTimeoutMillis = 60_000 }
                }.execute { res ->
                    if (!res.status.isSuccess()) throw IllegalStateException("HTTP ${res.status.value}")
                    val ch = res.bodyAsChannel()
                    _connected.value = true
                    backoff = 1_000L
                    while (true) {
                        val line = ch.readUTF8Line() ?: break
                        if (!line.startsWith("data:")) continue
                        val e = runCatching { json.decodeFromString(LiveEvent.serializer(), line.removePrefix("data:").trim()) }.getOrNull() ?: continue
                        if (e.type != "ping" && e.type != "hello") _events.emit(e)
                    }
                }
            } catch (e: CancellationException) {
                _connected.value = false
                throw e
            } catch (_: Throwable) {
                // Network change, server restart… try again shortly.
            }
            _connected.value = false
            delay(backoff)
            backoff = (backoff * 2).coerceAtMost(30_000L)
        }
    }
}
