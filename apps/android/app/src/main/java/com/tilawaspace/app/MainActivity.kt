package com.tilawaspace.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.updatePadding
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.progressindicator.LinearProgressIndicator
import java.io.File

/**
 * The whole TilawaSpace website in a native shell, so every feature of the site is in the app,
 * with native pieces where the web alone is not enough: Google sign-in, push notifications,
 * file/camera/microphone access, downloads, location, sharing, deep links, offline screen.
 */
class MainActivity : AppCompatActivity() {

    lateinit var web: WebView
        private set
    private lateinit var refresh: SwipeRefreshLayout
    private lateinit var progress: LinearProgressIndicator
    private lateinit var offline: View
    private lateinit var fullscreen: ViewGroup
    lateinit var bridge: WebBridge
        private set

    private var firstPageLoaded = false
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var cameraOutput: Uri? = null
    private var pendingWebPermission: PermissionRequest? = null
    private var pendingGeo: Pair<String, GeolocationPermissions.Callback>? = null
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    private val baseUri: Uri by lazy { Uri.parse(BuildConfig.BASE_URL) }

    // ── Activity results ────────────────────────────────────────────

    private val pickFiles = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val cb = fileCallback ?: return@registerForActivityResult
        fileCallback = null
        val uris = mutableListOf<Uri>()
        if (result.resultCode == RESULT_OK) {
            val data = result.data
            data?.clipData?.let { clip -> for (i in 0 until clip.itemCount) uris += clip.getItemAt(i).uri }
            data?.data?.let { uris += it }
            if (uris.isEmpty()) cameraOutput?.let { uris += it } // photo/video taken with the camera
        }
        cameraOutput = null
        cb.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    private val webPermissions = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        val req = pendingWebPermission ?: return@registerForActivityResult
        pendingWebPermission = null
        val allowed = req.resources.filter { res ->
            when (res) {
                PermissionRequest.RESOURCE_AUDIO_CAPTURE -> granted[Manifest.permission.RECORD_AUDIO] == true || hasPermission(Manifest.permission.RECORD_AUDIO)
                PermissionRequest.RESOURCE_VIDEO_CAPTURE -> granted[Manifest.permission.CAMERA] == true || hasPermission(Manifest.permission.CAMERA)
                else -> false
            }
        }
        if (allowed.isEmpty()) req.deny() else req.grant(allowed.toTypedArray())
    }

    private val locationPermission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
        val (origin, cb) = pendingGeo ?: return@registerForActivityResult
        pendingGeo = null
        cb.invoke(origin, granted.values.any { it }, false)
    }

    val notificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        bridge.onNotificationPermission(ok)
    }

    // ── Lifecycle ────────────────────────────────────────────────────

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        splash.setKeepOnScreenCondition { !firstPageLoaded }
        // Never keep the splash longer than 4 s, even on a slow network.
        window.decorView.postDelayed({ firstPageLoaded = true }, 4000)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)
        web = findViewById(R.id.web)
        refresh = findViewById(R.id.refresh)
        progress = findViewById(R.id.progress)
        offline = findViewById(R.id.offline)
        fullscreen = findViewById(R.id.fullscreen)
        applyInsets()
        setStatusBarIcons(dark = !isNightMode())

        bridge = WebBridge(this)
        setupWebView()

        refresh.setColorSchemeResources(R.color.brand, R.color.gold)
        refresh.setOnChildScrollUpCallback { _, _ -> web.scrollY > 0 }
        refresh.setOnRefreshListener { web.reload() }
        findViewById<View>(R.id.retry).setOnClickListener { offline.visibility = View.GONE; web.reload() }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    customView != null -> hideCustomView()
                    web.canGoBack() -> web.goBack()
                    else -> { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
                }
            }
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(startUrl(intent) ?: BuildConfig.BASE_URL)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val url = startUrl(intent, fallback = null) ?: return
        web.loadUrl(url)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        CookieManager.getInstance().flush()
    }

    override fun onPause() {
        // The WebView keeps running in the background so the Quran player keeps playing.
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    // ── Setup ─────────────────────────────────────────────────────────

    /** Content stays clear of the status bar, navigation bar and keyboard (edge-to-edge screens). */
    private fun applyInsets() {
        val root = findViewById<View>(R.id.root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.updatePadding(left = bars.left, top = bars.top, right = bars.right, bottom = maxOf(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }
    }

    fun setStatusBarIcons(dark: Boolean) {
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = dark
            isAppearanceLightNavigationBars = dark
        }
    }

    /** Called by the site when its light/dark theme changes. */
    fun applySiteTheme(dark: Boolean, background: Int) {
        findViewById<View>(R.id.root).setBackgroundColor(background)
        setStatusBarIcons(dark = !dark)
    }

    private fun isNightMode() =
        (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true)
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false // the adhan and the Quran player can start by themselves
            allowFileAccess = false
            allowContentAccess = true
            setGeolocationEnabled(true)
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            // The site recognises the app by this marker (Google sign-in, push, no "download the app").
            userAgentString = "$userAgentString TilawaSpaceApp/${BuildConfig.VERSION_NAME} (Android)"
        }
        web.addJavascriptInterface(bridge, "TilawaAndroid")
        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        web.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ -> download(url, userAgent, contentDisposition, mimeType) }
    }

    /** Link that opened the app (deep link or notification), or the home page. */
    private fun startUrl(intent: Intent?, fallback: String? = BuildConfig.BASE_URL): String? {
        val link = intent?.getStringExtra("link")?.takeIf { it.isNotBlank() }
            ?: intent?.data?.toString()
        if (link != null) {
            val uri = Uri.parse(link)
            if (uri.scheme == null && link.startsWith("/")) return BuildConfig.BASE_URL.trimEnd('/') + link
            if (isOwnSite(uri)) return link
        }
        return fallback
    }

    fun isOwnSite(uri: Uri?): Boolean {
        val host = uri?.host ?: return false
        val base = baseUri.host ?: return false
        return uri.scheme == "https" && (host == base || host == "www.$base" || host.removePrefix("www.") == base.removePrefix("www."))
    }

    // ── Links ────────────────────────────────────────────────────────

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val uri = request.url
            if (isOwnSite(uri)) return false
            openOutside(uri)
            return true
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            offline.visibility = View.GONE
        }

        override fun onPageFinished(view: WebView, url: String?) {
            firstPageLoaded = true
            refresh.isRefreshing = false
            bridge.onPageReady()
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) {
                firstPageLoaded = true
                refresh.isRefreshing = false
                offline.visibility = View.VISIBLE
            }
        }
    }

    /** Other websites open in the browser; WhatsApp, phone, e-mail and store links in their apps. */
    fun openOutside(uri: Uri) {
        try {
            when (uri.scheme) {
                "http", "https" -> CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, uri)
                "intent" -> {
                    // Only let the link open an app, never a specific internal screen of another app.
                    val i = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                    i.addCategory(Intent.CATEGORY_BROWSABLE)
                    i.component = null
                    i.selector = null
                    startActivity(i)
                }
                else -> startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
        } catch (_: ActivityNotFoundException) {
            try { startActivity(Intent(Intent.ACTION_VIEW, uri)) } catch (_: Exception) { }
        } catch (_: Exception) { }
    }

    // ── Page features ────────────────────────────────────────────────

    private inner class Chrome : WebChromeClient() {
        override fun onProgressChanged(view: WebView, newProgress: Int) {
            progress.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            progress.setProgressCompat(newProgress, true)
        }

        /** <input type="file">: gallery/files, plus the camera for photos and videos. */
        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            fileCallback?.onReceiveValue(null)
            fileCallback = callback
            val accept = params.acceptTypes.flatMap { it.split(",") }.map { it.trim().lowercase() }.filter { it.isNotEmpty() }
            val wantsImage = accept.isEmpty() || accept.any { it.startsWith("image") || it == "*/*" }
            val wantsVideo = accept.isEmpty() || accept.any { it.startsWith("video") || it == "*/*" }

            val pick = Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = if (accept.size == 1) accept[0] else "*/*"
                if (accept.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, accept.toTypedArray())
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
            }
            val extras = mutableListOf<Intent>()
            if (packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) {
                if (wantsImage) captureIntent(MediaStore.ACTION_IMAGE_CAPTURE, "jpg")?.let { extras += it }
                if (wantsVideo) captureIntent(MediaStore.ACTION_VIDEO_CAPTURE, "mp4")?.let { extras += it }
            }
            val chooser = Intent.createChooser(pick, getString(R.string.choose_file)).apply {
                if (extras.isNotEmpty()) putExtra(Intent.EXTRA_INITIAL_INTENTS, extras.toTypedArray())
            }
            return try { pickFiles.launch(chooser); true } catch (_: Exception) { fileCallback = null; false }
        }

        /** Microphone (recording recitations) and camera access asked by the page. */
        override fun onPermissionRequest(request: PermissionRequest) {
            runOnUiThread {
                if (!isOwnSite(request.origin)) { request.deny(); return@runOnUiThread }
                val needed = mutableListOf<String>()
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE in request.resources) needed += Manifest.permission.RECORD_AUDIO
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE in request.resources) needed += Manifest.permission.CAMERA
                if (needed.isEmpty()) { request.deny(); return@runOnUiThread }
                pendingWebPermission = request
                webPermissions.launch(needed.toTypedArray())
            }
        }

        /** Location for prayer times and the Qibla. */
        override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
            if (!isOwnSite(Uri.parse(origin))) { callback.invoke(origin, false, false); return }
            if (hasPermission(Manifest.permission.ACCESS_FINE_LOCATION) || hasPermission(Manifest.permission.ACCESS_COARSE_LOCATION)) {
                callback.invoke(origin, true, false)
                return
            }
            pendingGeo = origin to callback
            locationPermission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
        }

        /** Full-screen videos. */
        override fun onShowCustomView(view: View, callback: CustomViewCallback) {
            if (customView != null) { callback.onCustomViewHidden(); return }
            customView = view
            customViewCallback = callback
            fullscreen.addView(view)
            fullscreen.visibility = View.VISIBLE
            WindowInsetsControllerCompat(window, window.decorView).hide(WindowInsetsCompat.Type.systemBars())
        }

        override fun onHideCustomView() = hideCustomView()
    }

    private fun hideCustomView() {
        val v = customView ?: return
        fullscreen.removeView(v)
        fullscreen.visibility = View.GONE
        customView = null
        customViewCallback?.onCustomViewHidden()
        customViewCallback = null
        WindowInsetsControllerCompat(window, window.decorView).show(WindowInsetsCompat.Type.systemBars())
    }

    private fun captureIntent(action: String, ext: String): Intent? {
        val intent = Intent(action)
        if (intent.resolveActivity(packageManager) == null) return null
        val dir = File(cacheDir, "captures").apply { mkdirs() }
        val file = File(dir, "capture_${System.currentTimeMillis()}.$ext")
        val uri = FileProvider.getUriForFile(this, "$packageName.files", file)
        cameraOutput = uri
        return intent.putExtra(MediaStore.EXTRA_OUTPUT, uri).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
    }

    /** Images, audio and video saved from a post's menu go to the Downloads folder. */
    private fun download(url: String, userAgent: String, contentDisposition: String?, mimeType: String?) {
        try {
            val name = URLUtil.guessFileName(url, contentDisposition, mimeType)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(mimeType)
                addRequestHeader("User-Agent", userAgent)
                CookieManager.getInstance().getCookie(url)?.let { addRequestHeader("Cookie", it) }
                setTitle(name)
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "TilawaSpace/$name")
            }
            getSystemService(DownloadManager::class.java).enqueue(request)
            Toast.makeText(this, R.string.downloading, Toast.LENGTH_SHORT).show()
        } catch (_: Exception) {
            Toast.makeText(this, R.string.download_failed, Toast.LENGTH_SHORT).show()
        }
    }

    fun hasPermission(p: String) = ContextCompat.checkSelfPermission(this, p) == PackageManager.PERMISSION_GRANTED
}
