package com.tilawaspace.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/** Shapes returned by the TilawaSpace API (https://tilawaspace.com/api/v1). Unknown fields are ignored. */

@Serializable
data class UserSummary(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val accountType: String = "PERSONAL",
    val isTeacher: Boolean = false,
    val isVerified: Boolean = false,
    val country: String? = null,
)

@Serializable
data class MyInstitutionProfile(
    val address: String? = null,
    val website: String? = null,
    val programs: String? = null,
    val registrationInfo: String? = null,
    val socialLinks: Map<String, String>? = null,
)

@Serializable
data class Me(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val email: String = "",
    val emailVerified: Boolean = true,
    val role: String = "USER",
    val bio: String? = null,
    val locale: String = "ar",
    val accountType: String = "PERSONAL",
    val isTeacher: Boolean = false,
    val isVerified: Boolean = false,
    val hasPassword: Boolean = true,
    val coverUrl: String? = null,
    val country: String? = null,
    val city: String? = null,
    val gender: String? = null,
    val isPrivate: Boolean = false,
    val messagePrivacy: String? = null,
    val contactEmail: String? = null,
    val contactPhone: String? = null,
    val showContact: Boolean = false,
    val googleLinked: Boolean = false,
    val teacherProfile: TeacherProfile? = null,
    val notificationPrefs: NotificationPrefs? = null,
    val languages: List<String> = emptyList(),
    val interests: List<String> = emptyList(),
    val institutionProfile: MyInstitutionProfile? = null,
) {
    fun summary() = UserSummary(id, username, displayName, avatarUrl, accountType, isTeacher, isVerified)
}

@Serializable
data class Post(
    val id: String,
    val author: UserSummary,
    val type: String = "TEXT",
    val content: String = "",
    val mediaUrl: String? = null,
    val mediaKind: String? = null,
    /** Several photos (2–10); mediaUrl is the first. */
    val images: List<String> = emptyList(),
    val surahNumber: Int? = null,
    val ayahFrom: Int? = null,
    val ayahTo: Int? = null,
    val visibility: String = "PUBLIC",
    val evaluationEnabled: Boolean = false,
    val likeCount: Int = 0,
    val commentCount: Int = 0,
    val evaluationCount: Int = 0,
    val likedByMe: Boolean = false,
    val bookmarkedByMe: Boolean = false,
    val createdAt: String,
    /** Set on COMPETITION posts. */
    val competition: Competition? = null,
)

@Serializable
data class Comment(
    val id: String,
    val author: UserSummary,
    val content: String,
    val parentId: String? = null,
    val createdAt: String,
)

@Serializable
data class NotificationItem(
    val id: String,
    val type: String,
    val actor: UserSummary? = null,
    val entityId: String? = null,
    val data: JsonObject? = null,
    val readAt: String? = null,
    val createdAt: String,
)

@Serializable
data class Page<T>(val data: List<T>, val nextCursor: String? = null)

@Serializable
data class Verification(val devCode: String? = null)

@Serializable
data class AuthResponse(val token: String, val user: Me, val verification: Verification? = null)

/** Signing in on a TV with a code entered on a phone (tilawaspace.com/tv). */
@kotlinx.serialization.Serializable
data class TvPairing(
    val code: String, val deviceToken: String, val expiresIn: Int = 600, val interval: Int = 3, val url: String = "https://tilawaspace.com/tv",
    /** The QR (rows of "0"/"1" modules) opening tilawaspace.com/tv with this code: scanned with the phone's camera. */
    val link: String? = null, val qr: List<String>? = null,
)

@kotlinx.serialization.Serializable
data class TvPoll(val status: String, val token: String? = null, val user: Me? = null)

@Serializable
data class UserEnvelope(val user: Me)

@Serializable
data class PostEnvelope(val post: Post)

@Serializable
data class CommentEnvelope(val comment: Comment)

@Serializable
data class LikeResult(val likeCount: Int = 0)

@Serializable
data class UnreadCount(val count: Int = 0)

@Serializable
data class Stats(val followers: Int = 0, val following: Int = 0, val posts: Int = 0)

@Serializable
data class Profile(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val coverUrl: String? = null,
    val bio: String? = null,
    val country: String? = null,
    val city: String? = null,
    val accountType: String = "PERSONAL",
    val isTeacher: Boolean = false,
    val isVerified: Boolean = false,
    val createdAt: String = "",
    val stats: Stats = Stats(),
    /** A private account whose posts this viewer can't see (not following / signed out). */
    val postsLocked: Boolean = false,
    val isFollowing: Boolean = false,
    val teacherProfile: TeacherProfile? = null,
    val canMessage: Boolean = false,
    val messageBlockedReason: String? = null,
    val contactEmail: String? = null,
    val contactPhone: String? = null,
    val reputation: Reputation? = null,
)

@Serializable
data class ProfileEnvelope(val user: Profile)

@Serializable
data class ApiErrorDetail(val code: String? = null, val message: String = "")

@Serializable
data class ApiErrorBody(val error: ApiErrorDetail)

// ── Phase 2: Quran, prayer times, uploads, live counters ──

@Serializable
data class SurahText(val n: Int, val name: String = "", val type: String = "", val ayahs: List<String> = emptyList())

@Serializable
data class City(val id: String, val nameAr: String, val nameEn: String, val country: String = "", val lat: Double = 0.0, val lng: Double = 0.0, val tz: String = "")

@Serializable
data class CityList(val cities: List<City> = emptyList())

@Serializable
data class PrayerTime(val iso: String, val local: String)

@Serializable
data class Hijri(val formatted: String = "", val day: Int = 0, val month: Int = 0, val year: Int = 0)

@Serializable
data class PrayerTimes(
    val date: String,
    val hijri: Hijri = Hijri(),
    val method: String = "",
    val times: Map<String, PrayerTime> = emptyMap(),
    val tomorrowFajr: PrayerTime? = null,
    val qibla: Double = 0.0,
)

@Serializable
data class UploadResult(val id: String = "", val url: String, val kind: String, val size: Long = 0)

@Serializable
data class LiveCount(val id: String, val likeCount: Int = 0, val commentCount: Int = 0, val evaluations: Int = 0)

@Serializable
data class LiveCounts(val counts: List<LiveCount> = emptyList())

/** The adhan recorded in the user's own voice (private to them until shared as a post). */
@Serializable
data class VoiceAdhan(val id: String, val title: String = "", val url: String, val durationSec: Int = 0, val fajr: Boolean = false, val postId: String? = null, val createdAt: String = "")

@Serializable
data class VoiceAdhanList(val adhans: List<VoiceAdhan> = emptyList())

@Serializable
data class VoiceAdhanEnvelope(val adhan: VoiceAdhan)
