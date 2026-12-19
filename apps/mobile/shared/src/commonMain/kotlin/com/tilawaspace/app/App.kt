package com.tilawaspace.app

import com.tilawaspace.app.data.daily
import androidx.compose.runtime.DisposableEffect
import com.tilawaspace.app.data.DeepLinks
import com.tilawaspace.app.data.Push
import com.tilawaspace.app.data.Live
import com.tilawaspace.app.data.Realtime
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.Alignment
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.statusBars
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
    // Live updates while the app is in the foreground; push token for the signed-in member.
    val lifecycle = androidx.lifecycle.compose.LocalLifecycleOwner.current.lifecycle
    DisposableEffect(lifecycle) {
        val obs = androidx.lifecycle.LifecycleEventObserver { _, ev ->
            when (ev) {
                androidx.lifecycle.Lifecycle.Event.ON_START -> { Realtime.start(); Live.refresh() }
                androidx.lifecycle.Lifecycle.Event.ON_STOP -> Realtime.stop()
                else -> {}
            }
        }
        lifecycle.addObserver(obs)
        onDispose { lifecycle.removeObserver(obs); Realtime.stop() }
    }
    LaunchedEffect(Unit) { Push.register() }
    // Back online: reconnect live updates and refresh what was loaded while offline (lists refresh themselves).
    LaunchedEffect(Unit) {
        Network.start()
        var was = Network.online.value
        Network.online.collect { now ->
            if (now && !was) {
                Realtime.restartIfRunning()
                com.tilawaspace.app.data.QuranPlayer.onReconnect()
                runCatching { Live.refresh() }
                runCatching { com.tilawaspace.app.data.DailyStore.refresh() }
                runCatching { Prayer.prefetch(lang) }
            }
            was = now
        }
    }
    // Notification taps open the matching screen.
    val pendingLink by DeepLinks.pending.collectAsState()
    LaunchedEffect(pendingLink) { pendingLink?.let { navigator.openLink(it); DeepLinks.consumed() } }
    // The adhan needs "Alarms & reminders" (off by default on Android 14+ for store installs): ask at once.
    var askExact by remember { mutableStateOf(false) }
    // Keep the adhan alerts topped up for the coming days each time the app opens.
    LaunchedEffect(Unit) {
        if (Prayer.alertsOn && Prayer.place() != null) PrayerAlarms.requestPermission()
        if (!com.tilawaspace.app.ui.onTv && Prayer.alertsOn && Prayer.place() != null && com.tilawaspace.app.data.Adhan.full && !PrayerAlarms.exactAllowed()) askExact = true
        // "My location" saved without a name: look up the short place name (for the prayer screen and widget).
        Prayer.place()?.let { p ->
            if (AppState.pref("prayer.city") == null && (p.label.isBlank() || p.label == "موقعي الحالي" || p.label == "My location"))
                runCatching { Prayer.nameSavedLocation(p.lat, p.lng, lang) }
        }
        runCatching { Prayer.scheduleAlerts(lang) }
        runCatching { com.tilawaspace.app.data.DhikrReminder.apply() }
        runCatching { Prayer.prefetch(lang) }
        // Remembrances for the widget.
        runCatching { AppState.api.daily() }.onSuccess { d ->
            val arr = kotlinx.serialization.json.JsonArray(d.azkar.map { z ->
                kotlinx.serialization.json.buildJsonObject {
                    put("ar", kotlinx.serialization.json.JsonPrimitive(z.ar)); put("en", kotlinx.serialization.json.JsonPrimitive(z.en)); put("count", kotlinx.serialization.json.JsonPrimitive(z.count))
                }
            })
            Widgets.saveAzkar(kotlinx.serialization.json.buildJsonObject { put("lang", kotlinx.serialization.json.JsonPrimitive(lang)); put("items", arr) }.toString())
        }
    }
    // Each screen in the back stack keeps its state (tab, scroll position…) while another is on top.
    val saveable = rememberSaveableStateHolder()
    // First launch: the introduction (with accepting the terms). Skipped when opened for a specific screen (widget, link).
    // (A TV skips it: its swipe pages are made for touch; the TV home links the terms instead.)
    var introDone by remember { mutableStateOf(com.tilawaspace.app.ui.onTv || AppState.pref("introDone") == "1" || (!route.isNullOrBlank() && !route.endsWith("intro"))) }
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
            if (!introDone) {
                com.tilawaspace.app.ui.IntroScreen(onDone = { AppState.setPref("introDone", "1"); introDone = true })
                return@TilawaTheme
            }
            PlatformBackHandler(enabled = navigator.canGoBack) { navigator.pop() }
            if (askExact) {
                val ar = lang == "ar"
                androidx.compose.material3.AlertDialog(
                    onDismissRequest = { askExact = false },
                    title = { androidx.compose.material3.Text(if (ar) "اسمح بتشغيل الأذان في وقته" else "Let the adhan play on time") },
                    text = { androidx.compose.material3.Text(if (ar) "ليُرفع الأذان بالصوت في وقته حتى والهاتف مقفول، فعّل إذن «المنبهات والتذكيرات» للتطبيق. مرة واحدة فقط." else "So the adhan sounds on time even when the phone is locked, allow \"Alarms & reminders\" for the app. Just once.") },
                    confirmButton = { androidx.compose.material3.Button(onClick = { askExact = false; PrayerAlarms.requestExact() }) { androidx.compose.material3.Text(if (ar) "السماح الآن" else "Allow now") } },
                    dismissButton = { androidx.compose.material3.TextButton(onClick = { askExact = false }) { androidx.compose.material3.Text(if (ar) "لاحقًا" else "Later") } },
                )
            }
            // Kids mode is locked on: whatever opened the app (restart, notification, link), the child's screen
            // is shown until a parent leaves it with the PIN.
            val kidsLock by com.tilawaspace.app.data.KidsLock.active.collectAsState()
            val signedIn by AppState.me.collectAsState()
            LaunchedEffect(signedIn?.id) { com.tilawaspace.app.data.KidsLock.reload() }
            kidsLock?.let { child ->
                if (signedIn != null && navigator.current !is com.tilawaspace.app.ui.Screen.KidsMode) {
                    LaunchedEffect(child) { navigator.push(com.tilawaspace.app.ui.Screen.KidsMode(child)) }
                }
            }
            LaunchedEffect(Unit) { com.tilawaspace.app.data.AppStore.appOpened() }
            com.tilawaspace.app.ui.AppUpdateDialog()
            Box(Modifier.fillMaxSize().background(Tilawa.colors.bg)) {
              // The connection strip sits at the top and pushes the screen down (it never covers the content).
              androidx.compose.foundation.layout.Column(Modifier.fillMaxSize()) {
                com.tilawaspace.app.ui.NetworkBanner()
                val strip by com.tilawaspace.app.ui.NetworkStrip.visible.collectAsState()
                Box(
                    Modifier.weight(1f).fillMaxWidth().then(
                        if (strip) Modifier.consumeWindowInsets(androidx.compose.foundation.layout.WindowInsets.statusBars) else Modifier,
                    ),
                ) {
                AnimatedContent(targetState = navigator.current, transitionSpec = { fadeIn() togetherWith fadeOut() }) { screen ->
                  saveable.SaveableStateProvider(screen.toString()) {
                    when (screen) {
                        Screen.Main -> MainScreen()
                        Screen.TvHome -> com.tilawaspace.app.ui.TvHomeScreen()
                        Screen.TvTeacher -> com.tilawaspace.app.ui.TvTeacherScreen()
                        Screen.TvSignIn -> com.tilawaspace.app.ui.TvSignInScreen()
                        Screen.TvProfiles -> com.tilawaspace.app.ui.TvProfilesScreen()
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
                        Screen.EditProfile -> EditProfileScreen()
                        Screen.TeacherProfile -> TeacherProfileScreen()
                        Screen.InstitutionProfile -> com.tilawaspace.app.ui.InstitutionProfileScreen()
                        Screen.NotificationPrefs -> NotificationPrefsScreen()
                        Screen.Security -> SecurityScreen()
                        Screen.DeleteAccount -> SecurityScreen(openDelete = true)
                        Screen.Verification -> VerificationScreen()
                        Screen.Contact -> ContactScreen()
                        Screen.ForgotPassword -> ForgotPasswordScreen()
                        Screen.Saved -> SavedScreen()
                        is Screen.FollowList -> FollowListScreen(screen.username, screen.kind)
                        is Screen.Competition -> CompetitionScreen(screen.id)
                        is Screen.CompetitionForm -> CompetitionFormScreen(screen.id)
                        Screen.ExplorePosts -> ExplorePostsScreen()
                        Screen.Institutions -> InstitutionsScreen()
                        Screen.MyCertificates -> MyCertificatesScreen()
                        is Screen.CertificateCheck -> CertificateCheckScreen(screen.ref)
                        Screen.WsCertificates -> WsCertificatesScreen()
                        is Screen.Report -> MonthlyReportScreen(screen.scope, screen.enrollmentId)
                        Screen.Azkar -> AzkarScreen()
                        Screen.Tasbih -> com.tilawaspace.app.ui.TasbihScreen()
                        Screen.DailyTasks -> com.tilawaspace.app.ui.DailyTasksScreen()
                        Screen.MyAdhan -> com.tilawaspace.app.ui.MyAdhanScreen()
                        Screen.Zakat -> ZakatScreen()
                        Screen.Prayer -> ScreenFrame(title = t(T.prayerTimes)) { padding -> PrayerScreen(padding) }
                        is Screen.Legal -> com.tilawaspace.app.ui.LegalScreen(screen.kind)
                        Screen.Offline -> com.tilawaspace.app.ui.OfflineScreen()
                        is Screen.GoogleComplete -> GoogleCompleteScreen(screen.signupToken, screen.name, screen.username, screen.provider)
                    }
                  }
                }
                }
              }
                com.tilawaspace.app.ui.AdhanStopBanner(Modifier.align(Alignment.TopCenter))
            }
        }
    }
}
