package com.tilawaspace.app

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import coil3.ImageLoader
import coil3.compose.setSingletonImageLoaderFactory
import coil3.network.ktor3.KtorNetworkFetcherFactory
import coil3.request.crossfade
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Prayer
import com.tilawaspace.app.data.sharedAudio
import com.tilawaspace.app.ui.*
import com.tilawaspace.app.ui.QiblaScreen
import com.tilawaspace.app.ui.ScreenFrame
import com.tilawaspace.app.ui.SurahScreen
import com.tilawaspace.app.ui.T
import com.tilawaspace.app.ui.t
import com.tilawaspace.app.ui.ComposeScreen
import com.tilawaspace.app.ui.LocalAudio
import com.tilawaspace.app.ui.LocalLang
import com.tilawaspace.app.ui.LocalNav
import com.tilawaspace.app.ui.LoginScreen
import com.tilawaspace.app.ui.MainScreen
import com.tilawaspace.app.ui.Navigator
import com.tilawaspace.app.ui.PostDetailScreen
import com.tilawaspace.app.ui.ProfileScreen
import com.tilawaspace.app.ui.RegisterScreen
import com.tilawaspace.app.ui.Screen
import com.tilawaspace.app.ui.SettingsScreen
import com.tilawaspace.app.ui.Tilawa
import com.tilawaspace.app.ui.TilawaTheme
import com.tilawaspace.app.ui.VerifyEmailScreen

/** The whole app, shared by Android and iOS. */
@Composable
fun App(route: String? = null, navigator: Navigator = remember { Navigator().apply { openRoute(route) } }) {
    setSingletonImageLoaderFactory { ctx ->
        ImageLoader.Builder(ctx).components { add(KtorNetworkFetcherFactory()) }.crossfade(true).build()
    }
    val lang by AppState.lang.collectAsState()
    val theme by AppState.theme.collectAsState()
    val audio = sharedAudio
    // Keep the adhan alerts topped up for the coming days each time the app opens.
    LaunchedEffect(Unit) { runCatching { Prayer.scheduleAlerts(lang) } }
    // Each screen in the back stack keeps its state (tab, scroll position…) while another is on top.
    val saveable = rememberSaveableStateHolder()
    val keys = navigator.stack.map { it.toString() }
    var known by remember { mutableStateOf(setOf<String>()) }
    LaunchedEffect(keys) {
        (known - keys.toSet()).forEach { saveable.removeState(it) }
        known = keys.toSet()
    }

    CompositionLocalProvider(
        LocalLang provides lang,
        LocalLayoutDirection provides if (lang == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr,
        LocalNav provides navigator,
        LocalAudio provides audio,
    ) {
        TilawaTheme(theme) {
            PlatformBackHandler(enabled = navigator.canGoBack) { navigator.pop() }
            Box(Modifier.fillMaxSize().background(Tilawa.colors.bg)) {
                AnimatedContent(targetState = navigator.current, transitionSpec = { fadeIn() togetherWith fadeOut() }) { screen ->
                  saveable.SaveableStateProvider(screen.toString()) {
                    when (screen) {
                        Screen.Main -> MainScreen()
                        is Screen.PostDetail -> PostDetailScreen(screen.id)
                        is Screen.Profile -> ProfileScreen(screen.username)
                        Screen.Compose -> ComposeScreen(onPublished = { navigator.resetToMain() })
                        Screen.Login -> LoginScreen()
                        Screen.Register -> RegisterScreen()
                        Screen.VerifyEmail -> VerifyEmailScreen()
                        Screen.Settings -> SettingsScreen()
                        is Screen.Surah -> SurahScreen(screen.number, screen.ayah)
                        Screen.Qibla -> QiblaScreen()
                        Screen.Notifications -> ScreenFrame(title = t(T.notifications)) { padding -> NotificationsScreen(padding) {} }
                        Screen.Hub -> HubScreen()
                        Screen.Search -> SearchScreen()
                        Screen.Teachers -> TeachersScreen()
                        Screen.Opportunities -> OpportunitiesScreen()
                        is Screen.OpportunityDetail -> OpportunityDetailScreen(screen.id)
                        Screen.NewOpportunity -> NewOpportunityScreen()
                        Screen.Inbox -> InboxScreen()
                        is Screen.Chat -> ChatScreen(screen.id)
                        Screen.Review -> ReviewScreen()
                        is Screen.ReviewRequest -> ReviewRequestScreen(screen.id)
                        is Screen.NewReviewRequest -> NewReviewRequestScreen(screen.reviewerId, screen.name, screen.services)
                        Screen.ReviewerSettings -> ReviewerSettingsScreen()
                        Screen.Kids -> KidsScreen()
                        is Screen.Child -> ChildScreen(screen.id)
                        is Screen.KidsMode -> KidsModeScreen(screen.childId)
                        Screen.Workspace -> WorkspaceScreen()
                        is Screen.WsStudent -> WsStudentScreen(screen.id)
                        is Screen.WsLesson -> WsLessonScreen(screen.id)
                        Screen.NewLesson -> NewLessonScreen()
                        Screen.Learning -> LearningScreen()
                        is Screen.LearningDetail -> LearningDetailScreen(screen.id)
                    }
                  }
                }
            }
        }
    }
}
