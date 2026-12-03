package com.tilawaspace.app.ui

import androidx.compose.runtime.Composable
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
}

/** Simple, predictable back stack (no reflection, works the same on Android and iOS). */
class Navigator {
    val stack = mutableStateListOf<Screen>(Screen.Main)
    val current: Screen get() = stack.last()
    val canGoBack: Boolean get() = stack.size > 1

    fun push(screen: Screen) { if (stack.last() != screen) stack.add(screen) }
    fun pop() { if (stack.size > 1) stack.removeAt(stack.lastIndex) }
    /** Replace the current screen (e.g. Login → Register). */
    fun replace(screen: Screen) { stack[stack.lastIndex] = screen }
    fun resetToMain() { stack.clear(); stack.add(Screen.Main) }

    /** Bottom tab shown first (0 Home, 1 Quran, 3 Prayer, 4 Profile). */
    var startTab = 0

    /**
     * Opens a screen from a launch route (Android intent extra "open", iOS launch argument "-open"),
     * e.g. "quran", "prayer", "surah:36", "qibla", "prayer@30.0444,31.2357,Africa/Cairo,Cairo".
     */
    fun openRoute(route: String?) {
        val r = route?.trim().orEmpty()
        if (r.isEmpty()) return
        when {
            r == "quran" -> startTab = 1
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
        }
    }
}

val LocalNav = staticCompositionLocalOf<Navigator> { error("Navigator not provided") }

@Composable
fun nav(): Navigator = LocalNav.current
