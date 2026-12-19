package com.tilawaspace.app.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.CircularProgressIndicator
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.PlatformBackHandler
import com.tilawaspace.app.data.KidsStories
import com.tilawaspace.app.data.KidsStory
import com.tilawaspace.app.data.StoriesFile

private val Ink = Color(0xFF3D2C00)
private val Brown = Color(0xFF8A5A00)
private val Green = Color(0xFF0F5F4A)

private fun hex(s: String): Color = runCatching { Color(("FF" + s.removePrefix("#")).toLong(16)) }.getOrDefault(Green)

/**
 * Stories and lessons for children: the prophets (from the Quran), the Prophet's life ﷺ, authentic hadith and
 * a young Muslim's manners, as a picture book — a scene and a few lines per page, then the lesson.
 * Scenes only: never a picture of a prophet or a companion.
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
    LaunchedEffect(retry) { failed = false; runCatching { KidsStories.load() }.onSuccess { file = it }.onFailure { failed = true } }
    PlatformBackHandler(enabled = open != null) { open = null }

    val story = open
    if (story != null) {
        StoryReader(story, ar, onClose = { open = null }) { KidsStories.markRead(childId, story.id); read = KidsStories.read(childId) }
        return
    }
    val f = file
    if (f == null) {
        Column(Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            if (failed) {
                Text(if (ar) "تعذّر تحميل القصص — تأكد من الإنترنت" else "Couldn't load the stories — check the internet", color = Ink)
                Spacer(Modifier.height(10.dp))
                Button(onClick = { retry++ }, colors = ButtonDefaults.buttonColors(containerColor = Green)) { Text(if (ar) "إعادة المحاولة" else "Try again") }
            } else CircularProgressIndicator(color = Green)
        }
        return
    }
    val shown = f.stories.filter { cat == "all" || it.cat == cat }
    LazyVerticalGrid(
        GridCells.Adaptive(150.dp), Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("📚", fontSize = 40.sp)
                    Column {
                        Text(if (ar) "قصص وعِبَر" else "Stories & lessons", fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Green)
                        Text(
                            (if (ar) "${f.stories.size} قصة من القرآن والسنّة وأخلاق المسلم الصغير · قرأتَ ${read.size} ⭐" else "${f.stories.size} stories from the Quran, the Sunnah and good manners · ${read.size} read ⭐"),
                            color = Brown, fontSize = 13.sp,
                        )
                    }
                }
            }
        }
        item(span = { GridItemSpan(maxLineSpan) }) {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CatChip("✨ " + (if (ar) "الكل" else "All"), cat == "all") { cat = "all" }
                f.categories.forEach { c -> CatChip("${c.icon} ${if (ar) c.ar else c.en}", cat == c.id) { cat = c.id } }
            }
        }
        items(shown, key = { it.id }) { s ->
            val c1 = hex(s.colors.getOrElse(0) { "#0f5f4a" }); val c2 = hex(s.colors.getOrElse(1) { "#9fd8c2" })
            Box(
                Modifier.fillMaxWidth().aspectRatio(0.85f).clip(RoundedCornerShape(22.dp))
                    .background(Brush.verticalGradient(listOf(c2, c1)))
                    .tvClickable(RoundedCornerShape(22.dp), zoom = 1.04f) { open = s },
            ) {
                Box(Modifier.matchParentSize().background(Brush.verticalGradient(listOf(Color.Transparent, Color(0x66000000)), startY = 150f)))
                Text(s.cover, fontSize = 52.sp, modifier = Modifier.align(Alignment.TopStart).padding(12.dp))
                if (s.id in read) Text("⭐", fontSize = 16.sp, modifier = Modifier.align(Alignment.TopEnd).padding(10.dp).clip(CircleShape).background(Color.White).padding(5.dp))
                Column(Modifier.align(Alignment.BottomStart).padding(12.dp)) {
                    Text(if (ar) s.titleAr else s.titleEn, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 21.sp)
                    Text(if (ar) "${s.pages.size} صفحات" else "${s.pages.size} pages", color = Color.White.copy(alpha = 0.9f), fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
private fun CatChip(text: String, on: Boolean, onClick: () -> Unit) {
    Text(
        text, fontWeight = FontWeight.Bold, color = if (on) Color.White else Ink, fontSize = 14.sp,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(if (on) Green else Color.White)
            .tvClickable(RoundedCornerShape(50)) { onClick() }.padding(horizontal = 14.dp, vertical = 8.dp),
    )
}

@Composable
private fun StoryReader(story: KidsStory, ar: Boolean, onClose: () -> Unit, onDone: () -> Unit) {
    var i by remember(story.id) { mutableIntStateOf(0) }
    val last = story.pages.size // the lesson comes after the pages
    val atEnd = i == last
    LaunchedEffect(atEnd) { if (atEnd) onDone() }
    val c1 = hex(story.colors.getOrElse(0) { "#0f5f4a" }); val c2 = hex(story.colors.getOrElse(1) { "#9fd8c2" })
    val float by rememberInfiniteTransition().animateFloat(0f, -10f, infiniteRepeatable(tween(1600), RepeatMode.Reverse))
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (ar) story.titleAr else story.titleEn, fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Ink, modifier = Modifier.weight(1f))
            Text(if (ar) "القصص" else "Stories", color = Brown, fontWeight = FontWeight.Bold, modifier = Modifier.tvClickable(RoundedCornerShape(50)) { onClose() }.padding(8.dp))
        }
        // The scene.
        Box(
            Modifier.fillMaxWidth().height(230.dp).clip(RoundedCornerShape(28.dp)).background(Brush.verticalGradient(listOf(c1, c2))),
            contentAlignment = Alignment.Center,
        ) {
            listOf(0.1f to 0.15f, 0.8f to 0.12f, 0.3f to 0.5f, 0.88f to 0.55f, 0.55f to 0.08f).forEach { (x, y) ->
                Text("✦", color = Color.White.copy(alpha = 0.6f), fontSize = 14.sp, modifier = Modifier.align(Alignment.TopStart).padding(start = (x * 300).dp, top = (y * 200).dp))
            }
            Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(60.dp).background(Brush.verticalGradient(listOf(Color.Transparent, Color.White.copy(alpha = 0.25f)))))
            AnimatedContent(targetState = i, transitionSpec = { (fadeIn() + scaleIn(initialScale = 0.4f)) togetherWith fadeOut() }) { k ->
                Text(if (k >= last) "🏆" else story.pages[k].scene, fontSize = 110.sp, modifier = Modifier.graphicsLayer { translationY = float * density })
            }
        }
        // The page.
        Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (atEnd) {
                    Text(if (ar) "💡 العبرة" else "💡 The lesson", fontWeight = FontWeight.Bold, color = Green, fontSize = 18.sp)
                    Text(if (ar) story.lessonAr else story.lessonEn, fontSize = 21.sp, lineHeight = 36.sp, color = Ink)
                    Text("📖 " + (if (ar) story.sourceAr else story.sourceEn), color = Brown, fontSize = 13.sp)
                    Text(if (ar) "أحسنت! أتممتَ القصة ⭐" else "Well done! You finished the story ⭐", fontWeight = FontWeight.Bold, color = Green, fontSize = 17.sp)
                } else {
                    val p = story.pages[i]
                    Text(if (ar) p.ar else p.en, fontSize = 21.sp, lineHeight = 38.sp, color = Ink)
                }
            }
        }
        // Back / dots / next.
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { if (i > 0) i-- }, enabled = i > 0) {
                Text(if (ar) "السابق" else "Back", color = if (i > 0) Ink else Ink.copy(alpha = 0.4f))
            }
            Row(Modifier.weight(1f), horizontalArrangement = Arrangement.Center) {
                for (k in 0..last) Box(Modifier.padding(3.dp).height(10.dp).width(if (k == i) 24.dp else 10.dp).clip(CircleShape).background(if (k == i) c1 else if (k < i) c1.copy(alpha = 0.45f) else Color(0x22000000)))
            }
            Button(
                onClick = { if (atEnd) onClose() else i++ },
                colors = ButtonDefaults.buttonColors(containerColor = Green),
            ) { Text(if (atEnd) (if (ar) "قصة أخرى 📚" else "Another 📚") else (if (ar) "التالي" else "Next"), fontWeight = FontWeight.Bold) }
        }
        Spacer(Modifier.size(12.dp))
    }
}
