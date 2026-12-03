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
}

val LocalNav = staticCompositionLocalOf<Navigator> { error("Navigator not provided") }

@Composable
fun nav(): Navigator = LocalNav.current
