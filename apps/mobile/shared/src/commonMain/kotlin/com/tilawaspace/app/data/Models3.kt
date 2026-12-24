package com.tilawaspace.app.data

import kotlinx.serialization.Serializable

// ── Phase 3: teachers, opportunities, search, messages, evaluations, recitation review, kids, workspace ──

@Serializable
data class TeacherProfile(
    val headline: String? = null,
    val specializations: List<String> = emptyList(),
    val teachingModes: List<String> = emptyList(),
    val teachingLanguages: List<String> = emptyList(),
    val ageGroups: List<String> = emptyList(),
    val isFree: Boolean = false,
    val priceMin: Int? = null,
    val priceMax: Int? = null,
    val currency: String? = null,
    val experienceYears: Int? = null,
    val qualifications: String? = null,
    val availability: String? = null,
    val isVerified: Boolean = false,
)

@Serializable
data class Rating(val average: Double? = null, val count: Int = 0)

@Serializable
data class TeacherCard(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val isVerified: Boolean = false,
    val country: String? = null,
    val city: String? = null,
    val gender: String? = null,
    val bio: String? = null,
    val teacherProfile: TeacherProfile? = null,
    val rating: Rating = Rating(),
)

@Serializable
data class UserReview(val id: String, val rating: Int, val comment: String? = null, val author: UserSummary, val createdAt: String = "")

@Serializable
data class ReviewEnvelope(val review: UserReview)

@Serializable
data class Opportunity(
    val id: String,
    val type: String,
    val title: String,
    val description: String = "",
    val isFree: Boolean = true,
    val isOnline: Boolean = false,
    val country: String? = null,
    val city: String? = null,
    val language: String? = null,
    val ageGroup: String? = null,
    val contactInfo: String? = null,
    val startsAt: String? = null,
    val author: UserSummary,
    val createdAt: String = "",
)

@Serializable
data class OpportunityEnvelope(val opportunity: Opportunity)

@Serializable
data class SearchSurah(val number: Int, val nameAr: String, val nameTranslit: String = "", val ayahs: Int = 0)

@Serializable
data class SearchResult(
    val users: List<UserSummary> = emptyList(),
    val posts: List<Post> = emptyList(),
    val opportunities: List<Opportunity> = emptyList(),
    val surahs: List<SearchSurah> = emptyList(),
)

// Messages

@Serializable
data class ChatUser(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val isTeacher: Boolean = false,
    val isVerified: Boolean = false,
    val lastSeenAt: String? = null,
)

@Serializable
data class ChatMessage(
    val id: String,
    val senderId: String,
    val body: String? = null,
    val mediaUrl: String? = null,
    val mediaKind: String? = null,
    val deleted: Boolean = false,
    val createdAt: String,
)

@Serializable
data class ConversationItem(
    val id: String,
    val other: ChatUser? = null,
    val lastMessage: ChatMessage? = null,
    val lastMessageAt: String? = null,
    val unread: Int = 0,
)

@Serializable
data class Conversation(
    val id: String,
    val other: ChatUser,
    val accepted: Boolean = true,
    val otherAccepted: Boolean = true,
    val otherLastReadAt: String? = null,
    val canSend: Boolean = true,
    val reason: String? = null,
)

@Serializable
data class ConversationEnvelope(val conversation: Conversation)

@Serializable
data class IdResult(val id: String)

@Serializable
data class MessageEnvelope(val message: ChatMessage)

@Serializable
data class MessageUnread(val inbox: Int = 0, val requests: Int = 0)

// Post evaluations

@Serializable
data class Evaluation(
    val id: String,
    val evaluator: UserSummary,
    val pronunciation: Int = 0,
    val tajweed: Int = 0,
    val makharij: Int = 0,
    val fluency: Int = 0,
    val memorization: Int = 0,
    val overall: Int = 0,
    val comment: String? = null,
    val isTeacherReview: Boolean = false,
    val createdAt: String = "",
)

@Serializable
data class EvalSummary(
    val count: Int = 0,
    val pronunciation: Double = 0.0,
    val tajweed: Double = 0.0,
    val makharij: Double = 0.0,
    val fluency: Double = 0.0,
    val memorization: Double = 0.0,
    val overall: Double = 0.0,
)

@Serializable
data class EvalSummaries(val community: EvalSummary? = null, val teachers: EvalSummary? = null)

@Serializable
data class Evaluations(val evaluations: List<Evaluation> = emptyList(), val summary: EvalSummaries = EvalSummaries())

// Recitation review (تسميع)

@Serializable
data class ReviewerUser(
    val id: String,
    val username: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val isTeacher: Boolean = false,
    val isVerified: Boolean = false,
    val city: String? = null,
)

@Serializable
data class Reviewer(
    val user: ReviewerUser,
    val services: List<String> = emptyList(),
    val audience: String = "ALL",
    val languages: List<String> = emptyList(),
    val note: String? = null,
    val completed: Int = 0,
    val rating: Double? = null,
    val ratingCount: Int = 0,
    val isFull: Boolean = false,
)

@Serializable
data class ReviewerList(val data: List<Reviewer> = emptyList())

@Serializable
data class ReviewerProfile(
    val isAvailable: Boolean = false,
    val services: List<String> = emptyList(),
    val audience: String = "ALL",
    val languages: List<String> = emptyList(),
    val maxOpen: Int = 5,
    val note: String? = null,
)

@Serializable
data class ReviewerMe(val eligible: Boolean = false, val profile: ReviewerProfile? = null, val activeLoad: Int = 0)

@Serializable
data class Mistake(val ayah: Int, val type: String, val note: String? = null)

@Serializable
data class RecitationRequest(
    val id: String,
    val status: String,
    val service: String,
    val surahNumber: Int,
    val ayahFrom: Int? = null,
    val ayahTo: Int? = null,
    val message: String? = null,
    val member: UserSummary,
    val reviewer: UserSummary,
    val memberId: String = "",
    val reviewerId: String = "",
    val recordingUrl: String? = null,
    val recordingKind: String? = null,
    val memberNote: String? = null,
    val declineReason: String? = null,
    val resubmitNote: String? = null,
    val attempt: Int = 1,
    val feedbackText: String? = null,
    val feedbackAudioUrl: String? = null,
    val overall: Int? = null,
    val memorization: Int? = null,
    val tajweed: Int? = null,
    val fluency: Int? = null,
    val mistakes: List<Mistake> = emptyList(),
    val memberRating: Int? = null,
    val memberThanks: String? = null,
    val createdAt: String = "",
    val updatedAt: String = "",
)

@Serializable
data class RequestList(val data: List<RecitationRequest> = emptyList())

@Serializable
data class RequestEnvelope(val request: RecitationRequest)

@Serializable
data class ReviewSide(val toAnswer: Int = 0, val toReview: Int = 0, val toRecord: Int = 0, val feedbackReady: Int = 0)

@Serializable
data class ReviewSummary(val reviewer: ReviewSide = ReviewSide(), val member: ReviewSide = ReviewSide())

// Kids

@Serializable
data class KidBadge(val id: String, val earned: Boolean = false)

@Serializable
data class Rewards(
    val totalStars: Int = 0,
    val streak: Int = 0,
    val gamesPlayed: Int = 0,
    val memorized: Int = 0,
    val badges: List<KidBadge> = emptyList(),
)

@Serializable
data class Child(
    val id: String,
    val name: String,
    val birthYear: Int? = null,
    val age: Int? = null,
    val gender: String? = null,
    val avatar: String? = null,
    val photoUrl: String? = null,
    val goal: String? = null,
    val rewards: Rewards? = null,
    val activeTeachers: Int = 0,
)

@Serializable
data class ChildList(val children: List<Child> = emptyList())

@Serializable
data class ChildEnvelope(val child: Child, val rewards: Rewards? = null)

@Serializable
data class ChildSurah(val surahNumber: Int, val status: String)

@Serializable
data class ChildSurahs(val surahs: List<ChildSurah> = emptyList())

@Serializable
data class GameResult(val stars: Int = 0, val rewards: Rewards = Rewards(), val newBadges: List<String> = emptyList())

@Serializable
data class HasPin(val hasPin: Boolean = false, val passwordSet: Boolean = true, val google: Boolean = false)

@Serializable
data class GuardianInvitation(val id: String, val studentName: String = "", val teacher: UserSummary, val group: NamedRef? = null)

@Serializable
data class Invitations(val invitations: List<GuardianInvitation> = emptyList())

@Serializable
data class NamedRef(val id: String = "", val name: String = "")

// Teacher workspace & learning

@Serializable
data class StudentRef(val id: String, val studentName: String = "")

@Serializable
data class Lesson(
    val id: String,
    val title: String,
    val description: String? = null,
    val startsAt: String,
    val durationMin: Int = 60,
    val status: String = "SCHEDULED",
    val location: String? = null,
    val onlineUrl: String? = null,
    val group: NamedRef? = null,
    val enrollment: StudentRef? = null,
    val groupId: String? = null,
    val enrollmentId: String? = null,
)

@Serializable
data class Assessment(
    val id: String,
    val type: String = "DAILY",
    val date: String = "",
    val memorization: Int? = null,
    val recitation: Int? = null,
    val tajweed: Int? = null,
    val revision: Int? = null,
    val commitment: Int? = null,
    val comment: String? = null,
    val enrollment: StudentRef? = null,
)

@Serializable
data class Progress(
    val id: String,
    val surahNumber: Int,
    val ayahFrom: Int? = null,
    val ayahTo: Int? = null,
    val kind: String = "NEW",
    val date: String = "",
    val note: String? = null,
)

@Serializable
data class AttendanceRow(val id: String = "", val enrollmentId: String = "", val status: String, val note: String? = null, val lesson: Lesson? = null)

@Serializable
data class AttendanceStats(val total: Int = 0, val rate: Int? = null, val PRESENT: Int = 0, val ABSENT: Int = 0, val LATE: Int = 0, val EXCUSED: Int = 0)

@Serializable
data class StudentCounts(val total: Int = 0, val active: Int = 0, val pending: Int = 0)

@Serializable
data class Dashboard(
    val students: StudentCounts = StudentCounts(),
    val groups: Int = 0,
    val upcomingLessons: List<Lesson> = emptyList(),
    val attendanceThisMonth: AttendanceStats = AttendanceStats(),
    val recentAssessments: List<Assessment> = emptyList(),
)

@Serializable
data class Group(val id: String, val name: String, val description: String? = null)

@Serializable
data class GroupList(val groups: List<Group> = emptyList())

@Serializable
data class Enrollment(
    val id: String,
    val studentName: String = "",
    val status: String = "ACTIVE",
    val student: UserSummary? = null,
    val teacher: UserSummary? = null,
    val guardianUser: UserSummary? = null,
    val guardianName: String? = null,
    val guardianStatus: String = "NONE",
    val group: NamedRef? = null,
    val memorizationTarget: String? = null,
    val privateNotes: String? = null,
    val assessments: List<Assessment> = emptyList(),
    val progress: List<Progress> = emptyList(),
    val attendance: List<AttendanceRow> = emptyList(),
    val certificates: List<Certificate> = emptyList(),
    val upcomingLessons: List<Lesson> = emptyList(),
    val attendanceThisMonth: AttendanceStats? = null,
)

@Serializable
data class StudentList(val students: List<Enrollment> = emptyList())

@Serializable
data class StudentEnvelope(val student: Enrollment)

@Serializable
data class LessonList(val lessons: List<Lesson> = emptyList())

@Serializable
data class LessonDetail(val lesson: LessonWithAttendance, val students: List<LessonStudent> = emptyList())

@Serializable
data class LessonWithAttendance(
    val id: String,
    val title: String,
    val startsAt: String,
    val durationMin: Int = 60,
    val status: String = "SCHEDULED",
    val location: String? = null,
    val onlineUrl: String? = null,
    val attendance: List<AttendanceRow> = emptyList(),
)

@Serializable
data class LessonStudent(val id: String, val studentName: String = "")

@Serializable
data class EnrollmentList(val enrollments: List<Enrollment> = emptyList())

@Serializable
data class LearningDetail(val enrollment: Enrollment, val upcomingLessons: List<Lesson> = emptyList())

// Google sign-in

@Serializable
data class GoogleProfile(val email: String = "", val displayName: String = "", val username: String = "")

@Serializable
data class GoogleResult(
    val token: String? = null,
    val user: Me? = null,
    val needsProfile: Boolean = false,
    val signupToken: String? = null,
    val profile: GoogleProfile? = null,
)
