package com.tilawaspace.app.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.ui.zIndex
import androidx.compose.ui.graphics.graphicsLayer
import kotlinx.coroutines.launch
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import com.tilawaspace.app.PlatformBackHandler
import com.tilawaspace.app.data.KidsStories
import com.tilawaspace.app.data.KidsStory
import com.tilawaspace.app.data.StoriesFile
import com.tilawaspace.app.data.storyImage

private val Ink = Color(0xFF2A2010)
private val Brown = Color(0xFF8A5A00)
private val Green = Color(0xFF0F5F4A)
private val Paper = Color(0xFFFBF5E8)
private val PaperEdge = Color(0xFFE6D7B6)

/**
 * The story library: illustrated books for children (the prophets, the Prophet's life ﷺ, hadith, manners).
 * Each book: a cover, a picture and a few lines per page, then the lesson and questions to talk about.
 * In the pictures, prophets and companions are light — never a face.
 */
@Composable
internal fun KidsStoriesCorner(childId: String) {
    val ar = isAr()
    var file by remember { mutableStateOf<StoriesFile?>(null) }
    var failed by remember { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    var open by remember { mutableStateOf<KidsStory?>(null) }
    var cat by remember { mutableStateOf("all") }
    var read by remember { mutableStateOf(KidsStories.read(childId)) }
    var startPage by remember { mutableIntStateOf(0) }
    LaunchedEffect(retry) {
        failed = false
        runCatching { KidsStories.load() }.onSuccess { f ->
            file = f
            // Store screenshots: open a book at a page ("stories:<book>:<page>").
            com.tilawaspace.app.data.Demo.kidsOpen?.takeIf { it.startsWith("stories:") }?.split(":")?.let { p ->
                f.stories.firstOrNull { it.id == p.getOrNull(1) }?.let { open = it; startPage = p.getOrNull(2)?.toIntOrNull() ?: 0 }
                com.tilawaspace.app.data.Demo.kidsOpen = null
            }
        }.onFailure { failed = true }
    }
    PlatformBackHandler(enabled = open != null) { open = null }

    val story = open
    if (story != null) {
        StoryBook(story, ar, file?.categories?.firstOrNull { it.id == story.cat }?.let { if (ar) it.ar else it.en } ?: "", startPage, onClose = { open = null; startPage = 0 }) {
            KidsStories.markRead(childId, story.id); read = KidsStories.read(childId); com.tilawaspace.app.data.AppStore.goodMoment()
        }
        return
    }
    val f = file
    if (f == null) {
        if (!failed) { StoriesSkeleton(); return }
        Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Text(if (ar) "تعذّر تحميل القصص — تأكد من الإنترنت" else "Couldn't load the stories — check the internet", color = Ink)
            Spacer(Modifier.height(10.dp))
            Button(onClick = { retry++ }, colors = ButtonDefaults.buttonColors(containerColor = Green)) { Text(if (ar) "إعادة المحاولة" else "Try again") }
        }
        return
    }
    val shown = f.stories.filter { cat == "all" || it.cat == cat }
    LazyVerticalGrid(
        GridCells.Adaptive(160.dp), Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    KidIcon("stories", 50.dp)
                    Column {
                        Text(if (ar) "مكتبة القصص" else "The story library", fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Green)
                        Text(
                            if (ar) "${f.stories.size} كتابًا مصوّرًا من القرآن والسنّة وأخلاق المسلم الصغير · قرأتَ ${read.size} ⭐" else "${f.stories.size} illustrated books from the Quran, the Sunnah and good manners · ${read.size} read ⭐",
                            color = Brown, fontSize = 13.sp,
                        )
                    }
                }
            }
        }
        item(span = { GridItemSpan(maxLineSpan) }) {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CatChip(if (ar) "الكل" else "All", cat == "all") { cat = "all" }
                f.categories.forEach { c -> CatChip(if (ar) c.ar else c.en, cat == c.id, c.id) { cat = c.id } }
            }
        }
        items(shown, key = { it.id }) { s ->
            Column(Modifier.tvClickable(RoundedCornerShape(14.dp), zoom = 1.04f) { open = s }, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Box(
                    Modifier.fillMaxWidth().aspectRatio(1.5f).clip(RoundedCornerShape(14.dp)).background(Color(0xFFE9DCC0))
                        .border(width = 3.dp, color = Green, shape = RoundedCornerShape(14.dp)),
                ) {
                    AsyncImage(storyImage(if (ar || s.coverEn.isBlank()) s.cover else s.coverEn), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                    if (s.id in read) Text("⭐", fontSize = 14.sp, modifier = Modifier.align(Alignment.TopEnd).padding(6.dp).clip(CircleShape).background(Color.White).padding(4.dp))
                }
                Text(if (ar) s.titleAr else s.titleEn, color = Color(0xFF3D2C00), fontWeight = FontWeight.Bold, fontSize = 15.sp, lineHeight = 20.sp, maxLines = 2)
                Text(if (ar) pagesAr(s.pages.size) else "${s.pages.size} pages", color = Brown, fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun CatChip(text: String, on: Boolean, icon: String? = null, onClick: () -> Unit) {
    Row(
        Modifier.clip(RoundedCornerShape(50)).background(if (on) Green else Color.White)
            .tvClickable(RoundedCornerShape(50)) { onClick() }.padding(start = if (icon != null) 6.dp else 14.dp, end = 14.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (icon != null) KidIcon(icon, 24.dp)
        Text(text, fontWeight = FontWeight.Bold, color = if (on) Color.White else Color(0xFF3D2C00), fontSize = 14.sp)
    }
}

/**
 * One book: 0 = the cover, 1..n = the pages, n + 1 = the lesson and questions. Pages are swiped (or turned with
 * the buttons / a TV remote) like a real book: the page turns around its inner edge in 3D, with a little shade.
 */
@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
private fun StoryBook(story: KidsStory, ar: Boolean, category: String, startPage: Int, onClose: () -> Unit, onDone: () -> Unit) {
    val n = story.pages.size
    val last = n + 1
    val pager = androidx.compose.foundation.pager.rememberPagerState(initialPage = startPage.coerceIn(0, story.pages.size + 1), pageCount = { last + 1 })
    val scope = rememberCoroutineScope()
    val i = pager.currentPage
    LaunchedEffect(i == last) { if (i == last) onDone() }
    fun go(k: Int) { scope.launch { pager.animateScrollToPage(k.coerceIn(0, last), animationSpec = androidx.compose.animation.core.tween(520)) } }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (ar) "المكتبة" else "Library", color = Brown, fontWeight = FontWeight.Bold, modifier = Modifier.tvClickable(RoundedCornerShape(50)) { onClose() }.padding(8.dp))
            Spacer(Modifier.weight(1f))
            Text("TilawaSpace · مجتمع تلاوة", color = Brown.copy(alpha = 0.7f), fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
        androidx.compose.foundation.pager.HorizontalPager(state = pager, beyondViewportPageCount = 1, verticalAlignment = Alignment.Top, modifier = Modifier.fillMaxWidth()) { k ->
            // -1..1: how far this page is from the centre. It turns around the edge nearest the next/previous page.
            val f = ((pager.currentPage - k) + pager.currentPageOffsetFraction).coerceIn(-1f, 1f)
            val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
            // A page already turned (f > 0) lifts around the spine — its start edge — and lies over the next one,
            // which waits flat underneath (kept in place, under a soft shadow).
            val turning = f > 0f
            Surface(
                color = Paper, shape = RoundedCornerShape(22.dp),
                modifier = Modifier.fillMaxWidth().zIndex(if (turning) 2f else 1f + f)
                    .graphicsLayer {
                        translationX = size.width * f * (if (rtl) -1f else 1f)
                        transformOrigin = androidx.compose.ui.graphics.TransformOrigin(if (rtl) 1f else 0f, 0.5f)
                        rotationY = if (turning) f * 100f * (if (rtl) 1f else -1f) else 0f
                        cameraDistance = 20f * density
                        alpha = when {
                            turning && f > 0.9f -> (1f - f) * 10f
                            f <= -0.999f -> 0f
                            else -> 1f
                        }
                        shadowElevation = 6f * density
                        this.shape = RoundedCornerShape(22.dp)
                        clip = true
                    },
            ) {
                Box {
                    BookPage(story, ar, category, k, n) { go(1) }
                    val shade = if (turning) 0.4f * f else 0.22f * -f
                    if (shade > 0f) Box(Modifier.matchParentSize().clip(RoundedCornerShape(22.dp)).background(Color.Black.copy(alpha = shade)))
                }
            }
        }
        if (i > 0) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { go(i - 1) }) { Text(if (ar) "السابق" else "Back", color = Color(0xFF3D2C00)) }
            // Dots for short books; a page counter when they wouldn't fit.
            if (last > 8) Text(if (i == last) (if (ar) "العبرة" else "The lesson") else if (ar) "$i من $n" else "$i / $n", color = Brown, fontWeight = FontWeight.Bold, fontSize = 14.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.weight(1f))
            else Row(Modifier.weight(1f), horizontalArrangement = Arrangement.Center) {
                for (k in 1..last) Box(Modifier.padding(3.dp).height(9.dp).width(if (k == i) 22.dp else 9.dp).clip(CircleShape).background(if (k == i) Green else if (k < i) Green.copy(alpha = 0.4f) else Color(0x22000000)))
            }
            Button(onClick = { if (i == last) onClose() else go(i + 1) }, colors = ButtonDefaults.buttonColors(containerColor = Green)) {
                Text(if (i == last) (if (ar) "كتاب آخر" else "Another book") else (if (ar) "التالي" else "Next"), fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.size(12.dp))
    }
}

/** One page of the book: the cover, a page (text first in the reading direction, the picture beside it), or the lesson. */
@Composable
private fun BookPage(story: KidsStory, ar: Boolean, category: String, k: Int, n: Int, onStart: () -> Unit) {
    BoxWithConstraints {
        val wide = maxWidth >= 640.dp
        // Comfortable reading on every screen: smaller type on small phones, larger on tablets and TVs.
        val small = maxWidth < 380.dp
        val body = when { small -> 18.sp; wide -> 23.sp; else -> 20.sp }
        val lh = when { small -> 32.sp; wide -> 42.sp; else -> 36.sp }
        when {
            k == 0 -> BookCover(story, ar, category, wide, onStart)
            k <= n -> {
                val p = story.pages[k - 1]
                val picture: @Composable (Modifier) -> Unit = { m -> AsyncImage(storyImage(p.img), null, m.aspectRatio(1.5f), contentScale = ContentScale.Crop) }
                val text: @Composable (Modifier) -> Unit = { m ->
                    Column(m.defaultMinSize(minHeight = 180.dp).background(Brush.verticalGradient(listOf(Paper, Color(0xFFF6ECD6)))).padding(horizontal = if (small) 16.dp else 22.dp, vertical = if (small) 16.dp else 20.dp), verticalArrangement = Arrangement.Center) {
                        Text(if (ar) p.ar else p.en, fontSize = body, lineHeight = lh, color = Ink, fontFamily = if (ar) quranFont() else null)
                    }
                }
                if (wide) Row(Modifier.height(androidx.compose.foundation.layout.IntrinsicSize.Min)) { text(Modifier.weight(1f).fillMaxHeight()); Box(Modifier.width(2.dp).fillMaxHeight().background(PaperEdge)); picture(Modifier.weight(1.35f)) }
                else Column { picture(Modifier.fillMaxWidth()); text(Modifier.fillMaxWidth()) }
            }
            else -> Column(Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(if (ar) "العبرة" else "The lesson", fontWeight = FontWeight.Bold, color = Green, fontSize = 19.sp)
                Text(if (ar) story.lessonAr else story.lessonEn, fontSize = body, lineHeight = lh, color = Ink)
                if (story.questions.isNotEmpty()) {
                    Text(if (ar) "لنتحاور" else "Let's talk", fontWeight = FontWeight.Bold, color = Green, fontSize = 19.sp)
                    story.questions.forEachIndexed { q, item -> Text("${q + 1}. " + (if (ar) item.ar else item.en), fontSize = if (small) 15.sp else 17.sp, lineHeight = if (small) 25.sp else 28.sp, color = Color(0xFF3D2C00)) }
                }
                Text((if (ar) "المصدر: " else "Source: ") + (if (ar) story.sourceAr else story.sourceEn), color = Brown, fontSize = 13.sp)
                Text(if (ar) "أحسنت! أتممتَ الكتاب ⭐" else "Well done! You finished the book ⭐", fontWeight = FontWeight.Bold, color = Green, fontSize = 17.sp)
            }
        }
    }
}

@Composable
private fun BookCover(story: KidsStory, ar: Boolean, category: String, wide: Boolean, onStart: () -> Unit) {
    val info: @Composable (Modifier) -> Unit = { m ->
        Column(m.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (category.isNotBlank()) Text(category, color = Color(0xFFF3D991), fontWeight = FontWeight.Bold, fontSize = 12.sp,
                modifier = Modifier.clip(RoundedCornerShape(50)).background(Green).padding(horizontal = 12.dp, vertical = 3.dp))
            Text(if (ar) story.titleAr else story.titleEn, color = Green, fontWeight = FontWeight.Bold, fontSize = if (wide) 26.sp else 22.sp, lineHeight = if (wide) 36.sp else 31.sp, fontFamily = if (ar) quranFont() else null)
            Text(if (ar) pagesAr(story.pages.size) + " · من إعداد مجتمع تلاوة" else "${story.pages.size} pages · by TilawaSpace", color = Brown, fontSize = 13.sp)
            Button(onClick = onStart, colors = ButtonDefaults.buttonColors(containerColor = Green)) { Text(if (ar) "ابدأ القراءة" else "Start reading", fontWeight = FontWeight.Bold) }
        }
    }
    val img: @Composable (Modifier) -> Unit = { m -> AsyncImage(storyImage(if (ar || story.coverEn.isBlank()) story.cover else story.coverEn), null, m.aspectRatio(1.5f), contentScale = ContentScale.Crop) }
    if (wide) Row(verticalAlignment = Alignment.CenterVertically) { info(Modifier.weight(1f)); img(Modifier.weight(1.35f)) }
    else Column { img(Modifier.fillMaxWidth()); info(Modifier.fillMaxWidth()) }
}

/** "٣ صفحات" for 3–10, "١٣ صفحة" from 11 (Arabic counting). */
private fun pagesAr(k: Int) = "$k " + (if (k in 3..10) "صفحات" else "صفحة")

@Composable
private fun kidShimmer(): androidx.compose.ui.graphics.Brush {
    val base = Color(0xFFE8DFC8)
    val light = Color(0xFFF5EFE0)
    val t = androidx.compose.animation.core.rememberInfiniteTransition(label = "shimmer")
    val x by t.animateFloat(
        initialValue = -600f, targetValue = 1400f,
        animationSpec = androidx.compose.animation.core.infiniteRepeatable(androidx.compose.animation.core.tween<Float>(1200, easing = androidx.compose.animation.core.LinearEasing)),
        label = "x",
    )
    return androidx.compose.ui.graphics.Brush.linearGradient(
        listOf(base, light, base),
        start = androidx.compose.ui.geometry.Offset(x, 0f), end = androidx.compose.ui.geometry.Offset(x + 400f, 120f),
    )
}

/** While the library loads: the shelf's own shape (header, categories, covers with titles), shimmering. */
@Composable
private fun StoriesSkeleton() {
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize()) {
        val cols = (maxWidth / 170.dp).toInt().coerceIn(2, 6)
        val brush = kidShimmer()
        Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SkeletonBox(Modifier.size(50.dp), RoundedCornerShape(14.dp), brush)
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    SkeletonBox(Modifier.width(160.dp).height(20.dp), brush = brush)
                    SkeletonBox(Modifier.width(230.dp).height(12.dp), brush = brush)
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(56, 110, 120, 100).forEach { SkeletonBox(Modifier.width(it.dp).height(38.dp), RoundedCornerShape(50), brush) }
            }
            repeat(3) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    repeat(cols) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                            SkeletonBox(Modifier.fillMaxWidth().aspectRatio(1.5f), RoundedCornerShape(14.dp), brush)
                            SkeletonBox(Modifier.fillMaxWidth(0.8f).height(14.dp), brush = brush)
                            SkeletonBox(Modifier.fillMaxWidth(0.35f).height(10.dp), brush = brush)
                        }
                    }
                }
            }
        }
    }
}
