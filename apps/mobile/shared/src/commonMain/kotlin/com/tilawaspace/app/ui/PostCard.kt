package com.tilawaspace.app.ui

import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.material3.IconButton
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.graphics.Color
import coil3.compose.AsyncImage
import com.tilawaspace.app.AudioPlayer
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Live
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.SITE
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.shareText
import com.tilawaspace.app.util.compact
import com.tilawaspace.app.util.timeAgo
import kotlinx.coroutines.launch

/** One audio player for the whole app, so only one recitation plays at a time. */
val LocalAudio = staticCompositionLocalOf<AudioPlayer> { error("AudioPlayer not provided") }

@Composable
fun QuranRef(surah: Int, from: Int?, to: Int?) {
    val s = SURAHS.getOrNull(surah - 1) ?: return
    val ar = isAr()
    val name = if (ar) "${t(T.surah)} ${s.nameAr}" else s.nameTranslit
    val range = when {
        from == null -> ""
        to == null || to == from -> " · ${t(T.ayah)} $from"
        else -> " · ${t(T.ayahs)} $from–$to"
    }
    Surface(shape = RoundedCornerShape(50), color = Tilawa.colors.brandSoft) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(PhR.BookOpenText, null, tint = Tilawa.colors.brand, modifier = Modifier.size(16.dp))
            Text(name + range, style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.brand, fontFamily = quranFont())
        }
    }
}

private fun clock(ms: Long): String {
    val t = (ms / 1000).coerceAtLeast(0)
    val h = t / 3600; val m = (t % 3600) / 60; val sec = t % 60
    return if (h > 0) "$h:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}" else "$m:${sec.toString().padStart(2, '0')}"
}

private val SPEEDS = listOf(1f, 1.25f, 1.5f, 2f, 0.75f)
/** Chosen playback speed (shared by all audio players in the app). */
private var audioSpeed by mutableStateOf(1f)

/** Thin progress bar: tap or drag to seek (fills from the reading start side, RTL aware). */
@Composable
internal fun SeekBar(fraction: Float, enabled: Boolean, onSeeking: (Float) -> Unit, onSeek: (Float) -> Unit, modifier: Modifier = Modifier) {
    val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
    val brand = Tilawa.colors.brand
    val track = Tilawa.colors.border
    var width by remember { mutableStateOf(1f) }
    fun frac(x: Float) = (if (rtl) 1f - x / width else x / width).coerceIn(0f, 1f)
    androidx.compose.foundation.Canvas(
        modifier.height(28.dp)
            .onSizeChanged { width = it.width.toFloat().coerceAtLeast(1f) }
            .then(if (!enabled) Modifier else Modifier
                .pointerInput(rtl) { detectTapGestures { onSeek(frac(it.x)) } }
                .pointerInput(rtl) {
                    var last = 0f
                    detectHorizontalDragGestures(
                        onDragStart = { last = frac(it.x); onSeeking(last) },
                        onDragEnd = { onSeek(last) },
                        onDragCancel = { onSeek(last) },
                    ) { change, _ -> last = frac(change.position.x); onSeeking(last) }
                }),
    ) {
        val y = size.height / 2
        val h = 4.dp.toPx()
        val f = fraction.coerceIn(0f, 1f)
        drawRoundRect(track, androidx.compose.ui.geometry.Offset(0f, y - h / 2), androidx.compose.ui.geometry.Size(size.width, h), androidx.compose.ui.geometry.CornerRadius(h))
        val filled = size.width * f
        val x0 = if (rtl) size.width - filled else 0f
        drawRoundRect(brand, androidx.compose.ui.geometry.Offset(x0, y - h / 2), androidx.compose.ui.geometry.Size(filled, h), androidx.compose.ui.geometry.CornerRadius(h))
        if (enabled) drawCircle(brand, 6.dp.toPx(), androidx.compose.ui.geometry.Offset(if (rtl) size.width - filled else filled, y))
    }
}

/** Audio player for posts, messages and reviews: play/pause, seek bar, time and length, speed. */
@Composable
fun AudioRow(url: String, title: String = "") {
    val audio = LocalAudio.current
    // On screen: the sticky mini player hides; scrolled away: it shows.
    DisposableEffect(url) { com.tilawaspace.app.data.NowPlaying.shown(url); onDispose { com.tilawaspace.app.data.NowPlaying.hidden(url) } }
    val playing by audio.playingUrl.collectAsState()
    val loaded by audio.loadedUrl.collectAsState()
    val isPlaying = playing == url
    val isLoaded = loaded == url
    var position by remember(url) { mutableStateOf(0L) }
    var duration by remember(url) { mutableStateOf(0L) }
    var dragging by remember(url) { mutableStateOf<Float?>(null) }
    // Seek asked for before the length is known (not loaded yet): applied as soon as it is.
    var pendingSeek by remember(url) { mutableStateOf<Float?>(null) }
    fun start() { com.tilawaspace.app.data.NowPlaying.started(url, title); audio.setSpeed(audioSpeed); audio.play(url) }
    LaunchedEffect(isLoaded, isPlaying) {
        while (isLoaded) {
            audio.durationMs().takeIf { it > 0 }?.let { duration = it }
            pendingSeek?.let { f -> if (duration > 0) { val ms = (f * duration).toLong(); audio.seekTo(ms); position = ms; pendingSeek = null } }
            if (dragging == null && pendingSeek == null) position = audio.positionMs()
            if (!isPlaying) break
            kotlinx.coroutines.delay(250)
        }
        if (!isLoaded) position = 0
    }
    val waiting = rememberAudioPreparing(isPlaying, url)
    Surface(shape = RoundedCornerShape(50), color = Tilawa.colors.surface2, modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.padding(start = 4.dp, end = 10.dp, top = 4.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilledIconButton(
                onClick = { if (isPlaying) audio.pause() else start() },
                colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand),
                modifier = Modifier.size(38.dp),
            ) {
                if (waiting || (isPlaying && pendingSeek != null)) ButtonSpinner()
                else Icon(if (isPlaying) PhF.Pause else PhF.Play, contentDescription = if (isPlaying) t(T.pause) else t(T.play), modifier = Modifier.size(22.dp))
            }
            SeekBar(
                fraction = dragging ?: pendingSeek ?: if (duration > 0) position.toFloat() / duration else 0f,
                // Always usable: before the audio has loaded, the chosen point is kept and playback starts there.
                enabled = true,
                onSeeking = { dragging = it },
                onSeek = { f ->
                    dragging = null
                    if (isLoaded && duration > 0) { val ms = (f * duration).toLong(); audio.seekTo(ms); position = ms }
                    else { pendingSeek = f; if (!isLoaded) start() }
                },
                modifier = Modifier.weight(1f),
            )
            val shown = (dragging ?: pendingSeek)?.let { (it * duration).toLong() } ?: position
            Text(
                "\u2066${clock(shown)} / ${if (duration > 0) clock(duration) else "--:--"}\u2069",
                color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall,
            )
            Text(
                "${if (audioSpeed % 1f == 0f) audioSpeed.toInt() else audioSpeed}×",
                color = Tilawa.colors.brand, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold,
                modifier = Modifier.clip(RoundedCornerShape(50)).background(Tilawa.colors.brandSoft)
                    .clickable { audioSpeed = SPEEDS[(SPEEDS.indexOf(audioSpeed) + 1) % SPEEDS.size]; audio.setSpeed(audioSpeed) }
                    .padding(horizontal = 7.dp, vertical = 2.dp),
            )
        }
    }
}

@Composable
private fun Action(icon: ImageVector, label: String, tint: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    Row(
        Modifier.clip(RoundedCornerShape(50)).clickable(onClick = onClick).padding(horizontal = 10.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(20.dp))
        if (label.isNotEmpty()) Text(label, color = tint, style = MaterialTheme.typography.bodySmall)
    }
}

/** A post in a list or on its own page, with like / comment / share / save. */
@Composable
fun PostCard(post: Post, openDetail: Boolean = true) {
    val c = Tilawa.colors
    val nav = nav()
    val lang = LocalLang.current
    val scope = rememberCoroutineScope()
    val me by AppState.me.collectAsState()
    var liked by remember(post.id) { mutableStateOf(post.likedByMe) }
    var likes by remember(post.id) { mutableIntStateOf(post.likeCount) }
    var saved by remember(post.id) { mutableStateOf(post.bookmarkedByMe) }
    LaunchedEffect(post.likedByMe, post.likeCount) { liked = post.likedByMe; likes = post.likeCount }
    // Live counters while the post is on screen.
    DisposableEffect(post.id) { Live.watch(post.id); onDispose { Live.unwatch(post.id) } }
    val live by Live.counts.collectAsState()
    val liveCount = live[post.id]
    var busy by remember(post.id) { mutableStateOf(false) }
    LaunchedEffect(liveCount) { if (liveCount != null && !busy) likes = liveCount.likeCount }
    var content by remember(post.id, post.content) { mutableStateOf(post.content) }
    var deleted by remember(post.id) { mutableStateOf(false) }
    if (deleted) return
    val comments = liveCount?.commentCount ?: post.commentCount
    val evaluations = liveCount?.evaluations ?: post.evaluationCount

    fun requireLogin(block: () -> Unit) { if (me == null) nav.push(Screen.Login) else block() }

    Card {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Avatar(post.author.displayName, post.author.avatarUrl, modifier = Modifier.clickable { nav.push(Screen.Profile(post.author.username)) })
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f).clickable { nav.push(Screen.Profile(post.author.username)) }) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(post.author.displayName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium, maxLines = 1)
                        if (post.author.isVerified) VerifiedBadge()
                        if (post.author.isTeacher) Chip(t(T.teacher), gold = true)
                    }
                    Text("\u2066@${post.author.username}\u2069 · ${timeAgo(post.createdAt, lang)}", color = c.muted, style = MaterialTheme.typography.bodySmall, maxLines = 1)
                }
                Chip(postTypeName(post.type), gold = post.type == "RECITATION")
                PostMenu(post, content, onEdited = { content = it }, onDeleted = { deleted = true; if (!openDetail) nav.pop() })
            }
            if (post.surahNumber != null) QuranRef(post.surahNumber, post.ayahFrom, post.ayahTo)
            if (post.competition != null) CompetitionCard(post.competition, post.author.id, full = !openDetail)
            else if (content.isNotBlank()) {
                Text(
                    content,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = if (openDetail) Modifier.fillMaxWidth().clickable { nav.push(Screen.PostDetail(post.id)) } else Modifier.fillMaxWidth(),
                )
            }
            val media = mediaUrl(post.mediaUrl)
            when (post.mediaKind) {
                "IMAGE" -> if (post.images.size > 1) PhotoGallery(post.images.mapNotNull { mediaUrl(it) })
                    else PostImage(media, if (openDetail) Modifier.clickable { nav.push(Screen.PostDetail(post.id)) } else Modifier)
                "AUDIO" -> if (media != null) AudioRow(media, post.author.displayName + (post.surahNumber?.let { n -> com.tilawaspace.app.data.SURAHS.getOrNull(n - 1)?.let { " · " + if (lang == "ar") "سورة ${it.nameAr}" else it.nameTranslit } } ?: ""))
                "VIDEO" -> if (media != null) VideoBox(media)
            }
            HorizontalDivider(color = c.border)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Action(if (liked) PhF.Heart else PhR.Heart, compact(likes), if (liked) c.like else c.muted) {
                    requireLogin {
                        val want = !liked
                        liked = want; likes = (likes + if (want) 1 else -1).coerceAtLeast(0)
                        busy = true
                        scope.launch {
                            runCatching { AppState.api.like(post.id, want) }
                                .onSuccess { likes = it }
                                .onFailure { liked = !want; likes = (likes + if (want) -1 else 1).coerceAtLeast(0) }
                            busy = false
                        }
                    }
                }
                Action(PhR.ChatCircle, compact(comments), c.muted) { nav.push(Screen.PostDetail(post.id)) }
                if (post.evaluationEnabled) Action(PhR.Star, if (evaluations > 0) "$evaluations" else t(T.evaluate), c.gold) { nav.push(Screen.PostDetail(post.id)) }
                Spacer(Modifier.weight(1f))
                var sharing by remember { mutableStateOf(false) }
                Action(PhR.ShareFat, "", c.muted) { sharing = true }
                if (sharing) PostShareSheet(post) { sharing = false }
                Action(if (saved) PhF.BookmarkSimple else PhR.BookmarkSimple, "", if (saved) c.ok else c.muted) {
                    requireLogin {
                        val want = !saved
                        saved = want
                        scope.launch { runCatching { AppState.api.bookmark(post.id, want) }.onFailure { saved = !want } }
                    }
                }
            }
        }
    }
}

@Suppress("unused")
private fun Modifier.square() = this.aspectRatio(1f)


/** Shape of images already seen (url → width / height), so they come back at their size with no jump. */
private val imageRatios = mutableMapOf<String, Float>()

/**
 * A post image that keeps its place while it loads: a shimmering box (the image's own shape when known,
 * 4:3 otherwise) that the picture fades into. A failed image shows a retry instead of disappearing.
 */
@Composable
fun PostImage(url: String?, modifier: Modifier = Modifier) {
    val c = Tilawa.colors
    var ratio by remember(url) { mutableStateOf(url?.let { imageRatios[it] }) }
    var state by remember(url) { mutableStateOf(if (url == null) 2 else 0) } // 0 loading · 1 shown · 2 failed
    var attempt by remember(url) { mutableStateOf(0) }
    Box(
        Modifier.fillMaxWidth().aspectRatio((ratio ?: (4f / 3f)).coerceIn(0.75f, 2.4f)).clip(RoundedCornerShape(12.dp)).background(c.surface2).then(modifier),
        contentAlignment = Alignment.Center,
    ) {
        if (url != null) androidx.compose.runtime.key(attempt) {
            AsyncImage(
                model = url, contentDescription = null, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize(),
                onState = { s ->
                    when (s) {
                        is coil3.compose.AsyncImagePainter.State.Success -> {
                            val img = s.result.image
                            if (img.width > 0 && img.height > 0) { val r = img.width.toFloat() / img.height; ratio = r; imageRatios[url] = r }
                            state = 1
                        }
                        is coil3.compose.AsyncImagePainter.State.Error -> state = 2
                        is coil3.compose.AsyncImagePainter.State.Loading -> if (state != 1) state = 0
                        else -> {}
                    }
                },
            )
        }
        when (state) {
            0 -> SkeletonBox(Modifier.fillMaxSize(), RoundedCornerShape(12.dp))
            2 -> Column(
                Modifier.fillMaxSize().clickable { state = 0; attempt++ },
                verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(PhR.ArrowClockwise, null, tint = c.muted, modifier = Modifier.size(28.dp))
                Text(if (LocalLang.current == "ar") "تعذّر تحميل الصورة · اضغط لإعادة المحاولة" else "Couldn't load the image · tap to retry", color = c.muted, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

/**
 * True while [active] audio should be sounding but isn't moving: still downloading, buffering after a seek,
 * or a slow connection. Watches the position itself, so it works the same on Android and iOS, for streams
 * and files. Shown only after a short moment so local files and quick streams never flash a spinner.
 * [key] restarts it for a new track.
 */
@Composable
fun rememberAudioPreparing(active: Boolean, key: Any? = null): Boolean {
    val audio = LocalAudio.current
    var waiting by remember { mutableStateOf(false) }
    LaunchedEffect(active, key) {
        waiting = false
        if (!active) return@LaunchedEffect
        var last = -1L
        var still = 0
        while (true) {
            kotlinx.coroutines.delay(200)
            val pos = audio.positionMs()
            still = if (audio.durationMs() <= 0L || pos == last) still + 1 else 0
            last = pos
            waiting = still >= 3 // ~0.6 s without progress
        }
    }
    return waiting
}

/** Small spinner that takes the place of a play icon while the audio loads. */
@Composable
fun ButtonSpinner(size: androidx.compose.ui.unit.Dp = 20.dp) =
    androidx.compose.material3.CircularProgressIndicator(Modifier.size(size), color = androidx.compose.ui.graphics.Color.White, strokeWidth = 2.dp)

/** Video in a post: a poster with ▶ first (light lists), the native player after a tap. */
@Composable
fun VideoBox(url: String) {
    var playing by remember(url) { mutableStateOf(false) }
    // How much of the video is on screen; below half (scrolled away) it pauses.
    var onScreen by remember(url) { mutableStateOf(1f) }
    Box(
        Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(12.dp)).background(androidx.compose.ui.graphics.Color.Black)
            .onGloballyPositioned { c ->
                val h = c.size.height.toFloat()
                onScreen = if (h > 0) (c.boundsInWindow().height / h).coerceIn(0f, 1f) else 0f
            },
        contentAlignment = Alignment.Center,
    ) {
        if (playing) {
            var loading by remember(url) { mutableStateOf(true) }
            com.tilawaspace.app.VideoPlayer(url, Modifier.fillMaxSize(), paused = onScreen < 0.5f, onLoading = { loading = it })
            if (loading) androidx.compose.material3.CircularProgressIndicator(Modifier.size(40.dp), color = androidx.compose.ui.graphics.Color.White, strokeWidth = 3.dp)
        } else Box(Modifier.fillMaxSize().clickable { playing = true }, contentAlignment = Alignment.Center) {
            Icon(PhF.Play, null, tint = androidx.compose.ui.graphics.Color.White, modifier = Modifier.size(64.dp))
        }
    }
}


/** Sticky mini player for post audio that has scrolled off screen. */
@Composable
fun PostAudioBar(url: String, title: String) {
    val audio = LocalAudio.current
    val playing by audio.playingUrl.collectAsState()
    val isPlaying = playing == url
    var position by remember(url) { mutableStateOf(0L) }
    var duration by remember(url) { mutableStateOf(0L) }
    LaunchedEffect(url, isPlaying) {
        while (true) {
            position = audio.positionMs(); audio.durationMs().takeIf { it > 0 }?.let { duration = it }
            if (!isPlaying) break
            kotlinx.coroutines.delay(500)
        }
    }
    Surface(color = Tilawa.colors.player, shadowElevation = 3.dp, modifier = Modifier.fillMaxWidth()) {
        Column {
            // Thin progress line along the top edge.
            androidx.compose.material3.LinearProgressIndicator(
                progress = { if (duration > 0) (position.toFloat() / duration).coerceIn(0f, 1f) else 0f },
                modifier = Modifier.fillMaxWidth().height(2.dp), color = Tilawa.colors.brand, trackColor = Tilawa.colors.border,
                drawStopIndicator = {},
            )
            Row(Modifier.padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(PhR.Waveform, null, tint = Tilawa.colors.brand)
                Column(Modifier.weight(1f)) {
                    Text(title.ifBlank { t(T.play) }, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    Text("\u2066${clock(position)} / ${if (duration > 0) clock(duration) else "--:--"}\u2069", color = Tilawa.colors.muted, style = MaterialTheme.typography.labelSmall)
                }
                FilledIconButton(
                    onClick = { if (isPlaying) audio.pause() else audio.play(url) },
                    colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand), modifier = Modifier.size(38.dp),
                ) { if (rememberAudioPreparing(isPlaying, url)) ButtonSpinner() else Icon(if (isPlaying) PhF.Pause else PhF.Play, null, modifier = Modifier.size(22.dp)) }
                IconButton(onClick = { audio.release() }) { Icon(PhR.X, t(T.stop)) }
            }
        }
    }
}


/**
 * A post with several photos: swipe between them (dots and "2 / 5" show where you are); tap a photo to see it
 * full screen, where it can be swiped too.
 */
@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun PhotoGallery(urls: List<String>) {
    val c = Tilawa.colors
    val pager = androidx.compose.foundation.pager.rememberPagerState { urls.size }
    var full by remember { mutableStateOf<Int?>(null) }
    Box(Modifier.fillMaxWidth().aspectRatio(4f / 5f).clip(RoundedCornerShape(12.dp)).background(c.surface2)) {
        androidx.compose.foundation.pager.HorizontalPager(pager, Modifier.fillMaxSize(), beyondViewportPageCount = 1) { i ->
            Box(Modifier.fillMaxSize().clickable { full = i }) {
                var loading by remember(i) { mutableStateOf(true) }
                AsyncImage(
                    model = urls[i], contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize(),
                    onState = { st -> loading = st is coil3.compose.AsyncImagePainter.State.Loading },
                )
                if (loading) SkeletonBox(Modifier.fillMaxSize(), RoundedCornerShape(0.dp))
            }
        }
        // "2 / 5" reads left to right in both languages.
        androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Ltr) {
            Text(
                "${pager.currentPage + 1} / ${urls.size}", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.align(Alignment.TopEnd).padding(10.dp).clip(RoundedCornerShape(50)).background(Color.Black.copy(alpha = 0.55f)).padding(horizontal = 10.dp, vertical = 3.dp),
            )
        }
        Row(Modifier.align(Alignment.BottomCenter).padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
            urls.indices.forEach { k ->
                val on = k == pager.currentPage
                Box(Modifier.height(6.dp).width(if (on) 16.dp else 6.dp).clip(RoundedCornerShape(50)).background(Color.White.copy(alpha = if (on) 1f else 0.55f)))
            }
        }
    }
    full?.let { start ->
        androidx.compose.ui.window.Dialog(onDismissRequest = { full = null }, properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false)) {
            val fp = androidx.compose.foundation.pager.rememberPagerState(initialPage = start) { urls.size }
            Box(Modifier.fillMaxSize().background(Color.Black)) {
                androidx.compose.foundation.pager.HorizontalPager(fp, Modifier.fillMaxSize()) { i ->
                    AsyncImage(model = urls[i], contentDescription = null, contentScale = ContentScale.Fit, modifier = Modifier.fillMaxSize())
                }
                androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Ltr) {
                    Text("${fp.currentPage + 1} / ${urls.size}", color = Color.White, modifier = Modifier.align(Alignment.TopCenter).padding(top = 40.dp))
                }
                androidx.compose.material3.IconButton(onClick = { full = null }, modifier = Modifier.align(Alignment.TopEnd).padding(top = 30.dp, end = 8.dp)) {
                    Icon(PhR.X, null, tint = Color.White)
                }
            }
        }
    }
}
