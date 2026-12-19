package com.tilawaspace.app.ui

import androidx.compose.animation.AnimatedContent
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
    LaunchedEffect(retry) { failed = false; runCatching { KidsStories.load() }.onSuccess { file = it }.onFailure { failed = true } }
    PlatformBackHandler(enabled = open != null) { open = null }

    val story = open
    if (story != null) {
        StoryBook(story, ar, file?.categories?.firstOrNull { it.id == story.cat }?.let { if (ar) it.ar else it.en } ?: "", onClose = { open = null }) {
            KidsStories.markRead(childId, story.id); read = KidsStories.read(childId); com.tilawaspace.app.data.AppStore.goodMoment()
        }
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
        GridCells.Adaptive(160.dp), Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("📚", fontSize = 38.sp)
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
                f.categories.forEach { c -> CatChip(if (ar) c.ar else c.en, cat == c.id) { cat = c.id } }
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
                Text(if (ar) "${s.pages.size} صفحات" else "${s.pages.size} pages", color = Brown, fontSize = 12.sp)
            }
        }
    }
}

@Composable
private fun CatChip(text: String, on: Boolean, onClick: () -> Unit) {
    Text(
        text, fontWeight = FontWeight.Bold, color = if (on) Color.White else Color(0xFF3D2C00), fontSize = 14.sp,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(if (on) Green else Color.White)
            .tvClickable(RoundedCornerShape(50)) { onClick() }.padding(horizontal = 14.dp, vertical = 8.dp),
    )
}

/** One book: 0 = the cover, 1..n = the pages, n + 1 = the lesson and questions. */
@Composable
private fun StoryBook(story: KidsStory, ar: Boolean, category: String, onClose: () -> Unit, onDone: () -> Unit) {
    var i by remember(story.id) { mutableIntStateOf(0) }
    val n = story.pages.size
    val last = n + 1
    LaunchedEffect(i == last) { if (i == last) onDone() }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(if (ar) "المكتبة" else "Library", color = Brown, fontWeight = FontWeight.Bold, modifier = Modifier.tvClickable(RoundedCornerShape(50)) { onClose() }.padding(8.dp))
            Spacer(Modifier.weight(1f))
            Text("TilawaSpace · مجتمع تلاوة", color = Brown.copy(alpha = 0.7f), fontSize = 12.sp, fontWeight = FontWeight.Bold)
        }
        AnimatedContent(targetState = i, transitionSpec = { (fadeIn() + slideInHorizontally { if (ar) -it / 6 else it / 6 }) togetherWith fadeOut() }) { k ->
            Surface(color = Paper, shape = RoundedCornerShape(22.dp), shadowElevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                BoxWithConstraints {
                    val wide = maxWidth >= 640.dp
                    when {
                        k == 0 -> BookCover(story, ar, category, wide) { i = 1 }
                        k <= n -> {
                            val p = story.pages[k - 1]
                            val picture: @Composable (Modifier) -> Unit = { m -> AsyncImage(storyImage(p.img), null, m.aspectRatio(1.5f), contentScale = ContentScale.Crop) }
                            val text: @Composable (Modifier) -> Unit = { m ->
                                Column(m.background(Brush.verticalGradient(listOf(Paper, Color(0xFFF6ECD6)))).padding(horizontal = 22.dp, vertical = 20.dp), verticalArrangement = Arrangement.Center) {
                                    Text(if (ar) p.ar else p.en, fontSize = 22.sp, lineHeight = 40.sp, color = Ink, fontFamily = if (ar) quranFont() else null)
                                    Spacer(Modifier.height(10.dp))
                                    Text("$k / $n", color = Color(0xFFA98A5A), fontSize = 13.sp, modifier = Modifier.align(Alignment.CenterHorizontally))
                                }
                            }
                            if (wide) Row { picture(Modifier.weight(1.35f)); Box(Modifier.width(2.dp).height(10.dp).background(PaperEdge)); text(Modifier.weight(1f)) }
                            else Column { picture(Modifier.fillMaxWidth()); text(Modifier.fillMaxWidth()) }
                        }
                        else -> Column(Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(if (ar) "💡 العبرة" else "💡 The lesson", fontWeight = FontWeight.Bold, color = Green, fontSize = 19.sp)
                            Text(if (ar) story.lessonAr else story.lessonEn, fontSize = 21.sp, lineHeight = 36.sp, color = Ink)
                            if (story.questions.isNotEmpty()) {
                                Text(if (ar) "🗨️ لنتحاور" else "🗨️ Let's talk", fontWeight = FontWeight.Bold, color = Green, fontSize = 19.sp)
                                story.questions.forEachIndexed { q, item -> Text("${q + 1}. " + (if (ar) item.ar else item.en), fontSize = 17.sp, lineHeight = 28.sp, color = Color(0xFF3D2C00)) }
                            }
                            Text("📖 " + (if (ar) story.sourceAr else story.sourceEn), color = Brown, fontSize = 13.sp)
                            Text(if (ar) "أحسنت! أتممتَ الكتاب ⭐" else "Well done! You finished the book ⭐", fontWeight = FontWeight.Bold, color = Green, fontSize = 17.sp)
                        }
                    }
                }
            }
        }
        if (i > 0) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { if (i > 0) i-- }) { Text(if (ar) "السابق" else "Back", color = Color(0xFF3D2C00)) }
            Row(Modifier.weight(1f), horizontalArrangement = Arrangement.Center) {
                for (k in 1..last) Box(Modifier.padding(3.dp).height(9.dp).width(if (k == i) 22.dp else 9.dp).clip(CircleShape).background(if (k == i) Green else if (k < i) Green.copy(alpha = 0.4f) else Color(0x22000000)))
            }
            Button(onClick = { if (i == last) onClose() else i++ }, colors = ButtonDefaults.buttonColors(containerColor = Green)) {
                Text(if (i == last) (if (ar) "كتاب آخر 📚" else "Another 📚") else (if (ar) "التالي" else "Next"), fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.size(12.dp))
    }
}

@Composable
private fun BookCover(story: KidsStory, ar: Boolean, category: String, wide: Boolean, onStart: () -> Unit) {
    val info: @Composable (Modifier) -> Unit = { m ->
        Column(m.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (category.isNotBlank()) Text(category, color = Color(0xFFF3D991), fontWeight = FontWeight.Bold, fontSize = 12.sp,
                modifier = Modifier.clip(RoundedCornerShape(50)).background(Green).padding(horizontal = 12.dp, vertical = 3.dp))
            Text(if (ar) story.titleAr else story.titleEn, color = Green, fontWeight = FontWeight.Bold, fontSize = 26.sp, lineHeight = 36.sp, fontFamily = if (ar) quranFont() else null)
            Text(if (ar) "${story.pages.size} صفحات · من إعداد مجتمع تلاوة" else "${story.pages.size} pages · by TilawaSpace", color = Brown, fontSize = 13.sp)
            Button(onClick = onStart, colors = ButtonDefaults.buttonColors(containerColor = Green)) { Text(if (ar) "ابدأ القراءة 📖" else "Start reading 📖", fontWeight = FontWeight.Bold) }
        }
    }
    val img: @Composable (Modifier) -> Unit = { m -> AsyncImage(storyImage(if (ar || story.coverEn.isBlank()) story.cover else story.coverEn), null, m.aspectRatio(1.5f), contentScale = ContentScale.Crop) }
    if (wide) Row(verticalAlignment = Alignment.CenterVertically) { img(Modifier.weight(1.35f)); info(Modifier.weight(1f)) }
    else Column { img(Modifier.fillMaxWidth()); info(Modifier.fillMaxWidth()) }
}
