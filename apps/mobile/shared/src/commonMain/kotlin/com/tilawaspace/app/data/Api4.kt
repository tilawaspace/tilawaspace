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
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

private suspend inline fun <reified T> Api.sendJson(method: String, path: String, payload: JsonObject): T = when (method) {
    "PATCH" -> client.patch(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
    "PUT" -> client.put(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
    "DELETE" -> client.delete(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
    else -> client.post(path) { auth(); contentType(ContentType.Application.Json); setBody(payload) }.read()
}

// ── Profile & settings ──
suspend fun Api.saveInstitution(fields: JsonObject) { sendJson<JsonObject>("PUT", "institutions/me", fields) }
suspend fun Api.updateMe(fields: JsonObject): Me = sendJson<MeEnvelope>("PATCH", "users/me", fields).user
suspend fun Api.deleteAccount(password: String?, confirm: String?, googleIdToken: String? = null) =
    client.delete("users/me") { auth(); contentType(ContentType.Application.Json); setBody(body("password" to omitIfNull(password), "confirm" to omitIfNull(confirm), "googleIdToken" to omitIfNull(googleIdToken))) }.ok()
suspend fun Api.updatePrefs(prefs: NotificationPrefs): NotificationPrefs = sendJson<PrefsEnvelope>("PUT", "users/me/notification-preferences", body(
    "social" to prefs.social, "reviews" to prefs.reviews, "teaching" to prefs.teaching, "email" to prefs.email,
    "push" to prefs.push, "messages" to prefs.messages, "announcements" to prefs.announcements,
)).preferences
/** Returns the new session token (this device stays signed in; the others are signed out). [googleIdToken]: proof by
 *  signing in with the linked Google account instead of the current password. */
suspend fun Api.changePassword(current: String, new: String, googleIdToken: String? = null): String? =
    client.post("auth/change-password") {
        auth(); contentType(ContentType.Application.Json)
        setBody(body("currentPassword" to current, "newPassword" to new, "googleIdToken" to omitIfNull(googleIdToken)))
    }.read<TokenReply>().token
suspend fun Api.forgotPassword(email: String): OkDev =
    client.post("auth/forgot-password") { contentType(ContentType.Application.Json); setBody(body("email" to email)) }.read()
suspend fun Api.resetPassword(email: String, code: String, newPassword: String) =
    client.post("auth/reset-password") { contentType(ContentType.Application.Json); setBody(body("email" to email, "code" to code, "newPassword" to newPassword)) }.ok()
suspend fun Api.linkGoogle(idToken: String) =
    client.post("auth/google/link") { auth(); contentType(ContentType.Application.Json); setBody(body("idToken" to idToken)) }.ok()
suspend fun Api.unlinkGoogle() = client.post("auth/google/unlink") { auth() }.ok()
suspend fun Api.saveTeacherProfile(fields: JsonObject) = client.put("teachers/me") { auth(); contentType(ContentType.Application.Json); setBody(fields) }.ok()
suspend fun Api.stopTeaching() = client.delete("teachers/me") { auth() }.ok()
suspend fun Api.verificationRequests(): List<VerificationRequest> = client.get("verification-requests/me") { auth() }.read<VerificationList>().requests
suspend fun Api.requestVerification(kind: String, details: String, links: String?) =
    client.post("verification-requests") { auth(); contentType(ContentType.Application.Json); setBody(body("kind" to kind, "details" to details, "links" to omitIfNull(links?.takeIf { it.isNotBlank() }))) }.ok()

// ── People ──
suspend fun Api.block(userId: String, on: Boolean) = if (on) client.post("users/$userId/block") { auth() }.ok() else client.delete("users/$userId/block") { auth() }.ok()
suspend fun Api.followList(username: String, kind: String, cursor: String?): Page<UserSummary> =
    client.get("users/$username/$kind") { auth(); parameter("limit", 30); cursor?.let { parameter("cursor", it) } }.read()
suspend fun Api.institutions(q: String?, cursor: String?): Page<InstitutionCard> = client.get("institutions") {
    auth(); parameter("limit", 20); q?.takeIf { it.isNotBlank() }?.let { parameter("q", it) }; cursor?.let { parameter("cursor", it) }
}.read()
suspend fun Api.report(targetType: String, targetId: String, reason: String, details: String?) =
    client.post("reports") { auth(); contentType(ContentType.Application.Json); setBody(body("targetType" to targetType, "targetId" to targetId, "reason" to reason, "details" to omitIfNull(details?.takeIf { it.isNotBlank() }))) }.ok()
suspend fun Api.contact(name: String, email: String, subject: String, message: String) =
    client.post("contact") { auth(); contentType(ContentType.Application.Json); setBody(body("name" to name, "email" to email, "subject" to subject, "message" to message)) }.ok()

// ── Posts ──
suspend fun Api.saved(cursor: String?): Page<Post> = client.get("posts/saved") { auth(); parameter("limit", 20); cursor?.let { parameter("cursor", it) } }.read()
suspend fun Api.explore(sort: String, type: String?, surah: Int?, teachersOnly: Boolean, cursor: String?): Page<Post> = client.get("posts") {
    auth(); parameter("limit", 20); parameter("sort", sort)
    type?.let { parameter("type", it) }; surah?.let { parameter("surah", it) }
    if (teachersOnly) parameter("teachersOnly", "true")
    cursor?.let { parameter("cursor", it) }
}.read()
suspend fun Api.editPost(id: String, content: String, visibility: String): Post =
    client.patch("posts/$id") { auth(); contentType(ContentType.Application.Json); setBody(body("content" to content, "visibility" to visibility)) }.read<PostEnvelope>().post
suspend fun Api.deletePost(id: String) = client.delete("posts/$id") { auth() }.ok()
suspend fun Api.reply(postId: String, parentId: String, content: String): Comment =
    client.post("posts/$postId/comments") { auth(); contentType(ContentType.Application.Json); setBody(body("content" to content, "parentId" to parentId)) }.read<CommentEnvelope>().comment
suspend fun Api.deleteComment(postId: String, commentId: String) = client.delete("posts/$postId/comments/$commentId") { auth() }.ok()

// ── Certificates, reports, student of the month, groups ──
suspend fun Api.myCertificates(): List<Certificate> = client.get("learning/certificates") { auth() }.read<CertificateList>().certificates
suspend fun Api.issuedCertificates(): List<Certificate> = client.get("workspace/certificates") { auth() }.read<CertificateList>().certificates
suspend fun Api.issueCertificate(enrollmentId: String, type: String, title: String, description: String) =
    client.post("workspace/certificates") { auth(); contentType(ContentType.Application.Json); setBody(body("enrollmentId" to enrollmentId, "type" to type, "title" to title, "description" to description)) }.ok()
suspend fun Api.revokeCertificate(id: String) = client.post("workspace/certificates/$id/revoke") { auth() }.ok()
suspend fun Api.checkCertificate(ref: String): CertificateCheck = client.get("certificates/$ref").read()
/** scope: "workspace" (teacher), "learning" (student) or "kids/<childId>" (parent). */
suspend fun Api.monthlyReport(scope: String, enrollmentId: String, month: String): JsonObject {
    val path = when {
        scope == "workspace" -> "workspace/students/$enrollmentId/reports/$month"
        scope == "learning" -> "learning/enrollments/$enrollmentId/reports/$month"
        else -> "kids/children/${scope.removePrefix("kids/")}/enrollments/$enrollmentId/reports/$month"
    }
    return client.get(path) { auth() }.read<ReportEnvelope>().report
}
suspend fun Api.studentsOfMonth(): List<StudentOfMonth> = if (Demo.on) Demo.studentsOfMonth() else client.get("workspace/student-of-month") { auth() }.read<SomList>().items
suspend fun Api.setStudentOfMonth(month: String, enrollmentId: String, reason: String?) =
    client.put("workspace/student-of-month/$month") { auth(); contentType(ContentType.Application.Json); setBody(body("enrollmentId" to enrollmentId, "reason" to omitIfNull(reason?.takeIf { it.isNotBlank() }))) }.ok()
suspend fun Api.createGroup(name: String) = client.post("workspace/groups") { auth(); contentType(ContentType.Application.Json); setBody(body("name" to name)) }.ok()
suspend fun Api.deleteGroup(id: String) = client.delete("workspace/groups/$id") { auth() }.ok()
suspend fun Api.setStudentGroup(studentId: String, groupId: String?) =
    client.patch("workspace/students/$studentId") { auth(); contentType(ContentType.Application.Json); setBody(body("groupId" to groupId)) }.ok()
suspend fun Api.removeStudent(studentId: String) =
    client.patch("workspace/students/$studentId") { auth(); contentType(ContentType.Application.Json); setBody(body("status" to "REMOVED")) }.ok()
suspend fun Api.inviteGuardian(studentId: String, username: String) =
    client.post("workspace/students/$studentId/guardian") { auth(); contentType(ContentType.Application.Json); setBody(body("username" to username.removePrefix("@").lowercase())) }.ok()
suspend fun Api.childOverview(id: String): ChildOverview = client.get("kids/children/$id/overview") { auth() }.read()

// ── Utilities ──
/** Verse + remembrance of the day and the azkar list. The last answer is kept (a few KB) so the
 *  home card and the azkar screen also work offline; a fresh answer replaces it. */
suspend fun Api.daily(): Daily {
    if (Demo.on) return client.get("utilities/daily").read()
    return try {
        client.get("utilities/daily").read<Daily>().also { d -> runCatching { AppState.setPref("daily.v1", json.encodeToString(Daily.serializer(), d)) } }
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e
        AppState.pref("daily.v1")?.let { runCatching { json.decodeFromString(Daily.serializer(), it) }.getOrNull() } ?: throw e
    }
}

// ── Kids extras ──
suspend fun Api.childCertificates(childId: String): List<Certificate> = client.get("kids/$childId/certificates") { auth() }.read<CertificateList>().certificates
suspend fun Api.issueChildCertificate(childId: String, type: String, title: String, description: String): Certificate =
    client.post("kids/$childId/certificates") { auth(); contentType(ContentType.Application.Json); setBody(body("type" to type, "title" to title, "description" to description)) }.read<CertificateEnvelope>().certificate
suspend fun Api.updateChild(id: String, name: String, birthYear: Int?, gender: String?, avatar: String, goal: String?, photoUrl: String? = null): Child =
    client.patch("kids/children/$id") { auth(); contentType(ContentType.Application.Json); setBody(body("name" to name, "birthYear" to birthYear, "gender" to gender, "avatar" to avatar, "goal" to goal?.takeIf { it.isNotBlank() }, "photoUrl" to photoUrl)) }.read<ChildEnvelope>().child
suspend fun Api.unlinkTeacher(childId: String, enrollmentId: String) = client.delete("kids/children/$childId/enrollments/$enrollmentId") { auth() }.ok()

@kotlinx.serialization.Serializable
data class TokenReply(val ok: Boolean = true, val token: String? = null)

@kotlinx.serialization.Serializable
data class HandoffReply(val idToken: String? = null)

/** Google sign-in finished on the website for this app (see auth/google/handoff): null while pending. */
suspend fun Api.claimGoogleHandoff(verifier: String): String? =
    client.post("auth/google/handoff/claim") {
        contentType(ContentType.Application.Json)
        setBody(buildJsonObject { put("verifier", verifier) })
    }.read<HandoffReply>().idToken
