package com.tilawaspace.app.data

import io.ktor.client.statement.readRawBytes
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.patch
import io.ktor.client.request.forms.formData
import io.ktor.client.request.forms.submitFormWithBinaryData
import io.ktor.client.request.setBody
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

const val SITE = "https://tilawaspace.com"

/** Absolute URL for media the API returns as /uploads/… paths. */
fun mediaUrl(path: String?): String? = when {
    path.isNullOrBlank() -> null
    path.startsWith("http") -> path
    else -> SITE + (if (path.startsWith("/")) path else "/$path")
}

class ApiException(val status: Int, val code: String?, override val message: String) : Exception(message)

val json = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
    coerceInputValues = true
    isLenient = true
}

/** The TilawaSpace REST API. All calls throw [ApiException] on an error answer. */
class Api(private val token: () -> String?) {
    internal val client = HttpClient {
        expectSuccess = false
        install(ContentNegotiation) { json(json) }
        install(HttpTimeout) { requestTimeoutMillis = 30_000; connectTimeoutMillis = 15_000 }
        defaultRequest { url("$SITE/api/v1/"); header("X-Lang", if (AppState.lang.value == "en") "en" else "ar") }
    }

    internal fun HttpRequestBuilder.auth() { token()?.let { bearerAuth(it) } }

    internal suspend inline fun <reified T> HttpResponse.read(): T {
        if (status.isSuccess()) return body()
        val text = runCatching { bodyAsText() }.getOrDefault("")
        val err = runCatching { json.decodeFromString(ApiErrorBody.serializer(), text).error }.getOrNull()
        throw ApiException(status.value, err?.code, err?.message?.ifBlank { null } ?: "HTTP ${status.value}")
    }

    internal suspend fun HttpResponse.ok() { if (!status.isSuccess()) read<Unit>() }

    // ── Auth ──
    suspend fun tvStart(): TvPairing = client.post("auth/tv/start").read()
    suspend fun tvPoll(deviceToken: String): TvPoll =
        client.post("auth/tv/poll") { contentType(ContentType.Application.Json); setBody(buildJsonObject { put("deviceToken", deviceToken) }) }.read()

    suspend fun login(login: String, password: String): AuthResponse =
        client.post("auth/login") { contentType(ContentType.Application.Json); setBody(buildJsonObject { put("login", login); put("password", password) }) }.read()

    suspend fun register(
        displayName: String, username: String, email: String, password: String, locale: String,
        accountType: String = "PERSONAL", gender: String? = null, country: String? = null, city: String? = null,
    ): AuthResponse =
        client.post("auth/register") {
            contentType(ContentType.Application.Json)
            setBody(buildJsonObject {
                put("displayName", displayName); put("username", username); put("email", email)
                put("password", password); put("locale", locale); put("accountType", accountType)
                gender?.let { put("gender", it) }; country?.let { put("country", it) }; city?.let { put("city", it) }
            })
        }.read()

    suspend fun me(): Me = client.get("auth/me") { auth() }.read<UserEnvelope>().user

    suspend fun verifyEmail(code: String) =
        client.post("auth/verify-email") { auth(); contentType(ContentType.Application.Json); setBody(buildJsonObject { put("code", code) }) }.ok()

    suspend fun resendVerification() =
        client.post("auth/resend-verification") { auth(); contentType(ContentType.Application.Json); setBody(JsonObject(emptyMap())) }.ok()

    // ── Posts ──
    suspend fun feed(scope: String, cursor: String?): Page<Post> = if (Demo.on) Page(if (cursor == null) Demo.posts() else emptyList()) else client.get("posts") {
        auth()
        parameter("scope", scope)
        if (scope == "all") parameter("sort", "smart")
        parameter("limit", 20)
        cursor?.let { parameter("cursor", it) }
    }.read()

    suspend fun userPosts(username: String, cursor: String?): Page<Post> = client.get("posts") {
        auth(); parameter("author", username); parameter("limit", 20); cursor?.let { parameter("cursor", it) }
    }.read()

    suspend fun post(id: String): Post = if (Demo.on) Demo.post(id) else client.get("posts/$id") { auth() }.read<PostEnvelope>().post

    suspend fun createPost(
        type: String, content: String, visibility: String,
        media: UploadResult? = null, surah: Int? = null, ayahFrom: Int? = null, ayahTo: Int? = null, evaluation: Boolean? = null,
        images: List<String>? = null,
    ): Post = client.post("posts") {
        auth(); contentType(ContentType.Application.Json)
        setBody(buildJsonObject {
            put("type", type); put("content", content); put("visibility", visibility)
            media?.let { put("mediaUrl", it.url); put("mediaKind", it.kind) }
            surah?.let { put("surahNumber", it) }
            ayahFrom?.let { put("ayahFrom", it) }
            ayahTo?.let { put("ayahTo", it) }
            evaluation?.let { put("evaluationEnabled", it) }
            images?.takeIf { it.size > 1 }?.let { put("images", kotlinx.serialization.json.JsonArray(it.map { u -> kotlinx.serialization.json.JsonPrimitive(u) })) }
        })
    }.read<PostEnvelope>().post

    /** Upload a photo or audio (multipart field "file"); the server checks the real file type. */
    suspend fun upload(bytes: ByteArray, fileName: String, mimeType: String): UploadResult =
        client.submitFormWithBinaryData(
            url = "uploads",
            formData = formData {
                append("file", bytes, Headers.build {
                    append(HttpHeaders.ContentType, mimeType)
                    append(HttpHeaders.ContentDisposition, "filename=\"$fileName\"")
                })
            },
        ) { auth() }.read()

    /** Current likes / comments / reviews of posts on screen (live updates). */
    suspend fun counts(ids: List<String>): List<LiveCount> =
        if (ids.isEmpty()) emptyList() else client.get("posts/counts") { auth(); parameter("ids", ids.take(100).joinToString(",")) }.read<LiveCounts>().counts

    // ── Quran & prayer ──
    /** Uthmani text of one surah, served with the website (/quran/N.json). */
    suspend fun surahText(n: Int): SurahText = client.get("$SITE/quran/$n.json").read()
    suspend fun surahTextRaw(n: Int): String = client.get("$SITE/quran/$n.json").also { if (it.status.value >= 400) throw ApiException(it.status.value, null, "HTTP ${it.status.value}") }.bodyAsText()
    /** A text file served by the site (e.g. quran/en/1.json). */
    suspend fun siteText(path: String): String = client.get("$SITE/$path").also { if (it.status.value >= 400) throw ApiException(it.status.value, null, "HTTP ${it.status.value}") }.bodyAsText()
    /** Raw bytes of any URL (offline audio downloads). */
    suspend fun download(url: String): ByteArray = client.get(url).also { if (it.status.value >= 400) throw ApiException(it.status.value, null, "HTTP ${it.status.value}") }.readRawBytes()

    // ---- My adhan (own voice): private list, shared as an audio post on request.
    suspend fun myAdhans(): List<VoiceAdhan> = client.get("me/adhans") { auth() }.read<VoiceAdhanList>().adhans
    suspend fun saveAdhan(url: String, title: String, durationSec: Int, fajr: Boolean): VoiceAdhan = client.post("me/adhans") {
        auth(); contentType(ContentType.Application.Json)
        setBody(buildJsonObject { put("url", url); put("title", title); put("durationSec", durationSec); put("fajr", fajr) })
    }.read<VoiceAdhanEnvelope>().adhan
    suspend fun updateAdhan(id: String, title: String? = null, fajr: Boolean? = null, postId: String? = null): VoiceAdhan = client.patch("me/adhans/$id") {
        auth(); contentType(ContentType.Application.Json)
        setBody(buildJsonObject { title?.let { put("title", it) }; fajr?.let { put("fajr", it) }; postId?.let { put("postId", it) } })
    }.read<VoiceAdhanEnvelope>().adhan
    suspend fun deleteAdhan(id: String) = client.delete("me/adhans/$id") { auth() }.ok()

    suspend fun cities(): List<City> = client.get("utilities/cities").read<CityList>().cities

    suspend fun prayerTimes(city: String?, lat: Double?, lng: Double?, tz: String?, madhab: String, date: String?, locale: String): PrayerTimes =
        client.get("utilities/prayer-times") {
            if (city != null) parameter("city", city) else { parameter("lat", lat); parameter("lng", lng); parameter("tz", tz) }
            parameter("madhab", madhab); parameter("locale", locale)
            date?.let { parameter("date", it) }
        }.read()

    suspend fun like(id: String, on: Boolean): Int =
        (if (on) client.post("posts/$id/like") { auth() } else client.delete("posts/$id/like") { auth() }).read<LikeResult>().likeCount

    suspend fun bookmark(id: String, on: Boolean) =
        (if (on) client.post("posts/$id/bookmark") { auth() } else client.delete("posts/$id/bookmark") { auth() }).ok()

    suspend fun comments(id: String): Page<Comment> = if (Demo.on) Page(Demo.comments()) else client.get("posts/$id/comments") { auth(); parameter("limit", 100) }.read()

    suspend fun addComment(id: String, content: String): Comment = client.post("posts/$id/comments") {
        auth(); contentType(ContentType.Application.Json); setBody(buildJsonObject { put("content", content) })
    }.read<CommentEnvelope>().comment

    // ── Users ──
    suspend fun profile(username: String): Profile = client.get("users/$username") { auth() }.read<ProfileEnvelope>().user

    /** Stop someone from following me. */
    suspend fun removeFollower(userId: String) = client.delete("users/me/followers/$userId") { auth() }.ok()

    suspend fun follow(userId: String, on: Boolean) =
        (if (on) client.post("users/$userId/follow") { auth() } else client.delete("users/$userId/follow") { auth() }).ok()

    // ── Notifications ──
    suspend fun notifications(cursor: String?): Page<NotificationItem> = client.get("notifications") {
        auth(); parameter("limit", 20); cursor?.let { parameter("cursor", it) }
    }.read()

    suspend fun unreadCount(): Int = client.get("notifications/unread-count") { auth() }.read<UnreadCount>().count

    suspend fun markAllRead() =
        client.post("notifications/read") { auth(); contentType(ContentType.Application.Json); setBody(JsonObject(emptyMap())) }.ok()

    suspend fun deleteNotification(id: String) = client.delete("notifications/$id") { auth() }.ok()

    suspend fun markRead(ids: List<String>) =
        client.post("notifications/read") { auth(); contentType(ContentType.Application.Json); setBody(buildJsonObject { put("ids", kotlinx.serialization.json.JsonArray(ids.map { kotlinx.serialization.json.JsonPrimitive(it) })) }) }.ok()
}
