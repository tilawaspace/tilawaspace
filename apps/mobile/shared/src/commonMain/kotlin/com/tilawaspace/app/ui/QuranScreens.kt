package com.tilawaspace.app.ui

import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.withLink
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.SkipPrevious
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.RecordVoiceOver
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.ZoomOut
import androidx.compose.material.icons.outlined.ZoomIn
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.runtime.CompositionLocalProvider
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.QuranPlayer
import com.tilawaspace.app.data.QuranText
import com.tilawaspace.app.data.RECITERS
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.SurahText
import com.tilawaspace.app.data.sharedAudio

/** Arabic-Indic digits for ayah numbers inside the mushaf text. */
fun arabicDigits(n: Int): String = n.toString().map { if (it.isDigit()) '٠' + (it - '0') else it }.joinToString("")

/** Removes Arabic diacritics so "الفاتحه" / "فاتحة" match. */
private fun normalize(s: String) = s.lowercase()
    .filter { it !in 'ً'..'ٟ' && it != 'ٰ' && it != 'ـ' && it != '\'' && it != '-' && it != ' ' }
    .replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه').replace('ى', 'ي')

/** Tab: the 114 surahs, search, and "continue reading". */
@Composable
fun QuranScreen(contentPadding: PaddingValues) {
    val nav = nav()
    val ar = isAr()
    var query by remember { mutableStateOf("") }
    val last = remember { QuranPlayer.lastRead() }
    val list = remember(query) {
        val q = normalize(query.trim())
        if (q.isEmpty()) SURAHS
        else SURAHS.filter { normalize(it.nameAr).contains(q) || normalize(it.nameTranslit).contains(q) || it.number.toString() == q }
    }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = contentPadding) {
        item {
            SearchField(query, { query = it }, t(T.searchSurah), Modifier.padding(16.dp, 12.dp, 16.dp, 4.dp))
        }
        if (query.isBlank()) item {
            // Offline downloads
            Row(
                Modifier.fillMaxWidth().padding(16.dp, 8.dp, 16.dp, 0.dp).clip(RoundedCornerShape(14.dp)).background(Tilawa.colors.goldSoft)
                    .clickable { nav.push(Screen.Offline) }.padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Icon(PhR.CloudArrowDown, null, tint = Tilawa.colors.gold, modifier = Modifier.size(26.dp))
                Column(Modifier.weight(1f)) {
                    Text(t(Str("القرآن بدون إنترنت", "Quran offline")), fontWeight = FontWeight.SemiBold)
                    Text(t(Str("حمّل المصحف والتلاوات على جهازك", "Download the text and recitations")), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                }
                Text(if (ar) "‹" else "›", color = Tilawa.colors.muted, fontSize = 20.sp)
            }
        }
        if (last != null && query.isBlank()) item {
            val s = SURAHS[last.first - 1]
            Surface(
                color = Color(0xFF0F5F4A), shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth().padding(16.dp, 8.dp).clickable { nav.push(Screen.Surah(last.first, last.second)) },
            ) {
                Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    Icon(PhR.BookOpenText, null, tint = Color(0xFFE9C46A), modifier = Modifier.size(32.dp))
                    Column(Modifier.weight(1f)) {
                        Text(t(T.continueReading), color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.bodySmall)
                        Text(
                            if (ar) "سورة ${s.nameAr} · الآية ${arabicDigits(last.second)}" else "${s.nameTranslit} · Ayah ${last.second}",
                            color = Color.White, fontWeight = FontWeight.Bold, fontFamily = quranFont(), fontSize = 18.sp,
                        )
                    }
                }
            }
        }
        items(list, key = { it.number }) { s ->
            Row(
                Modifier.fillMaxWidth().clickable { nav.push(Screen.Surah(s.number, 1)) }.padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Box(Modifier.size(40.dp).background(Tilawa.colors.brandSoft, CircleShape), contentAlignment = Alignment.Center) {
                    Text(if (ar) arabicDigits(s.number) else "${s.number}", color = Tilawa.colors.brand, fontWeight = FontWeight.Bold)
                }
                Column(Modifier.weight(1f)) {
                    Text(if (ar) s.nameAr else s.nameTranslit, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.titleMedium)
                    Text("${if (ar) arabicDigits(s.ayahs) else s.ayahs} ${t(T.ayahCount)}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                }
                Text(s.nameAr, fontFamily = quranFont(), fontSize = 22.sp, color = Tilawa.colors.brand)
            }
            HorizontalDivider(color = Tilawa.colors.border, modifier = Modifier.padding(start = 70.dp, end = 16.dp))
        }
    }
}

private const val AYAHS_PER_BLOCK = 8

/** Reading a surah with the Madinah Mushaf text and ayah-by-ayah recitation. */
@Composable
fun SurahScreen(number: Int, startAyah: Int) {
    val nav = nav()
    val surah = SURAHS[number - 1]
    val ar = isAr()
    var text by remember(number) { mutableStateOf<SurahText?>(null) }
    var basmala by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var reload by remember { mutableIntStateOf(0) }
    var fontSize by remember { mutableIntStateOf(AppState.pref("quranFont")?.toIntOrNull() ?: 26) }
    val current by QuranPlayer.current.collectAsState()
    val playing by QuranPlayer.playing.collectAsState()
    val failed by QuranPlayer.failed.collectAsState()
    val nowUrl by sharedAudio.playingUrl.collectAsState()
    LaunchedEffect(nowUrl) { QuranPlayer.syncWith(nowUrl) }
    val listState = rememberLazyListState()
    // Header items before the first ayah: title card (+ basmala).
    val showBasmala = number != 1 && number != 9
    val headerCount = if (showBasmala) 2 else 1

    LaunchedEffect(number, reload) {
        error = null
        runCatching {
            text = QuranText.get(number)
            if (showBasmala) basmala = QuranText.get(1).ayahs.firstOrNull()
        }.onFailure { error = it.message ?: "" }
    }
    LaunchedEffect(text) {
        if (text != null && startAyah > 1) listState.scrollToItem(headerCount + (startAyah - 1) / AYAHS_PER_BLOCK)
        if (text != null) AppState.setPref("lastRead", "$number:$startAyah")
    }
    // Follow the recitation.
    LaunchedEffect(current) {
        val c = current ?: return@LaunchedEffect
        if (c.surah == number && text != null && !c.basmala) {
            val idx = headerCount + (c.ayah - 1) / AYAHS_PER_BLOCK
            val visible = listState.layoutInfo.visibleItemsInfo.map { it.index }
            if (idx !in visible) listState.animateScrollToItem(idx)
        }
    }
    var reciterMenu by remember { mutableStateOf(false) }

    ScreenFrame(
        title = if (ar) "سورة ${surah.nameAr}" else surah.nameTranslit,
        actions = {
            IconButton(onClick = { nav.push(Screen.Offline) }) { Icon(PhR.CloudArrowDown, t(Str("القرآن بدون إنترنت", "Quran offline"))) }
            IconButton(onClick = { fontSize = (fontSize - 2).coerceAtLeast(18); AppState.setPref("quranFont", "$fontSize") }) { Icon(PhR.MagnifyingGlassMinus, t(T.fontSize)) }
            IconButton(onClick = { fontSize = (fontSize + 2).coerceAtMost(44); AppState.setPref("quranFont", "$fontSize") }) { Icon(PhR.MagnifyingGlassPlus, t(T.fontSize)) }
            Box {
                IconButton(onClick = { reciterMenu = true }) { Icon(PhR.UserSound, t(T.reciter)) }
                DropdownMenu(expanded = reciterMenu, onDismissRequest = { reciterMenu = false }) {
                    RECITERS.forEach { r ->
                        DropdownMenuItem(
                            text = { Text(if (ar) r.ar else r.en, fontWeight = if (r.id == QuranPlayer.reciter.id) FontWeight.Bold else FontWeight.Normal) },
                            onClick = { reciterMenu = false; QuranPlayer.setReciter(r.id) },
                        )
                    }
                }
            }
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            Box(Modifier.weight(1f)) {
                val tx = text
                when {
                    tx != null -> CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                        LazyColumn(state = listState, modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 16.dp)) {
                            item {
                                Surface(color = Color(0xFF0F5F4A), shape = RoundedCornerShape(18.dp), modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                                    Column(Modifier.padding(18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                        Text("سورة ${surah.nameAr}", fontFamily = quranFont(), fontSize = 30.sp, color = Color.White, fontWeight = FontWeight.Bold)
                                        Text(
                                            "${if (tx.type == "medinan") "مدنية" else "مكية"} · ${arabicDigits(surah.ayahs)} آية",
                                            color = Color(0xFFE9C46A), style = MaterialTheme.typography.bodyMedium,
                                        )
                                        Spacer(Modifier.height(10.dp))
                                        Surface(
                                            shape = RoundedCornerShape(50), color = Color.White.copy(alpha = 0.15f),
                                            modifier = Modifier.clickable { QuranPlayer.play(number, 1) },
                                        ) {
                                            Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                                                Icon(PhF.Play, null, tint = Color.White)
                                                Spacer(Modifier.width(6.dp))
                                                Text(t(T.playSurah), color = Color.White)
                                            }
                                        }
                                    }
                                }
                            }
                            if (showBasmala) item {
                                Text(
                                    basmala ?: "", fontFamily = quranFont(), fontSize = (fontSize + 2).sp, textAlign = TextAlign.Center,
                                    color = if (current?.surah == number && current?.basmala == true) Tilawa.colors.brand else Tilawa.colors.text,
                                    modifier = Modifier.fillMaxWidth().padding(16.dp, 4.dp, 16.dp, 12.dp),
                                )
                            }
                            // Mushaf layout: the ayahs follow each other in one flowing text, each ending with its marker.
                            // Split in blocks of AYAHS_PER_BLOCK so long surahs stay smooth and can scroll to the recited ayah.
                            itemsIndexed(tx.ayahs.indices.chunked(AYAHS_PER_BLOCK)) { _, block ->
                                val brand = Tilawa.colors.brand
                                val soft = Tilawa.colors.brandSoft
                                val textColor = Tilawa.colors.text
                                val annotated = androidx.compose.ui.text.buildAnnotatedString {
                                    block.forEach { i ->
                                        val n = i + 1
                                        val active = current?.surah == number && current?.ayah == n && current?.basmala == false
                                        withLink(androidx.compose.ui.text.LinkAnnotation.Clickable("ayah-$n") { QuranPlayer.play(number, n) }) {
                                            withStyle(androidx.compose.ui.text.SpanStyle(color = if (active) brand else textColor, background = if (active) soft else Color.Transparent)) {
                                                append(tx.ayahs[i])
                                            }
                                            append("\u00A0")
                                            withStyle(androidx.compose.ui.text.SpanStyle(color = brand)) { append("\u06DD${arabicDigits(n)}") }
                                            append(" ")
                                        }
                                    }
                                }
                                Text(
                                    annotated, fontFamily = quranFont(), fontSize = fontSize.sp, lineHeight = (fontSize * 2.0).sp,
                                    textAlign = TextAlign.Justify, modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 2.dp),
                                )
                            }
                        }
                    }
                    error != null -> ErrorState(t(T.loadError)) { reload++ }
                    else -> Loading(Modifier.fillMaxSize(), kind = SkeletonKind.Text, count = 6)
                }
            }
            val c = current
            if (c != null) PlayerBar(c.surah, if (c.basmala) 0 else c.ayah, playing, failed)
        }
    }
}

/** Mini player shown while a surah is being recited. */
@Composable
fun PlayerBar(surah: Int, ayah: Int, playing: Boolean, failed: Boolean, insetBottom: Boolean = true, onOpen: (() -> Unit)? = null) {
    val ar = isAr()
    val s = SURAHS[surah - 1]
    Surface(color = Tilawa.colors.player, shadowElevation = 3.dp, modifier = Modifier.fillMaxWidth()) {
        Column {
        // Hairline that separates the player from the content above it.
        Box(Modifier.fillMaxWidth().height(1.dp).background(Tilawa.colors.border))
        Row(
            (if (insetBottom) Modifier.navigationBarsPadding() else Modifier).padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Column(Modifier.weight(1f).then(if (onOpen != null) Modifier.clickable { onOpen() } else Modifier)) {
                Text(
                    if (ar) "سورة ${s.nameAr}" else s.nameTranslit,
                    fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                )
                val reciter = if (ar) QuranPlayer.reciter.ar else QuranPlayer.reciter.en
                Text(
                    when {
                        failed -> t(T.audioFailed)
                        ayah > 0 && ar -> "الآية ${arabicDigits(ayah)} · $reciter"
                        ayah > 0 -> "Ayah $ayah · $reciter"
                        else -> reciter
                    },
                    color = if (failed) Tilawa.colors.danger else Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall,
                    maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                )
            }
            // Previous / next follow reading order (right-to-left in Arabic).
            IconButton(onClick = { QuranPlayer.skip(-1) }) { Icon(PhF.SkipBack, null, Modifier.mirrorInRtl()) }
            FilledIconButton(onClick = { QuranPlayer.toggle() }, colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand)) {
                Icon(if (playing) PhF.Pause else PhF.Play, if (playing) t(T.pause) else t(T.play))
            }
            IconButton(onClick = { QuranPlayer.skip(1) }) { Icon(PhF.SkipForward, null, Modifier.mirrorInRtl()) }
            IconButton(onClick = { QuranPlayer.stop() }) { Icon(PhR.X, t(T.stop)) }
        }
        }
    }
}
