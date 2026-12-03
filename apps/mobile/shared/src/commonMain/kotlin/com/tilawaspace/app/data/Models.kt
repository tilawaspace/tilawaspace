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
    val isFollowing: Boolean = false,
)

@Serializable
data class ProfileEnvelope(val user: Profile)

@Serializable
data class ApiErrorDetail(val code: String? = null, val message: String = "")

@Serializable
data class ApiErrorBody(val error: ApiErrorDetail)
