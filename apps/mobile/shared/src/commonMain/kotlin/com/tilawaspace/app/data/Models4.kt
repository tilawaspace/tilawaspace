package com.tilawaspace.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

// ── Phase 4: profile & settings, moderation, saved, explore, certificates, reports, utilities ──

@Serializable
data class NotificationPrefs(
    val social: Boolean = true,
    val reviews: Boolean = true,
    val teaching: Boolean = true,
    val email: Boolean = true,
    val push: Boolean = true,
    val messages: Boolean = true,
    val announcements: Boolean = true,
)

@Serializable
data class PrefsEnvelope(val preferences: NotificationPrefs)

@Serializable
data class RecitationRep(val communityAverage: Double? = null, val communityCount: Int = 0, val teacherAverage: Double? = null, val teacherCount: Int = 0)

@Serializable
data class Reputation(val score: Int = 0, val completeness: Int = 0, val recitation: RecitationRep = RecitationRep(), val reviews: Rating = Rating())

@Serializable
data class MeEnvelope(val user: Me)

@Serializable
data class OkDev(val ok: Boolean = true, val devCode: String? = null, val googleOnly: Boolean = false, val alreadySent: Boolean = false)

@Serializable
data class VerificationRequest(val id: String, val kind: String = "", val status: String = "PENDING", val details: String = "", val decisionNote: String? = null, val createdAt: String = "")

@Serializable
data class VerificationList(val requests: List<VerificationRequest> = emptyList())

@Serializable
data class InstitutionCard(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val isVerified: Boolean = false,
    val country: String? = null,
    val city: String? = null,
    val bio: String? = null,
    val rating: Rating = Rating(),
)

@Serializable
data class Certificate(
    val id: String,
    val refNumber: String,
    val type: String = "",
    val title: String = "",
    val description: String = "",
    val recipientName: String = "",
    val issuedAt: String = "",
    val revoked: Boolean = false,
    val issuer: UserSummary? = null,
)

@Serializable
data class CertificateList(val certificates: List<Certificate> = emptyList())

@Serializable
data class CertificateEnvelope(val certificate: Certificate)

@Serializable
data class CertificateCheck(val certificate: Certificate, val valid: Boolean = true)

@Serializable
data class StudentOfMonth(val id: String = "", val month: String = "", val reason: String? = null, val enrollment: StudentRef? = null)

@Serializable
data class SomList(val items: List<StudentOfMonth> = emptyList())

@Serializable
data class ReportEnvelope(val report: JsonObject)

@Serializable
data class DailyRef(val surah: SearchSurah, val ayah: Int)

@Serializable
data class Zikr(val ar: String = "", val en: String = "", val count: Int = 1)

@Serializable
data class Daily(val ayah: DailyRef, val zikr: Zikr, val azkar: List<Zikr> = emptyList())

@Serializable
data class ChildOverview(val child: Child, val enrollments: List<Enrollment> = emptyList(), val rewards: Rewards? = null)
