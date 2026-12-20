@file:OptIn(kotlinx.cinterop.ExperimentalForeignApi::class, kotlinx.cinterop.BetaInteropApi::class)

package com.tilawaspace.app

import androidx.compose.ui.graphics.asSkiaBitmap
import androidx.compose.runtime.Composable
import androidx.compose.ui.window.ComposeUIViewController
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.useContents
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import platform.AVFAudio.AVAudioRecorder
import platform.AVFAudio.AVAudioSession
import platform.AVFAudio.AVAudioSessionCategoryPlayAndRecord
import platform.AVFAudio.AVAudioSessionCategoryOptionDefaultToSpeaker
import platform.AVFAudio.AVAudioSessionCategoryPlayback
import platform.AVFAudio.AVAudioSessionRecordPermissionGranted
import platform.AVFAudio.AVEncoderAudioQualityKey
import platform.AVFAudio.AVFormatIDKey
import platform.AVFAudio.AVNumberOfChannelsKey
import platform.AVFAudio.AVSampleRateKey
import platform.AVFAudio.setActive
import platform.AVFoundation.AVPlayer
import platform.AVFoundation.AVPlayerItem
import platform.AVFoundation.AVPlayerItemDidPlayToEndTimeNotification
import platform.AVFoundation.AVPlayerItemFailedToPlayToEndTimeNotification
import platform.AVFoundation.AVPlayerItemStatusFailed
import platform.AVFoundation.currentItem
import platform.AVFoundation.currentTime
import platform.AVFoundation.duration
import platform.AVFoundation.rate
import platform.AVFoundation.seekToTime
import platform.CoreMedia.CMTimeGetSeconds
import platform.CoreMedia.CMTimeMakeWithSeconds
import platform.AVFoundation.pause
import platform.AVFoundation.play
import platform.CoreAudioTypes.kAudioFormatMPEG4AAC
import platform.CoreLocation.CLHeading
import platform.CoreLocation.CLLocation
import platform.CoreLocation.CLLocationManager
import platform.CoreLocation.CLLocationManagerDelegateProtocol
import platform.CoreLocation.kCLAuthorizationStatusAuthorizedAlways
import platform.CoreLocation.kCLAuthorizationStatusAuthorizedWhenInUse
import platform.CoreLocation.kCLAuthorizationStatusDenied
import platform.CoreLocation.kCLAuthorizationStatusRestricted
import platform.CoreLocation.kCLLocationAccuracyKilometer
import platform.Foundation.NSData
import platform.Foundation.NSDate
import platform.Foundation.NSError
import platform.Foundation.NSFileManager
import platform.Foundation.NSNotification
import platform.Foundation.NSNotificationCenter
import platform.Foundation.NSOperationQueue
import platform.Foundation.NSTemporaryDirectory
import platform.Foundation.NSTimer
import platform.Foundation.NSURL
import platform.Foundation.dataWithContentsOfURL
import platform.Foundation.timeIntervalSince1970
import platform.CoreGraphics.CGRectMake
import platform.CoreGraphics.CGSizeMake
import platform.Foundation.create
import platform.UIKit.UIActivityViewController
import platform.UIKit.UIGraphicsBeginImageContextWithOptions
import platform.UIKit.UIGraphicsEndImageContext
import platform.UIKit.UIGraphicsGetImageFromCurrentImageContext
import platform.UIKit.UIImage
import platform.UIKit.UIImageJPEGRepresentation
import platform.UIKit.UIApplication
import platform.UIKit.UIViewController
import platform.UserNotifications.UNAuthorizationOptionAlert
import platform.UserNotifications.UNAuthorizationOptionBadge
import platform.UserNotifications.UNAuthorizationOptionSound
import platform.UserNotifications.UNMutableNotificationContent
import platform.UserNotifications.UNNotificationRequest
import platform.UserNotifications.UNNotificationSound
import platform.UserNotifications.UNTimeIntervalNotificationTrigger
import platform.UserNotifications.UNUserNotificationCenter
import platform.darwin.NSObject
import platform.darwin.dispatch_async
import platform.darwin.dispatch_get_main_queue
import platform.posix.memcpy

/** Entry point used by the iOS app (iosApp/ContentView.swift). */
fun MainViewController(): UIViewController {
    // Optional launch argument: -open <route> (see Navigator.openRoute).
    val args = platform.Foundation.NSProcessInfo.processInfo.arguments.map { it.toString() }
    val route = args.indexOf("-open").takeIf { it >= 0 }?.let { args.getOrNull(it + 1) }
    return ComposeUIViewController { App(route) }
}

private fun topController(): UIViewController? {
    var vc = UIApplication.sharedApplication.keyWindow?.rootViewController
    while (vc?.presentedViewController != null) vc = vc.presentedViewController
    return vc
}

actual fun shareText(text: String) {
    val sheet = UIActivityViewController(activityItems = listOf(text), applicationActivities = null)
    topController()?.presentViewController(sheet, animated = true, completion = null)
}

actual fun openUrl(url: String) {
    val u = NSURL.URLWithString(url) ?: return
    UIApplication.sharedApplication.openURL(u, options = emptyMap<Any?, Any>(), completionHandler = null)
}

/** iOS has no back button; screens use the top bar's back arrow. */
@Composable
actual fun PlatformBackHandler(enabled: Boolean, onBack: () -> Unit) {}

private fun onMain(block: () -> Unit) = dispatch_async(dispatch_get_main_queue()) { block() }

// ---------------------------------------------------------------- Audio playback

actual class AudioPlayer actual constructor() {
    private val _playing = MutableStateFlow<String?>(null)
    actual val playingUrl: StateFlow<String?> = _playing
    private val _loaded = MutableStateFlow<String?>(null)
    actual val loadedUrl: StateFlow<String?> = _loaded
    private var player: AVPlayer? = null
    private var speed = 1f
    private var loaded: String? = null
        set(v) { field = v; _loaded.value = v }
    private var observers = mutableListOf<Any>()
    private var watchdog: NSTimer? = null
    /** A seek asked for before the item was ready: applied as soon as it is. */
    private var pendingSeek: Long? = null
    /** Called when the loaded track ends (true) or fails (false). Replaced by each play(). */
    private var onDone: ((Boolean) -> Unit)? = null
    // The track that follows, already buffered in its own player: started the instant the current one ends.
    private var next: AVPlayer? = null
    private var nextUrl: String? = null

    actual fun play(url: String, onDone: (ok: Boolean) -> Unit) {
        // Plays with the silent switch on and keeps playing in the background (UIBackgroundModes: audio).
        AVAudioSession.sharedInstance().setCategory(AVAudioSessionCategoryPlayback, error = null)
        AVAudioSession.sharedInstance().setActive(true, error = null)
        IosNowPlaying.setup()
        this.onDone = onDone
        if (player == null || loaded != url) {
            clear()
            val u = NSURL.URLWithString(url) ?: run { onDone(false); return }
            val p = AVPlayer(playerItem = AVPlayerItem(uRL = u))
            player = p
            loaded = url
            watch(p, url)
        }
        player?.play()
        if (speed != 1f) player?.rate = speed
        _playing.value = url
    }

    private fun watch(p: AVPlayer, url: String) {
        val item = p.currentItem ?: return
        val center = NSNotificationCenter.defaultCenter
        observers += center.addObserverForName(AVPlayerItemDidPlayToEndTimeNotification, item, NSOperationQueue.mainQueue) { _: NSNotification? ->
            finished(url, true)
        }
        observers += center.addObserverForName(AVPlayerItemFailedToPlayToEndTimeNotification, item, NSOperationQueue.mainQueue) { _: NSNotification? ->
            finished(url, false)
        }
        // Poll at 10 Hz: catch load failures, apply pending seeks, and trigger early advance.
        watchdog = NSTimer.scheduledTimerWithTimeInterval(0.1, repeats = true) { _ ->
            val cur = player ?: return@scheduledTimerWithTimeInterval
            val st = cur.currentItem?.status
            if (st == AVPlayerItemStatusFailed) { finished(url, false); return@scheduledTimerWithTimeInterval }
            if (st == platform.AVFoundation.AVPlayerItemStatusReadyToPlay) {
                pendingSeek?.let { ms -> pendingSeek = null; cur.seekToTime(CMTimeMakeWithSeconds(ms / 1000.0, 600)) }
                val dur = CMTimeGetSeconds(cur.currentItem?.duration ?: CMTimeMake(0, 1))
                val pos = CMTimeGetSeconds(cur.currentTime())
                if (dur > 0 && !dur.isNaN() && !pos.isNaN() && next != null && nextUrl != null) {
                    val remaining = dur - pos
                    if (remaining in 0.0..0.08) finished(url, true)
                }
            }
        }
    }

    /** Buffer [url] now so it starts right after the current track, without a gap (null clears it). */
    actual fun setNext(url: String?) {
        if (url == nextUrl) return
        next?.pause(); next = null; nextUrl = null
        val u = url?.let { NSURL.URLWithString(it) } ?: return
        // Creating the player starts buffering the item right away.
        next = AVPlayer(playerItem = AVPlayerItem(uRL = u))
        nextUrl = url
    }

    actual fun positionMs(): Long {
        val p = player ?: return 0L
        val s = CMTimeGetSeconds(p.currentTime())
        return if (s.isNaN() || s < 0) 0L else (s * 1000).toLong()
    }

    actual fun durationMs(): Long {
        val d = player?.currentItem?.duration ?: return 0L
        val s = CMTimeGetSeconds(d)
        return if (s.isNaN() || s.isInfinite() || s < 0) 0L else (s * 1000).toLong()
    }

    actual fun seekTo(ms: Long) {
        val p = player ?: return
        if (p.currentItem?.status == platform.AVFoundation.AVPlayerItemStatusReadyToPlay) p.seekToTime(CMTimeMakeWithSeconds(ms / 1000.0, 600))
        else pendingSeek = ms
    }

    actual fun setSpeed(speed: Float) {
        this.speed = speed
        if (_playing.value != null) player?.rate = speed
    }

    private fun finished(url: String, ok: Boolean) {
        if (loaded != url) return
        val done = onDone
        val n = next
        val nUrl = nextUrl
        if (ok && n != null && nUrl != null && n.currentItem?.status != AVPlayerItemStatusFailed) {
            // Switch to the buffered next track at once: no gap.
            next = null; nextUrl = null
            clearObservers()
            player?.pause()
            player = n
            loaded = nUrl
            n.play()
            if (speed != 1f) n.rate = speed
            _playing.value = nUrl
            watch(n, nUrl)
            done?.invoke(true)
            return
        }
        clear()
        _playing.value = null
        done?.invoke(ok)
    }

    private fun clearObservers() {
        watchdog?.invalidate(); watchdog = null
        observers.forEach { NSNotificationCenter.defaultCenter.removeObserver(it) }
        observers.clear()
    }

    private fun clear() {
        clearObservers()
        pendingSeek = null
        next?.pause(); next = null; nextUrl = null
        player?.pause(); player = null; loaded = null
    }

    actual fun pause() { player?.pause(); _playing.value = null }

    actual fun release() { clear(); _playing.value = null }
}

// ---------------------------------------------------------------- Recording

actual class AudioRecorder actual constructor() {
    private var recorder: AVAudioRecorder? = null
    private var url: NSURL? = null

    actual fun start(): Boolean {
        cancel()
        val session = AVAudioSession.sharedInstance()
        if (session.recordPermission != AVAudioSessionRecordPermissionGranted) return false
        session.setCategory(AVAudioSessionCategoryPlayAndRecord, withOptions = AVAudioSessionCategoryOptionDefaultToSpeaker, error = null)
        session.setActive(true, error = null)
        val path = NSTemporaryDirectory() + "recording-${(NSDate().timeIntervalSince1970 * 1000).toLong()}.m4a"
        val u = NSURL.fileURLWithPath(path)
        val settings = mapOf<Any?, Any?>(
            AVFormatIDKey to kAudioFormatMPEG4AAC,
            AVSampleRateKey to 44_100.0,
            AVNumberOfChannelsKey to 1,
            AVEncoderAudioQualityKey to 96, // AVAudioQualityHigh
        )
        val r = AVAudioRecorder(uRL = u, settings = settings, error = null)
        if (!r.record()) return false
        recorder = r; url = u
        return true
    }

    actual fun stop(): ByteArray? {
        val r = recorder ?: return null
        r.stop()
        recorder = null
        val u = url ?: return null
        url = null
        val data = NSData.dataWithContentsOfURL(u)
        NSFileManager.defaultManager.removeItemAtURL(u, error = null)
        return data?.toByteArray()?.takeIf { it.isNotEmpty() }
    }

    actual fun cancel() {
        recorder?.stop(); recorder?.deleteRecording()
        recorder = null; url = null
    }
}

private fun NSData.toByteArray(): ByteArray {
    val size = length.toInt()
    val out = ByteArray(size)
    if (size > 0) out.usePinned { memcpy(it.addressOf(0), bytes, length) }
    return out
}

@Composable
actual fun rememberMicrophonePermission(onResult: (Boolean) -> Unit): () -> Unit = {
    AVAudioSession.sharedInstance().requestRecordPermission { granted -> onMain { onResult(granted) } }
}

@Composable
actual fun rememberCameraLauncher(onResult: (ByteArray?) -> Unit): () -> Unit {
    val cb = androidx.compose.runtime.rememberUpdatedState(onResult)
    return {
        val picker = platform.UIKit.UIImagePickerController()
        picker.sourceType = platform.UIKit.UIImagePickerControllerSourceType.UIImagePickerControllerSourceTypeCamera
        picker.allowsEditing = false
        val delegate = object : NSObject(), platform.UIKit.UIImagePickerControllerDelegateProtocol, platform.UIKit.UINavigationControllerDelegateProtocol {
            override fun imagePickerController(picker: platform.UIKit.UIImagePickerController, didFinishPickingMediaWithInfo: Map<Any?, *>) {
                picker.dismissViewControllerAnimated(true, null)
                val img = didFinishPickingMediaWithInfo[platform.UIKit.UIImagePickerControllerOriginalImage] as? platform.UIKit.UIImage
                val data = img?.let { platform.UIKit.UIImageJPEGRepresentation(it, 0.85) }
                val bytes = data?.let { d ->
                    ByteArray(d.length.toInt()).also { arr ->
                        arr.usePinned { pinned -> platform.posix.memcpy(pinned.addressOf(0), d.bytes, d.length) }
                    }
                }
                onMain { cb.value(bytes) }
            }
            override fun imagePickerControllerDidCancel(picker: platform.UIKit.UIImagePickerController) {
                picker.dismissViewControllerAnimated(true, null)
                onMain { cb.value(null) }
            }
        }
        picker.delegate = delegate
        platform.UIKit.UIApplication.sharedApplication.keyWindow?.rootViewController?.presentViewController(picker, animated = true, completion = null)
    }
}

// ---------------------------------------------------------------- Compass & location

private class LocationDelegate(
    val onHeading: (Double) -> Unit = {},
    val onHeadingAccuracy: (Double) -> Unit = {},
    val onLocation: (Pair<Double, Double>?) -> Unit = {},
) : NSObject(), CLLocationManagerDelegateProtocol {
    override fun locationManager(manager: CLLocationManager, didUpdateHeading: CLHeading) {
        val h = if (didUpdateHeading.trueHeading >= 0) didUpdateHeading.trueHeading else didUpdateHeading.magneticHeading
        onHeading(h)
        onHeadingAccuracy(didUpdateHeading.headingAccuracy)
    }

    // Let iOS show its own calibration screen when the compass needs it.
    override fun locationManagerShouldDisplayHeadingCalibration(manager: CLLocationManager): Boolean = true

    override fun locationManager(manager: CLLocationManager, didUpdateLocations: List<*>) {
        val loc = didUpdateLocations.lastOrNull() as? CLLocation ?: return
        loc.coordinate.useContents { onLocation(latitude to longitude) }
    }

    override fun locationManager(manager: CLLocationManager, didFailWithError: NSError) {
        onLocation(null)
    }

    override fun locationManagerDidChangeAuthorization(manager: CLLocationManager) {
        when (manager.authorizationStatus) {
            kCLAuthorizationStatusAuthorizedWhenInUse, kCLAuthorizationStatusAuthorizedAlways -> manager.requestLocation()
            kCLAuthorizationStatusDenied, kCLAuthorizationStatusRestricted -> onLocation(null)
            else -> {}
        }
    }
}

actual class Compass actual constructor() {
    private val _heading = MutableStateFlow<Double?>(null)
    actual val heading: StateFlow<Double?> = _heading
    private val _calibrate = MutableStateFlow(false)
    actual val needsCalibration: StateFlow<Boolean> = _calibrate
    private val manager = CLLocationManager()
    private val delegate = LocationDelegate(
        onHeading = { _heading.value = it },
        // Negative = invalid; above ~25° the needle can't be trusted.
        onHeadingAccuracy = { _calibrate.value = it < 0 || it > 25 },
    )

    actual fun start(lat: Double, lng: Double) {
        if (!CLLocationManager.headingAvailable()) { _heading.value = null; return }
        manager.delegate = delegate
        manager.headingFilter = 1.0
        // trueHeading (true north) is only filled in while location updates run; otherwise iOS gives the
        // magnetic heading only, which is off by the local declination.
        manager.desiredAccuracy = kCLLocationAccuracyKilometer
        manager.startUpdatingLocation()
        manager.startUpdatingHeading()
    }

    actual fun stop() { manager.stopUpdatingHeading(); manager.stopUpdatingLocation() }
}

private object LocationHolder {
    // Kept alive while a request is in flight (CLLocationManager's delegate is weak).
    var manager: CLLocationManager? = null
    var delegate: LocationDelegate? = null
}

@Composable
actual fun rememberLocationRequest(onResult: (Pair<Double, Double>?) -> Unit): () -> Unit = {
    var answered = false
    val m = CLLocationManager()
    val d = LocationDelegate(onLocation = { loc ->
        if (!answered) {
            answered = true
            onResult(loc)
            LocationHolder.manager = null; LocationHolder.delegate = null
        }
    })
    LocationHolder.manager = m; LocationHolder.delegate = d
    m.delegate = d
    m.desiredAccuracy = kCLLocationAccuracyKilometer
    when (m.authorizationStatus) {
        kCLAuthorizationStatusAuthorizedWhenInUse, kCLAuthorizationStatusAuthorizedAlways -> m.requestLocation()
        kCLAuthorizationStatusDenied, kCLAuthorizationStatusRestricted -> {
            // Access was refused earlier: take the user to the app's settings to allow it.
            NSURL.URLWithString(platform.UIKit.UIApplicationOpenSettingsURLString)?.let {
                UIApplication.sharedApplication.openURL(it, options = emptyMap<Any?, Any>(), completionHandler = null)
            }
            d.onLocation(null)
        }
        // Not asked yet (or location services off: iOS then shows its own "Turn On Location Services" prompt).
        else -> m.requestWhenInUseAuthorization() // the delegate continues once the user answers
    }
}

// ---------------------------------------------------------------- Prayer alerts

actual object PrayerAlarms {
    private const val PREFIX = "adhan-"

    // iOS only allows short bundled sounds for scheduled notifications; the alert keeps the system sound.
    actual fun setSound(full: Boolean, file: String?, url: String?, fajrFile: String?, fajrUrl: String?) {}

    actual fun requestPermission() {
        UNUserNotificationCenter.currentNotificationCenter().requestAuthorizationWithOptions(
            UNAuthorizationOptionAlert or UNAuthorizationOptionSound or UNAuthorizationOptionBadge,
        ) { _, _ -> }
    }

    actual fun schedule(alerts: List<PrayerAlert>) {
        val center = UNUserNotificationCenter.currentNotificationCenter()
        cancelAll()
        val now = (NSDate().timeIntervalSince1970 * 1000).toLong()
        // iOS keeps at most 64 pending notifications per app (40 for prayers, the rest for dhikr reminders).
        alerts.filter { it.at > now + 1000 }.sortedBy { it.at }.take(40).forEachIndexed { i, a ->
            val at = a.at; val title = a.title; val body = a.body
            val content = UNMutableNotificationContent().apply {
                setTitle(title)
                setBody(body)
                setSound(UNNotificationSound.defaultSound)
            }
            val trigger = UNTimeIntervalNotificationTrigger.triggerWithTimeInterval((at - now) / 1000.0, repeats = false)
            center.addNotificationRequest(UNNotificationRequest.requestWithIdentifier("$PREFIX$i", content, trigger), withCompletionHandler = null)
        }
    }

    actual fun cancelAll() {
        UNUserNotificationCenter.currentNotificationCenter().removePendingNotificationRequestsWithIdentifiers((0 until 64).map { "$PREFIX$it" })
    }

    actual val adhanPlaying: kotlinx.coroutines.flow.StateFlow<Boolean> = kotlinx.coroutines.flow.MutableStateFlow(false)
    actual fun stopAdhan() {}
    actual fun notificationsEnabled(): Boolean = true
    actual fun openNotificationSettings() {
        NSURL.URLWithString(platform.UIKit.UIApplicationOpenSettingsURLString)?.let { UIApplication.sharedApplication.openURL(it, options = emptyMap<Any?, Any>(), completionHandler = null) }
    }
    actual fun exactAllowed(): Boolean = true
    actual fun requestExact() {}
    actual fun batteryRestricted(): Boolean = false
    actual fun openBatterySettings() {}

    actual fun test(fajr: Boolean, seconds: Int) {
        val ar = runCatching { com.tilawaspace.app.data.AppState.lang.value == "ar" }.getOrDefault(true)
        val content = UNMutableNotificationContent().apply {
            setTitle(if (ar) (if (fajr) "تجربة: حان الآن وقت صلاة الفجر" else "تجربة: حان الآن وقت الصلاة") else (if (fajr) "Test: it's time for Fajr" else "Test: it's time to pray"))
            setBody("TilawaSpace")
            setSound(UNNotificationSound.defaultSound)
        }
        val trigger = UNTimeIntervalNotificationTrigger.triggerWithTimeInterval(seconds.toDouble().coerceAtLeast(1.0), repeats = false)
        UNUserNotificationCenter.currentNotificationCenter().addNotificationRequest(UNNotificationRequest.requestWithIdentifier("${PREFIX}test", content, trigger), withCompletionHandler = null)
    }
}

// ---------------------------------------------------------------- Photos

actual fun imageToJpeg(bytes: ByteArray, maxSide: Int): ByteArray? {
    if (bytes.isEmpty()) return null
    val data = bytes.usePinned { NSData.create(bytes = it.addressOf(0), length = bytes.size.toULong()) }
    val img = UIImage.imageWithData(data) ?: return null
    val (w, h) = img.size.useContents { width to height }
    val scale = minOf(1.0, maxSide / maxOf(w, h))
    // Drawing also applies the photo's orientation, so the result is upright.
    val nw = (w * scale).toInt().coerceAtLeast(1).toDouble(); val nh = (h * scale).toInt().coerceAtLeast(1).toDouble()
    UIGraphicsBeginImageContextWithOptions(CGSizeMake(nw, nh), true, 1.0)
    img.drawInRect(CGRectMake(0.0, 0.0, nw, nh))
    val resized = UIGraphicsGetImageFromCurrentImageContext()
    UIGraphicsEndImageContext()
    return UIImageJPEGRepresentation(resized ?: img, 0.85)?.toByteArray()
}

// ---------------------------------------------------------------- Video

@Composable
actual fun VideoPlayer(url: String, modifier: androidx.compose.ui.Modifier, paused: Boolean, onLoading: (Boolean) -> Unit) {
    val vc = androidx.compose.runtime.remember(url) {
        platform.AVKit.AVPlayerViewController().apply { NSURL.URLWithString(url)?.let { player = AVPlayer(uRL = it) } }
    }
    // Loading until the item is ready to play (or failed).
    androidx.compose.runtime.LaunchedEffect(vc) {
        while (true) {
            val p = vc.player
            val item = p?.currentItem
            val failed = p == null || item?.status == platform.AVFoundation.AVPlayerItemStatusFailed
            val ready = item?.status == platform.AVFoundation.AVPlayerItemStatusReadyToPlay
            onLoading(!failed && !ready)
            if (failed || ready) break
            kotlinx.coroutines.delay(250)
        }
    }
    androidx.compose.ui.viewinterop.UIKitViewController(
        factory = {
            runCatching { com.tilawaspace.app.data.sharedAudio.pause() }
            vc.apply { if (!paused) player?.play() }
        },
        modifier = modifier,
        // Scrolled out of view → pause.
        update = { if (paused) it.player?.pause() },
        onRelease = { it.player?.pause() },
    )
}

actual fun encodeJpeg(bitmap: androidx.compose.ui.graphics.ImageBitmap, quality: Int): ByteArray =
    org.jetbrains.skia.Image.makeFromBitmap(bitmap.asSkiaBitmap())
        .encodeToData(org.jetbrains.skia.EncodedImageFormat.JPEG, quality)?.bytes ?: ByteArray(0)

// ---------------------------------------------------------------- Place name (reverse geocoding)

actual suspend fun placeName(lat: Double, lng: Double, lang: String): String? =
    kotlinx.coroutines.withTimeoutOrNull(8000) {
        kotlinx.coroutines.suspendCancellableCoroutine<String?> { cont ->
            platform.CoreLocation.CLGeocoder().reverseGeocodeLocation(CLLocation(latitude = lat, longitude = lng)) { marks, _ ->
                val m = marks?.firstOrNull() as? platform.CoreLocation.CLPlacemark
                val name = m?.let { shortPlace(it.subLocality, it.locality ?: it.subAdministrativeArea, it.administrativeArea, it.country) }
                if (cont.isActive) cont.resumeWith(Result.success(name))
            }
        }
    }

/** iOS: the next reminders as scheduled notifications (refreshed each time the app opens). */
actual object DhikrAlarms {
    private const val PREFIX = "dhikr-"
    private const val MAX = 22

    actual fun apply(on: Boolean, kind: String, everyMin: Int, fromHour: Int, toHour: Int) {
        val center = UNUserNotificationCenter.currentNotificationCenter()
        center.removePendingNotificationRequestsWithIdentifiers((0 until MAX).map { "$PREFIX$it" })
        if (!on) return
        PrayerAlarms.requestPermission()
        val ar = runCatching { com.tilawaspace.app.data.AppState.lang.value == "ar" }.getOrDefault(true)
        val now = (NSDate().timeIntervalSince1970 * 1000).toLong()
        var t = now
        for (i in 0 until MAX) {
            t = com.tilawaspace.app.data.DhikrReminder.nextAt(t, everyMin, fromHour, toHour)
            val k = com.tilawaspace.app.data.DhikrReminder.kindAt(kind, i)
            val (title, body) = com.tilawaspace.app.data.DhikrReminder.text(k, i, ar)
            val content = UNMutableNotificationContent().apply {
                setTitle(title)
                setBody(body)
                setSound(UNNotificationSound.defaultSound)
            }
            val trigger = UNTimeIntervalNotificationTrigger.triggerWithTimeInterval((t - now) / 1000.0, repeats = false)
            center.addNotificationRequest(UNNotificationRequest.requestWithIdentifier("$PREFIX$i", content, trigger), withCompletionHandler = null)
        }
    }

    actual fun preview(kind: String) {}
}
