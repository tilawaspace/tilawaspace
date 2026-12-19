package com.tilawaspace.app.data

import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

/** Builds a JSON body from Kotlin values (null values are sent as null, use [omit] to leave a key out). */
internal fun body(vararg pairs: Pair<String, Any?>): JsonObject = JsonObject(pairs.filter { it.second !== Omit }.associate { (k, v) -> k to v.toJson() })

internal object Omit
internal fun omitIfNull(v: Any?): Any? = v ?: Omit

private fun Any?.toJson(): JsonElement = when (this) {
    null -> JsonNull
    is JsonElement -> this
    is String -> JsonPrimitive(this)
    is Number -> JsonPrimitive(this)
    is Boolean -> JsonPrimitive(this)
    is List<*> -> JsonArray(map { it.toJson() })
    is Map<*, *> -> JsonObject(entries.associate { (k, v) -> k.toString() to v.toJson() })
    else -> JsonPrimitive(toString())
}

// ── Search ──
suspend fun Api.search(q: String): SearchResult = client.get("search") { auth(); parameter("q", q) }.read()

// ── Teachers & reviews ──
suspend fun Api.teachers(q: String?, specialization: String?, mode: String?, free: Boolean?, cursor: String?): Page<TeacherCard> =
    if (Demo.on) Page(if (cursor == null) Demo.teachers() else emptyList()) else
    client.get("teachers") {
        auth(); parameter("limit", 20)
        q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) }
        specialization?.let { parameter("specialization", it) }
        mode?.let { parameter("mode", it) }
        free?.let { parameter("free", it.toString()) }
        cursor?.let { parameter("cursor", it) }
    }.read()

suspend fun Api.userReviews(userId: String): Page<UserReview> = client.get("users/$userId/reviews") { auth(); parameter("limit", 50) }.read()

suspend fun Api.writeReview(userId: String, rating: Int, comment: String?): UserReview =
    client.put("users/$userId/reviews") { auth(); contentType(ContentType.Application.Json); setBody(body("rating" to rating, "comment" to omitIfNull(comment))) }.read<ReviewEnvelope>().review

// ── Opportunities ──
suspend fun Api.opportunities(q: String?, type: String?, cursor: String?): Page<Opportunity> = client.get("opportunities") {
    auth(); parameter("limit", 20)
    q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) }
    type?.let { parameter("type", it) }
    cursor?.let { parameter("cursor", it) }
}.read()

suspend fun Api.opportunity(id: String): Opportunity = client.get("opportunities/$id") { auth() }.read<OpportunityEnvelope>().opportunity

suspend fun Api.createOpportunity(fields: JsonObject): Opportunity =
    client.post("opportunities") { auth(); contentType(ContentType.Application.Json); setBody(fields) }.read<OpportunityEnvelope>().opportunity

suspend fun Api.deleteOpportunity(id: String) = client.delete("opportunities/$id") { auth() }.ok()

// ── Messages ──
suspend fun Api.conversations(folder: String, cursor: String?): Page<ConversationItem> = client.get("conversations") {
    auth(); parameter("folder", folder); cursor?.let { parameter("cursor", it) }
}.read()

suspend fun Api.messageUnread(): MessageUnread = client.get("conversations/unread-count") { auth() }.read()

suspend fun Api.startConversation(userId: String): String =
    client.post("conversations") { auth(); contentType(ContentType.Application.Json); setBody(body("userId" to userId)) }.read<IdResult>().id

suspend fun Api.conversation(id: String): Conversation = client.get("conversations/$id") { auth() }.read<ConversationEnvelope>().conversation

/** Newest first (with [before] for older pages), or oldest first after [after] (polling). */
suspend fun Api.messages(id: String, before: String? = null, after: String? = null): Page<ChatMessage> = client.get("conversations/$id/messages") {
    auth(); parameter("limit", 40)
    before?.let { parameter("before", it) }
    after?.let { parameter("after", it) }
}.read()

suspend fun Api.sendMessage(id: String, text: String?, media: UploadResult?): ChatMessage = client.post("conversations/$id/messages") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("body" to omitIfNull(text?.takeIf { it.isNotBlank() }), "mediaUrl" to omitIfNull(media?.url), "mediaKind" to omitIfNull(media?.kind)))
}.read<MessageEnvelope>().message

suspend fun Api.markConversationRead(id: String) = client.post("conversations/$id/read") { auth() }.ok()
suspend fun Api.acceptConversation(id: String) = client.post("conversations/$id/accept") { auth() }.ok()
suspend fun Api.deleteConversation(id: String) = client.delete("conversations/$id") { auth() }.ok()
suspend fun Api.unsendMessage(messageId: String) = client.delete("conversations/messages/$messageId") { auth() }.ok()

// ── Post evaluations ──
suspend fun Api.evaluations(postId: String): Evaluations = if (Demo.on) Demo.evaluations() else client.get("posts/$postId/evaluations") { auth() }.read()

suspend fun Api.evaluate(postId: String, scores: Map<String, Int>, comment: String?) = client.put("posts/$postId/evaluations") {
    auth(); contentType(ContentType.Application.Json)
    setBody(JsonObject(scores.mapValues { JsonPrimitive(it.value) } + (comment?.takeIf { it.isNotBlank() }?.let { mapOf("comment" to JsonPrimitive(it)) } ?: emptyMap())))
}.ok()

// ── Recitation review (تسميع) ──
suspend fun Api.reviewers(service: String?): List<Reviewer> = if (Demo.on) Demo.reviewers().filter { service == null || service in it.services } else client.get("review/reviewers") { auth(); service?.let { parameter("service", it) } }.read<ReviewerList>().data
suspend fun Api.reviewerMe(): ReviewerMe = if (Demo.on) ReviewerMe() else client.get("review/reviewers/me") { auth() }.read()
suspend fun Api.updateReviewerMe(isAvailable: Boolean, services: List<String>, maxOpen: Int, note: String?) = client.put("review/reviewers/me") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("isAvailable" to isAvailable, "services" to services, "maxOpen" to maxOpen, "note" to note?.takeIf { it.isNotBlank() }))
}.ok()

suspend fun Api.reviewRequests(asRole: String, status: String): List<RecitationRequest> =
    client.get("review/requests") { auth(); parameter("as", asRole); parameter("status", status) }.read<RequestList>().data

suspend fun Api.reviewRequest(id: String): RecitationRequest = client.get("review/requests/$id") { auth() }.read<RequestEnvelope>().request

suspend fun Api.createReviewRequest(reviewerId: String, service: String, surah: Int, from: Int?, to: Int?, message: String?): RecitationRequest =
    client.post("review/requests") {
        auth(); contentType(ContentType.Application.Json)
        setBody(body("reviewerId" to reviewerId, "service" to service, "surahNumber" to surah, "ayahFrom" to omitIfNull(from), "ayahTo" to omitIfNull(to), "message" to omitIfNull(message?.takeIf { it.isNotBlank() })))
    }.read<RequestEnvelope>().request

/** accept · decline · cancel · submit · feedback · resubmit · rate */
suspend fun Api.reviewAction(id: String, action: String, payload: JsonObject = JsonObject(emptyMap())): RecitationRequest =
    client.post("review/requests/$id/$action") { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read<RequestEnvelope>().request

suspend fun Api.reviewSummary(): ReviewSummary = client.get("review/summary") { auth() }.read()

// ── Kids ──
suspend fun Api.children(): List<Child> = if (Demo.on) Demo.children() else client.get("kids/children") { auth() }.read<ChildList>().children
suspend fun Api.child(id: String): ChildEnvelope = client.get("kids/children/$id") { auth() }.read()
suspend fun Api.addChild(name: String, birthYear: Int?, gender: String?, avatar: String): Child = client.post("kids/children") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("name" to name, "birthYear" to birthYear, "gender" to gender, "avatar" to avatar))
}.read<ChildEnvelope>().child
suspend fun Api.deleteChild(id: String) = client.delete("kids/children/$id") { auth() }.ok()
suspend fun Api.childSurahs(id: String): List<ChildSurah> = client.get("kids/children/$id/surahs") { auth() }.read<ChildSurahs>().surahs
suspend fun Api.setChildSurah(id: String, n: Int, status: String?) = client.put("kids/children/$id/surahs/$n") {
    auth(); contentType(ContentType.Application.Json); setBody(body("status" to status))
}.ok()
suspend fun Api.saveGame(id: String, game: String, score: Int, total: Int): GameResult = client.post("kids/children/$id/games") {
    auth(); contentType(ContentType.Application.Json); setBody(body("game" to game, "score" to score, "total" to total))
}.read()
suspend fun Api.hasPin(): Boolean = if (Demo.on) true else client.get("kids/pin") { auth() }.read<HasPin>().hasPin
suspend fun Api.pinInfo(): HasPin = if (Demo.on) HasPin(true) else client.get("kids/pin") { auth() }.read()
/** Changing an existing PIN needs ONE proof: [currentPin], or the account [password], or a Google sign-in ([googleIdToken]). */
suspend fun Api.setPin(pin: String, password: String? = null, currentPin: String? = null, googleIdToken: String? = null) = client.put("kids/pin") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("pin" to pin, "password" to omitIfNull(password), "currentPin" to omitIfNull(currentPin), "googleIdToken" to omitIfNull(googleIdToken)))
}.ok()
suspend fun Api.verifyPin(pin: String) = client.post("kids/pin/verify") { auth(); contentType(ContentType.Application.Json); setBody(body("pin" to pin)) }.ok()
suspend fun Api.guardianInvitations(): List<GuardianInvitation> = if (Demo.on) emptyList() else client.get("kids/invitations") { auth() }.read<Invitations>().invitations
suspend fun Api.respondGuardian(enrollmentId: String, accept: Boolean, childId: String?) = client.post("kids/invitations/$enrollmentId/respond") {
    auth(); contentType(ContentType.Application.Json); setBody(body("accept" to accept, "childId" to omitIfNull(childId)))
}.ok()

// ── Teacher workspace ──
suspend fun Api.dashboard(): Dashboard = if (Demo.on) Demo.dashboard() else client.get("workspace/dashboard") { auth() }.read()
suspend fun Api.groups(): List<Group> = client.get("workspace/groups") { auth() }.read<GroupList>().groups
suspend fun Api.students(q: String? = null): List<Enrollment> = if (Demo.on) Demo.students() else client.get("workspace/students") { auth(); q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) } }.read<StudentList>().students
suspend fun Api.student(id: String): Enrollment = client.get("workspace/students/$id") { auth() }.read<StudentEnvelope>().student
/** With [username] an invitation goes to that member; otherwise an offline student record is created. */
suspend fun Api.addStudent(studentName: String?, username: String?, target: String?): Enrollment = client.post("workspace/students") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("studentName" to omitIfNull(studentName?.takeIf { it.isNotBlank() }), "username" to omitIfNull(username?.takeIf { it.isNotBlank() }?.removePrefix("@")?.lowercase()), "memorizationTarget" to omitIfNull(target?.takeIf { it.isNotBlank() })))
}.read<StudentEnvelope>().student
suspend fun Api.addProgress(studentId: String, surah: Int, from: Int?, to: Int?, kind: String, note: String?) = client.post("workspace/students/$studentId/progress") {
    auth(); contentType(ContentType.Application.Json)
    // The API needs a range: whole surah when none was given, one ayah when only "from" was.
    val a = from ?: 1
    val b = to ?: if (from == null) (SURAHS.getOrNull(surah - 1)?.ayahs ?: 1) else a
    setBody(body("surahNumber" to surah, "ayahFrom" to a, "ayahTo" to b, "kind" to kind, "note" to omitIfNull(note?.takeIf { it.isNotBlank() })))
}.ok()
suspend fun Api.addAssessment(studentId: String, scores: Map<String, Int>, comment: String?) = client.post("workspace/students/$studentId/assessments") {
    auth(); contentType(ContentType.Application.Json)
    setBody(JsonObject(scores.mapValues { JsonPrimitive(it.value) } + mapOf("type" to JsonPrimitive("DAILY")) + (comment?.takeIf { it.isNotBlank() }?.let { mapOf("comment" to JsonPrimitive(it)) } ?: emptyMap())))
}.ok()
suspend fun Api.lessons(from: String?): List<Lesson> = client.get("workspace/lessons") { auth(); from?.let { parameter("from", it) } }.read<LessonList>().lessons
suspend fun Api.lesson(id: String): LessonDetail = client.get("workspace/lessons/$id") { auth() }.read()
suspend fun Api.createLesson(title: String, startsAtIso: String, durationMin: Int, weeks: Int, groupId: String?, enrollmentId: String?, location: String?, onlineUrl: String?) =
    client.post("workspace/lessons") {
        auth(); contentType(ContentType.Application.Json)
        setBody(body(
            "title" to title, "startsAt" to startsAtIso, "durationMin" to durationMin,
            "recurrence" to if (weeks > 1) "WEEKLY" else "NONE", "occurrences" to weeks,
            "groupId" to omitIfNull(groupId), "enrollmentId" to omitIfNull(enrollmentId),
            "location" to omitIfNull(location?.takeIf { it.isNotBlank() }), "onlineUrl" to omitIfNull(onlineUrl?.takeIf { it.isNotBlank() }),
        ))
    }.ok()
suspend fun Api.updateLessonStatus(id: String, status: String) = client.patch("workspace/lessons/$id") {
    auth(); contentType(ContentType.Application.Json); setBody(body("status" to status))
}.ok()
suspend fun Api.remindLesson(id: String) = client.post("workspace/lessons/$id/remind") { auth() }.ok()
suspend fun Api.saveAttendance(id: String, records: Map<String, String>) = client.put("workspace/lessons/$id/attendance") {
    auth(); contentType(ContentType.Application.Json)
    setBody(body("records" to records.map { (eid, st) -> mapOf("enrollmentId" to eid, "status" to st) }))
}.ok()

// ── Learning (student side) ──
suspend fun Api.myEnrollments(): List<Enrollment> = client.get("learning/enrollments") { auth() }.read<EnrollmentList>().enrollments
suspend fun Api.myEnrollment(id: String): LearningDetail = client.get("learning/enrollments/$id") { auth() }.read()
suspend fun Api.respondEnrollment(id: String, accept: Boolean) = client.post("learning/enrollments/$id/respond") {
    auth(); contentType(ContentType.Application.Json); setBody(body("accept" to accept))
}.ok()


// ── Google sign-in (Firebase ID token → TilawaSpace session) ──
suspend fun Api.googleLogin(idToken: String): GoogleResult = client.post("auth/google") {
    contentType(ContentType.Application.Json); setBody(body("idToken" to idToken))
}.read()

suspend fun Api.googleComplete(
    signupToken: String, username: String, displayName: String, locale: String,
    accountType: String = "PERSONAL", gender: String? = null, country: String? = null, city: String? = null,
): AuthResponse = client.post("auth/google/complete") {
    contentType(ContentType.Application.Json)
    setBody(body("signupToken" to signupToken, "username" to username, "displayName" to displayName, "locale" to locale,
        "accountType" to accountType, "gender" to (gender ?: Omit), "country" to (country ?: Omit), "city" to (city ?: Omit)))
}.read()

// ── Sign in with Apple (identity token → TilawaSpace session; same answers as Google) ──
suspend fun Api.appleLogin(idToken: String, authorizationCode: String?, displayName: String?): GoogleResult = client.post("auth/apple") {
    contentType(ContentType.Application.Json)
    setBody(body("idToken" to idToken, "authorizationCode" to (authorizationCode ?: Omit), "displayName" to (displayName ?: Omit)))
}.read()

suspend fun Api.appleComplete(
    signupToken: String, username: String, displayName: String, locale: String,
    accountType: String = "PERSONAL", gender: String? = null, country: String? = null, city: String? = null,
): AuthResponse = client.post("auth/apple/complete") {
    contentType(ContentType.Application.Json)
    setBody(body("signupToken" to signupToken, "username" to username, "displayName" to displayName, "locale" to locale,
        "accountType" to accountType, "gender" to (gender ?: Omit), "country" to (country ?: Omit), "city" to (city ?: Omit)))
}.read()
