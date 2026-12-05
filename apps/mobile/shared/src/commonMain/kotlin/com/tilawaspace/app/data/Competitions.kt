package com.tilawaspace.app.data

import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/** A Quran competition (published as a COMPETITION post) — same fields as the website. */
@Serializable
data class Competition(
    val id: String,
    val postId: String,
    val creatorId: String,
    val title: String,
    val description: String = "",
    val scope: String = "WHOLE", // WHOLE · JUZ · SURAHS
    val juz: List<Int> = emptyList(),
    val surahs: List<Int> = emptyList(),
    val mode: String = "ONLINE", // ONLINE · IN_PERSON · BOTH
    val location: String? = null, // venue / street address
    val country: String? = null,
    val city: String? = null,
    val mapUrl: String? = null,
    /** Only for the organizer and accepted participants, on the competition page. */
    val onlineLink: String? = null,
    val hasOnlineLink: Boolean = false,
    val startsAt: String,
    val joinDeadline: String,
    val maxParticipants: Int? = null,
    val joinPolicy: String = "APPROVAL", // OPEN · APPROVAL
    val followersOnly: Boolean = false,
    val ageMin: Int? = null,
    val ageMax: Int? = null,
    /** Details asked at join: FULL_NAME, AGE, COUNTRY, CITY, PHONE. */
    val requiredInfo: List<String> = emptyList(),
    val prizes: String? = null,
    val reminderDays: Int? = null,
    val status: String = "OPEN",
    val approvedCount: Int = 0,
    val phase: String = "OPEN", // OPEN · FULL · CLOSED · STARTED · FINISHED · CANCELLED
    val myStatus: String? = null, // PENDING · APPROVED · REJECTED · WITHDRAWN · REMOVED
    val followsCreator: Boolean = false,
    val winners: List<CompetitionWinner> = emptyList(),
)

@Serializable
data class CompetitionWinner(val rank: Int, val note: String? = null, val user: UserSummary)

@Serializable
data class CompetitionParticipant(val user: UserSummary, val status: String, val message: String? = null, val info: JsonObject? = null, val createdAt: String = "")

@Serializable private data class CompetitionEnvelope(val competition: Competition)
@Serializable private data class ParticipantsEnvelope(val participants: List<CompetitionParticipant>)

private suspend inline fun <reified T> Api.compJson(method: String, path: String, payload: JsonObject): T = when (method) {
    "PATCH" -> client.patch(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
    "PUT" -> client.put(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
    else -> client.post(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
}

suspend fun Api.competition(id: String): Competition = client.get("competitions/$id") { auth() }.read<CompetitionEnvelope>().competition
suspend fun Api.saveCompetition(id: String?, fields: JsonObject): Competition =
    compJson<CompetitionEnvelope>(if (id == null) "POST" else "PATCH", if (id == null) "competitions" else "competitions/$id", fields).competition
suspend fun Api.cancelCompetition(id: String): Competition = compJson<CompetitionEnvelope>("POST", "competitions/$id/cancel", body()).competition
suspend fun Api.joinCompetition(id: String, info: Map<String, String> = emptyMap()): Competition =
    compJson<CompetitionEnvelope>("POST", "competitions/$id/join", if (info.isEmpty()) body() else body("info" to info)).competition
suspend fun Api.leaveCompetition(id: String): Competition = client.delete("competitions/$id/join") { auth() }.read<CompetitionEnvelope>().competition
suspend fun Api.competitionParticipants(id: String): List<CompetitionParticipant> =
    client.get("competitions/$id/participants") { auth() }.read<ParticipantsEnvelope>().participants
suspend fun Api.decideParticipant(id: String, userId: String, action: String) {
    compJson<JsonObject>("POST", "competitions/$id/participants/$userId", body("action" to action))
}
suspend fun Api.publishResults(id: String, winners: List<Triple<String, Int, String?>>): Competition =
    compJson<CompetitionEnvelope>("PUT", "competitions/$id/results", body("winners" to winners.map { (u, r, n) -> mapOf("userId" to u, "rank" to r, "note" to n) })).competition
