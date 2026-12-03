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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import coil3.ImageLoader
import coil3.compose.setSingletonImageLoaderFactory
import coil3.network.ktor3.KtorNetworkFetcherFactory
import coil3.request.crossfade
import com.tilawaspace.app.data.AppState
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
fun App(navigator: Navigator = remember { Navigator() }) {
    setSingletonImageLoaderFactory { ctx ->
        ImageLoader.Builder(ctx).components { add(KtorNetworkFetcherFactory()) }.crossfade(true).build()
    }
    val lang by AppState.lang.collectAsState()
    val theme by AppState.theme.collectAsState()
    val audio = remember { AudioPlayer() }
    DisposableEffect(Unit) { onDispose { audio.release() } }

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
                    when (screen) {
                        Screen.Main -> MainScreen()
                        is Screen.PostDetail -> PostDetailScreen(screen.id)
                        is Screen.Profile -> ProfileScreen(screen.username)
                        Screen.Compose -> ComposeScreen(onPublished = { navigator.resetToMain() })
                        Screen.Login -> LoginScreen()
                        Screen.Register -> RegisterScreen()
                        Screen.VerifyEmail -> VerifyEmailScreen()
                        Screen.Settings -> SettingsScreen()
                    }
                }
            }
        }
    }
}
