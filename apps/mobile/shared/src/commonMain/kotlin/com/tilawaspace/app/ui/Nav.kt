package com.tilawaspace.app.ui

import androidx.compose.runtime.Composable
import com.tilawaspace.app.data.AppState
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.staticCompositionLocalOf

/** App destinations. */
sealed interface Screen {
    data object Main : Screen
    data class PostDetail(val id: String) : Screen
    data class Profile(val username: String) : Screen
    data object Compose : Screen
    data object Login : Screen
    data object Register : Screen
    data object VerifyEmail : Screen
    data object Settings : Screen
    data class Surah(val number: Int, val ayah: Int = 1) : Screen
    data object Qibla : Screen
    data object Notifications : Screen
    // Phase 3
    data object Hub : Screen
    data object Search : Screen
    data object Teachers : Screen
    data object Opportunities : Screen
    data class OpportunityDetail(val id: String) : Screen
    data object NewOpportunity : Screen
    data object Inbox : Screen
    data class Chat(val id: String) : Screen
    data object Review : Screen
    data class ReviewRequest(val id: String) : Screen
    data class NewReviewRequest(val reviewerId: String, val name: String, val services: String) : Screen
    data object ReviewerSettings : Screen
    data object Kids : Screen
    data class Child(val id: String) : Screen
    data class KidsMode(val childId: String) : Screen
    data object Workspace : Screen
    data class WsStudent(val id: String) : Screen
    data class WsLesson(val id: String) : Screen
    data object NewLesson : Screen
    data object Learning : Screen
    data class LearningDetail(val id: String) : Screen
    data object EditProfile : Screen
    data object TeacherProfile : Screen
    data object InstitutionProfile : Screen
    data object NotificationPrefs : Screen
    data object Security : Screen
    data object DeleteAccount : Screen
    data object Verification : Screen
    data object Contact : Screen
    data object ForgotPassword : Screen
    data object Saved : Screen
    data class FollowList(val username: String, val kind: String) : Screen
    data class Competition(val id: String) : Screen
    data class CompetitionForm(val id: String? = null) : Screen
    data object ExplorePosts : Screen
    data object Institutions : Screen
    data object MyCertificates : Screen
    data class CertificateCheck(val ref: String) : Screen
    data object WsCertificates : Screen
    data class Report(val scope: String, val enrollmentId: String) : Screen
    data object Azkar : Screen
    data object Tasbih : Screen
    data object DailyTasks : Screen
    data object MyAdhan : Screen
    data object Zakat : Screen
    data object Sakina : Screen
    data object Prayer : Screen
    data class Legal(val kind: String) : Screen
    data object Offline : Screen
    // Android TV
    data object TvHome : Screen
    data object TvTeacher : Screen
    data object TvSignIn : Screen
    data object TvProfiles : Screen
    data class GoogleComplete(val signupToken: String, val name: String, val username: String, val provider: String = "google") : Screen
}

/** Simple, predictable back stack (no reflection, works the same on Android and iOS). */
class Navigator {
    // A TV opens on its own home (big cards for the remote).
    val stack = mutableStateListOf<Screen>(if (onTv) Screen.TvProfiles else Screen.Main)
    val current: Screen get() = stack.last()
    val canGoBack: Boolean get() = stack.size > 1

    fun push(screen: Screen) { if (stack.last() != screen) stack.add(screen) }
    fun pop() { if (stack.size > 1) stack.removeAt(stack.lastIndex) }
    /** Replace the current screen (e.g. Login → Register). */
    fun replace(screen: Screen) { stack[stack.lastIndex] = screen }
    fun resetToMain() { stack.clear(); stack.add(if (onTv) Screen.TvProfiles else Screen.Main) }

    /** Opens the screen for a website path from a notification ("/p/1", "/messages/2", "/u/ali"…). */
    fun openLink(link: String) {
        val path = link.substringAfter("tilawaspace.com").substringBefore('?').trimEnd('/')
        val parts = path.split('/').filter { it.isNotEmpty() }
        val screen: Screen = when (parts.getOrNull(0)) {
            "p" -> parts.getOrNull(1)?.let { Screen.PostDetail(it) } ?: Screen.Notifications
            "u" -> parts.getOrNull(1)?.let { Screen.Profile(it) } ?: Screen.Notifications
            "messages" -> parts.getOrNull(1)?.let { Screen.Chat(it) } ?: Screen.Inbox
            "review" -> parts.getOrNull(1)?.let { Screen.ReviewRequest(it) } ?: Screen.Review
            "learning" -> parts.getOrNull(1)?.let { Screen.LearningDetail(it) } ?: Screen.Learning
            "kids" -> parts.getOrNull(1)?.let { Screen.Child(it) } ?: Screen.Kids
            "workspace" -> parts.getOrNull(2)?.let { Screen.WsStudent(it) } ?: Screen.Workspace
            "opportunities" -> parts.getOrNull(1)?.let { Screen.OpportunityDetail(it) } ?: Screen.Opportunities
            "competitions" -> parts.getOrNull(1)?.takeIf { it != "new" }?.let { Screen.Competition(it) } ?: Screen.CompetitionForm()
            "connections" -> AppState.me.value?.username?.let { Screen.FollowList(it, if (link.contains("following")) "following" else "followers") } ?: Screen.Login
            "certificates" -> Screen.CertificateCheck(parts.getOrNull(1) ?: "")
            "settings" -> Screen.Settings
            "terms" -> Screen.Legal("terms")
            "privacy" -> Screen.Legal("privacy")
            "zakat" -> Screen.Zakat
            "azkar" -> Screen.Azkar
            "tasbih" -> Screen.Tasbih
            "tasks" -> Screen.DailyTasks
            "myadhan" -> Screen.MyAdhan
            "sakina" -> Screen.Sakina
            "prayer", "utilities" -> Screen.Prayer
            "saved" -> Screen.Saved
            "teachers" -> Screen.Teachers
            "institutions" -> Screen.Institutions
            "explore" -> Screen.ExplorePosts
            "quran" -> parts.getOrNull(1)?.toIntOrNull()?.let { Screen.Surah(it, 1) } ?: Screen.Main
            else -> Screen.Notifications
        }
        if (screen != Screen.Main) push(screen)
    }

    /** Bottom tab shown first (0 Home, 1 Quran, 3 Prayer, 4 Profile). */
    var startTab = 0

    /**
     * Opens a screen from a launch route (Android intent extra "open", iOS launch argument "-open"),
     * e.g. "quran", "prayer", "surah:36", "qibla", "prayer@30.0444,31.2357,Africa/Cairo,Cairo".
     */
    fun openRoute(route: String?) {
        var r = route?.trim().orEmpty()
        // "en|home" / "ar|home": open in that language (used for store screenshots).
        if (r.length > 3 && r[2] == '|' && r.take(2) in setOf("ar", "en")) {
            com.tilawaspace.app.data.AppState.setLang(r.take(2)); r = r.drop(3)
        }
        // "demo|…": the real screens with sample content (store screenshots).
        if (r.startsWith("demo|")) { com.tilawaspace.app.data.Demo.on = true; r = r.drop(5) }
        if (r.isEmpty()) return
        when {
            r == "home" -> {}
            r == "quran" -> startTab = 1
            // Opens a surah and starts its recitation — used to record the store's background-playback demo.
            r.startsWith("quranplay-") -> {
                val n = r.substringAfter("quranplay-").toIntOrNull()?.coerceIn(1, 114) ?: 1
                push(Screen.Surah(n)); com.tilawaspace.app.data.QuranPlayer.play(n, 1)
            }
            // Rings the real prayer-time adhan 5 seconds from now (same alarm path) — used by the automated check.
            // Sunrise reminder 5 seconds from now (a notification only, never the adhan) — automated check.
            r == "sunrisetest" -> {
                com.tilawaspace.app.PrayerAlarms.schedule(listOf(com.tilawaspace.app.PrayerAlert(kotlinx.datetime.Clock.System.now().toEpochMilliseconds() + 5000, "حان الآن موعد الشروق", "TilawaSpace", adhan = false)))
                push(Screen.Prayer)
            }
            r == "adhantest" || r == "adhantest-fajr" -> { com.tilawaspace.app.PrayerAlarms.test(fajr = r.endsWith("fajr"), seconds = 5); push(Screen.Prayer) }
            r.startsWith("prayer") -> {
                startTab = 3
                r.substringAfter('@', "").split(',').takeIf { it.size >= 4 }?.let { (lat, lng, tz, label) ->
                    val la = lat.toDoubleOrNull(); val ln = lng.toDoubleOrNull()
                    if (la != null && ln != null) {
                        com.tilawaspace.app.data.Prayer.setLocation(la, ln, label)
                        com.tilawaspace.app.data.AppState.setPref("prayer.tz", tz)
                    }
                }
            }
            r.startsWith("surah:") -> r.removePrefix("surah:").split(':').let { p ->
                p[0].toIntOrNull()?.takeIf { it in 1..114 }?.let { push(Screen.Surah(it, p.getOrNull(1)?.toIntOrNull() ?: 1)) }
            }
            r == "qibla" -> push(Screen.Qibla)
            r == "compose" -> push(Screen.Compose)
            r == "hub" -> push(Screen.Hub)
            r == "search" -> push(Screen.Search)
            r == "teachers" -> push(Screen.Teachers)
            r == "opportunities" -> push(Screen.Opportunities)
            r == "inbox" -> push(Screen.Inbox)
            r == "review" -> push(Screen.Review)
            r == "kids" -> push(Screen.Kids)
            r == "workspace" -> push(Screen.Workspace)
            r == "learning" -> push(Screen.Learning)
            r == "editprofile" -> push(Screen.EditProfile)
            r == "settings" -> push(Screen.Settings)
            r == "explore" -> push(Screen.ExplorePosts)
            r == "institutions" -> push(Screen.Institutions)
            r == "azkar" -> push(Screen.Azkar)
            r == "tasbih" -> push(Screen.Tasbih)
            r == "tasks" -> push(Screen.DailyTasks)
            r == "myadhan" -> push(Screen.MyAdhan)
            r == "sakina" -> push(Screen.Sakina)
            r == "zakat" -> push(Screen.Zakat)
            r == "offline" -> push(Screen.Offline)
            r.startsWith("opportunity:") -> push(Screen.OpportunityDetail(r.removePrefix("opportunity:")))
            r.startsWith("profile:") -> push(Screen.Profile(r.removePrefix("profile:")))
            r.startsWith("kidsmode:") -> r.removePrefix("kidsmode:").split(":", limit = 2).let { p -> com.tilawaspace.app.data.Demo.kidsOpen = p.getOrNull(1); push(Screen.KidsMode(p[0])) }
            r.startsWith("post:") -> push(Screen.PostDetail(r.removePrefix("post:")))
        }
    }
}

val LocalNav = staticCompositionLocalOf<Navigator> { error("Navigator not provided") }

@Composable
fun nav(): Navigator = LocalNav.current
