package com.tilawaspace.app

import androidx.compose.runtime.Composable
import kotlinx.coroutines.flow.StateFlow

/** Platform-specific pieces (Android / iOS). */
expect fun shareText(text: String)

expect fun openUrl(url: String)

/** System back gesture/button (Android); no-op where the platform has none. */
@Composable
expect fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit)

/** Plays one recitation or audio post at a time. [onDone] runs when the audio ends (or fails). */
expect class AudioPlayer() {
    val playingUrl: StateFlow<String?>
    /** The track loaded in the player (playing or paused). */
    val loadedUrl: StateFlow<String?>
    fun play(url: String, onDone: (ok: Boolean) -> Unit = {})
    /** The track to play right after the current one, prepared ahead so there is no gap (null clears it).
     *  When it starts, the current track's onDone(true) runs; calling play() with this url then just continues. */
    fun setNext(url: String?)
    fun pause()
    fun release()
    /** Position and length of the loaded track in ms (0 when unknown). */
    fun positionMs(): Long
    fun durationMs(): Long
    fun seekTo(ms: Long)
    /** Playback speed (0.75 – 2.0). */
    fun setSpeed(speed: Float)
}

/** Records a recitation to a temporary .m4a file (AAC). */
expect class AudioRecorder() {
    /** Start recording; false when the microphone is unavailable or not allowed. */
    fun start(): Boolean
    /** Stop and return the recording's bytes (null if nothing was recorded). */
    fun stop(): ByteArray?
    fun cancel()
}

/** Asks for microphone access, then calls back with the answer. */
@Composable
expect fun rememberMicrophonePermission(onResult: (Boolean) -> Unit): () -> Unit

/** Launches the device camera to take a photo; returns the JPEG bytes or null if cancelled. */
@Composable
expect fun rememberCameraLauncher(onResult: (ByteArray?) -> Unit): () -> Unit

/** Phone compass: heading of the top of the phone from true north, in degrees (null = no compass). */
expect class Compass() {
    /** Degrees from TRUE north (declination applied), tilt-compensated; null = no compass on this device. */
    val heading: StateFlow<Double?>
    /** The magnetometer reports low accuracy: ask for a figure-8 calibration, away from metal and magnets. */
    val needsCalibration: StateFlow<Boolean>
    fun start(lat: Double, lng: Double)
    fun stop()
}

/** Prayer-time alerts that fire even when the app is closed. */
/** One prayer-time alert: [adhan] = play the adhan (false = a notification with the normal sound). */
data class PrayerAlert(val at: Long, val title: String, val body: String, val adhan: Boolean = true)

expect object PrayerAlarms {
    /** Ask for notification permission where needed (iOS, Android 13+). */
    fun requestPermission()
    /** Replace all scheduled alerts. */
    fun schedule(alerts: List<PrayerAlert>)
    fun cancelAll()
    /** Sound at prayer time: [full] plays the adhan recording ([file] on the phone, else [url]); otherwise a
     *  notification sound. [fajrFile]/[fajrUrl]: the Fajr adhan (null = the same voice at Fajr). */
    fun setSound(full: Boolean, file: String?, url: String?, fajrFile: String?, fajrUrl: String?)
    /** The phone lets the app ring at the exact minute (Android 12+: "Alarms & reminders"). Without it the
     *  system may delay the alert and refuse to start the adhan sound from the background. */
    /** The adhan is sounding right now (Android); the app shows a big stop banner. */
    val adhanPlaying: StateFlow<Boolean>
    fun stopAdhan()
    /** Notifications are allowed for the app (the adhan notification with its stop button needs this). */
    fun notificationsEnabled(): Boolean
    fun openNotificationSettings()
    fun exactAllowed(): Boolean
    /** Opens the system screen where "Alarms & reminders" is allowed for the app. */
    fun requestExact()
    /** The phone may stop the app in the background to save battery (some brands do this aggressively). */
    fun batteryRestricted(): Boolean
    fun openBatterySettings()
    /** Rings the real prayer-time adhan through the same alarm path in [seconds] seconds (to check it works). */
    fun test(fajr: Boolean, seconds: Int = 10)
}

/** Asks for location access; calls back with (lat, lng) or null. */
@Composable
expect fun rememberLocationRequest(onResult: (Pair<Double, Double>?) -> Unit): () -> Unit

/**
 * Re-encodes a picked photo as JPEG (upright, longest side ≤ [maxSide]) — iPhone photos are often HEIC,
 * which the server doesn't accept, and smaller files upload faster. Null if it isn't a readable image.
 */
expect fun imageToJpeg(bytes: ByteArray, maxSide: Int = 2048): ByteArray?

/** Platform side of push notifications. */
/**
 * "Remember Allah / blessings on the Prophet ﷺ" reminders (see DhikrReminder): a notification that plays a
 * short recited verse every [everyMin] minutes between [fromHour] and [toHour], even with the phone locked.
 */
expect object DhikrAlarms {
    fun apply(on: Boolean, kind: String, everyMin: Int, fromHour: Int, toHour: Int)
    /** Hear the reminder's sound now ([kind]: "salah" or "zikr"). */
    fun preview(kind: String)
}

expect object PushPlatform {
    /** "ANDROID" or "IOS" (as the API expects). */
    val name: String
    /** Ask Firebase for this phone's token; delivered later to Push.onNewToken. No-op without Firebase. */
    fun requestToken()
}

/**
 * Google sign-in through Firebase Authentication (the API verifies Firebase ID tokens).
 * [available] is false until the Firebase files are added to the app.
 */
expect object GoogleAuth {
    val available: Boolean
    /** Shows Google's account picker; calls back with a Firebase ID token, or an error message (null + null = cancelled). */
    fun signIn(onResult: (idToken: String?, error: String?) -> Unit)
    fun signOut()
}

/** What Sign in with Apple returns (the API verifies [idToken]; [authorizationCode] lets it revoke on account deletion). */
data class AppleCredential(val idToken: String, val authorizationCode: String?, val fullName: String?)

/** Sign in with Apple — iPhone only (Apple requires it next to Google sign-in in iOS apps). */
expect object AppleAuth {
    val available: Boolean
    /** Shows Apple's sheet; calls back with the credential, or an error message (null + null = cancelled). */
    fun signIn(onResult: (AppleCredential?, String?) -> Unit)
}

/** Native video player with controls (Android VideoView · iOS AVPlayerViewController). */
@Composable
/** [onLoading]: true while the video is being fetched or buffering, false once it can play (or failed). */
expect fun VideoPlayer(url: String, modifier: androidx.compose.ui.Modifier, paused: Boolean = false, onLoading: (Boolean) -> Unit = {})

/** JPEG bytes of an image drawn in the app (text cards). */
expect fun encodeJpeg(bitmap: androidx.compose.ui.graphics.ImageBitmap, quality: Int = 90): ByteArray

/**
 * Home-screen widgets (Android app widgets · iOS WidgetKit). The app hands them small JSON
 * snapshots: upcoming prayer times and a list of remembrances; widgets work offline from these.
 */
expect object Widgets {
    fun savePrayerTimes(json: String)
    fun saveAzkar(json: String)
    /** A widget's stored JSON ("prayer", "azkar", "tasbih"), and writing it back without redrawing. */
    fun raw(key: String): String?
    fun putRaw(key: String, json: String)
    /** Redraw every widget now. */
    fun refreshAll()
}

/**
 * The app's language changed: switch every widget to it at once. Each widget's stored data carries
 * the language ("lang"); it is changed in place and the widgets redraw immediately, instead of waiting
 * for the prayer times / remembrances to be fetched again.
 */
fun switchWidgetsLanguage(lang: String) = runCatching {
    val json = kotlinx.serialization.json.Json
    for (key in listOf("prayer", "azkar", "tasbih")) {
        val raw = Widgets.raw(key) ?: continue
        val obj = runCatching { json.parseToJsonElement(raw) as? kotlinx.serialization.json.JsonObject }.getOrNull() ?: continue
        Widgets.putRaw(key, kotlinx.serialization.json.JsonObject(obj + ("lang" to kotlinx.serialization.json.JsonPrimitive(lang))).toString())
    }
    Widgets.refreshAll()
}

/**
 * Where the tasbih is kept: the same place the home-screen tasbih widget reads and counts in
 * (Android "widgets" preferences · iOS App Group), so both are one count. Writing also redraws the widget.
 */
expect object TasbihStore {
    fun read(): String?
    fun write(json: String)
}

/** Keeps the screen awake while shown (the tasbih). */
@androidx.compose.runtime.Composable
expect fun KeepScreenOn()

/** App-private files (offline Quran text and audio). Names are relative paths like "quran/audio/x/001001.mp3". */
expect object LocalFiles {
    fun write(name: String, bytes: ByteArray)
    fun read(name: String): ByteArray?
    fun exists(name: String): Boolean
    /** Deletes a file or a whole folder. */
    fun delete(name: String)
    /** Total size in bytes of a file or folder. */
    fun size(name: String): Long
    /** A "file://…" URL the audio player can open. */
    fun url(name: String): String
}

/** "ar" when the phone's language is Arabic, otherwise "en". */
expect fun deviceLanguage(): String

/** Is the phone connected to the internet? Follows the system's network changes. */
expect object Network {
    val online: StateFlow<Boolean>
    /** Start listening (idempotent). */
    fun start()
}

/** A short name for a place (e.g. "Nasr City, Cairo") from the phone's geocoder; null when unknown/offline. */
expect suspend fun placeName(lat: Double, lng: Double, lang: String): String?

/** "Area, City" — the two most specific distinct parts (the country only when nothing finer is known). */
fun shortPlace(sub: String?, city: String?, region: String?, country: String?): String? {
    val parts = listOf(sub, city, region).mapNotNull { it?.trim()?.takeIf(String::isNotEmpty) }.distinct()
    val two = parts.take(2)
    return when {
        two.isNotEmpty() -> two.joinToString("، ".takeIf { two.any { s -> s.any { c -> c in '؀'..'ۿ' } } } ?: ", ")
        else -> country?.trim()?.takeIf(String::isNotEmpty)
    }
}

/** A TV (Android TV / Google TV): no touch, a remote with a D-pad, seen from the sofa. */
expect fun isTv(): Boolean
