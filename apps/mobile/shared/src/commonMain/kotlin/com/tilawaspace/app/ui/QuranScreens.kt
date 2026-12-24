package com.tilawaspace.app.ui

import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.layout.onGloballyPositioned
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
import androidx.compose.material3.TextButton
import androidx.compose.foundation.layout.heightIn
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
import com.tilawaspace.app.data.Mushaf
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import com.tilawaspace.app.data.QuranPlayer
import com.tilawaspace.app.data.QuranText
import com.tilawaspace.app.data.RECITERS
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.SurahText
import com.tilawaspace.app.data.sharedAudio
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch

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
                RowChevron()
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

/**
 * Reading the Quran as Madinah Mushaf pages (604), turned by swiping like a real mushaf: the next page comes
 * from the left. Opens at the page of [number]:[startAyah]; swiping carries on into the next surahs.
 * Tapping an ayah recites from it; the recitation turns the pages by itself while you follow it.
 */
@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun SurahScreen(number: Int, startAyah: Int) {
    val nav = nav()
    val ar = isAr()
    val startPage = remember(number, startAyah) { Mushaf.pageOf(number, startAyah.coerceIn(1, SURAHS[number - 1].ayahs)) }
    val pager = rememberPagerState(initialPage = startPage - 1) { Mushaf.PAGES }
    val page = pager.currentPage + 1
    val pageAyahs = remember(page) { Mushaf.ayahsOn(page) }
    val pageSurahs = remember(page) { pageAyahs.map { it.first }.distinct() }
    // A page can start with the end of the previous surah (Al-Kahf's first page ends Al-Isra): the screen follows
    // the surah that was opened (title, play button, scroll position) while it is on the page.
    val pageSurah = if (number in pageSurahs) number else pageSurahs.first()
    val pageStart: Pair<Int, Int> = if (number in pageSurahs) {
        if (page == startPage) number to startAyah.coerceIn(1, SURAHS[number - 1].ayahs) else pageAyahs.first { it.first == number }
    } else pageAyahs.first()
    var fontSize by remember { mutableIntStateOf(AppState.pref("quranFont")?.toIntOrNull() ?: 24) }
    val current by QuranPlayer.current.collectAsState()
    val playing by QuranPlayer.playing.collectAsState()
    val failed by QuranPlayer.failed.collectAsState()
    val missing by QuranPlayer.offlineMissing.collectAsState()
    val nowUrl by sharedAudio.playingUrl.collectAsState()
    LaunchedEffect(nowUrl) { QuranPlayer.syncWith(nowUrl) }
    // Remember where the reader stopped (the first ayah of the page on screen).
    LaunchedEffect(page) { val (s, a) = pageStart; if (current == null || !playing) AppState.setPref("lastRead", "$s:$a") }
    // Follow the recitation: when the recited ayah moves to the next page while the reader is on the page of the
    // previous ayah, turn the page. Opening another surah while a recitation plays stays on the surah you chose.
    fun pageOfRef(c: com.tilawaspace.app.data.AyahRef) = Mushaf.pageOf(c.surah, if (c.basmala) 1 else c.ayah)
    var followedPage by remember { mutableIntStateOf(QuranPlayer.current.value?.let { pageOfRef(it) } ?: 0) }
    LaunchedEffect(current) {
        val c = current ?: return@LaunchedEffect
        val target = pageOfRef(c)
        if (target != followedPage && followedPage == pager.currentPage + 1) pager.animateScrollToPage(target - 1)
        followedPage = target
    }
    var reciterMenu by remember { mutableStateOf(false) }
    // Under each ayah: the English meaning and/or the tafsir (remembered).
    var showEn by remember { mutableStateOf(com.tilawaspace.app.data.QuranExtras.showEn) }
    var showTafsir by remember { mutableStateOf(com.tilawaspace.app.data.QuranExtras.showTafsir) }
    var extrasMenu by remember { mutableStateOf(false) }

    ScreenFrame(
        // No title: the surah's name is right below (page strip and surah header); the bar keeps room for the actions.
        title = "",
        actions = {
            IconButton(onClick = { nav.push(Screen.Offline) }) { Icon(PhR.CloudArrowDown, t(Str("القرآن بدون إنترنت", "Quran offline"))) }
            if (current != null) {
                val shareScope = rememberCoroutineScope()
                IconButton(onClick = { shareScope.launch {
                    val c = current ?: return@launch; val s = SURAHS[c.surah - 1]; val a = if (c.basmala) 1 else c.ayah
                    val txt = runCatching { QuranText.get(c.surah).ayahs.getOrNull(a - 1) }.getOrNull() ?: return@launch
                    com.tilawaspace.app.shareText("$txt\n\nسورة ${s.nameAr} — الآية ${arabicDigits(a)}\nTilawaSpace")
                } }) { Icon(PhR.Export, if (ar) "مشاركة الآية" else "Share ayah") }
            }
            IconButton(onClick = { fontSize = (fontSize - 2).coerceAtLeast(16); AppState.setPref("quranFont", "$fontSize") }) { Icon(PhR.MagnifyingGlassMinus, t(T.fontSize)) }
            IconButton(onClick = { fontSize = (fontSize + 2).coerceAtMost(40); AppState.setPref("quranFont", "$fontSize") }) { Icon(PhR.MagnifyingGlassPlus, t(T.fontSize)) }
            Box {
                IconButton(onClick = { extrasMenu = true }) {
                    Icon(PhR.Globe, if (ar) "الترجمة والتفسير" else "Translation & tafsir", tint = if (showEn || showTafsir) Tilawa.colors.brand else androidx.compose.material3.LocalContentColor.current)
                }
                DropdownMenu(expanded = extrasMenu, onDismissRequest = { extrasMenu = false }) {
                    DropdownMenuItem(
                        text = { Text((if (showEn) "✓ " else "") + (if (ar) "الترجمة الإنجليزية" else "English translation")) },
                        onClick = { showEn = !showEn; com.tilawaspace.app.data.QuranExtras.showEn = showEn; extrasMenu = false },
                    )
                    DropdownMenuItem(
                        text = { Text((if (showTafsir) "✓ " else "") + (if (ar) "التفسير الميسر" else "Tafsir (Arabic)")) },
                        onClick = { showTafsir = !showTafsir; com.tilawaspace.app.data.QuranExtras.showTafsir = showTafsir; extrasMenu = false },
                    )
                }
            }
            Box {
                IconButton(onClick = { reciterMenu = true }) { Icon(PhR.UserSound, t(T.reciter)) }
                if (reciterMenu) ReciterPicker(QuranPlayer.reciter.id, onDismiss = { reciterMenu = false }) { reciterMenu = false; QuranPlayer.setReciter(it.id) }
            }
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding)) {
            // The Mushaf is always right-to-left: page 1 on the right, the next page comes from the left.
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                HorizontalPager(state = pager, modifier = Modifier.weight(1f).fillMaxWidth(), beyondViewportPageCount = 1, key = { it }) { index ->
                    // Opened at a surah that starts mid-page: scroll to its header (or the linked ayah).
                    MushafPage(index + 1, fontSize, current, focus = if (index + 1 == startPage) number to startAyah else null, showEn = showEn, showTafsir = showTafsir)
                }
            }
            // The player: the recitation in progress, or this page's surah ready to recite from the page.
            val c = current
            if (c != null && (playing || c.surah in pageSurahs)) {
                PlayerBar(c.surah, if (c.basmala) 0 else c.ayah, playing, failed, offlineMissing = missing, seekable = true)
            } else {
                val (s, a) = pageStart
                PlayerBar(s, 0, playing = false, failed = false, onPlay = { QuranPlayer.play(s, a) })
            }
        }
    }
}

/** One Mushaf page: surah headers where a surah begins, the basmala, then the ayahs in one justified flow. */
@Composable
private fun MushafPage(page: Int, fontSize: Int, current: com.tilawaspace.app.data.AyahRef?, focus: Pair<Int, Int>? = null, showEn: Boolean = false, showTafsir: Boolean = false) {
    val c = Tilawa.colors
    val ayahs = remember(page) { Mushaf.ayahsOn(page) }
    val surahs = remember(page) { ayahs.map { it.first }.distinct() }
    var reload by remember { mutableIntStateOf(0) }
    var texts by remember(page) { mutableStateOf<Map<Int, SurahText>?>(null) }
    var error by remember(page) { mutableStateOf(false) }
    LaunchedEffect(page, reload) {
        error = false
        runCatching { (surahs + listOf(1)).distinct().associateWith { QuranText.get(it) } }
            .onSuccess { texts = it }.onFailure { error = true }
    }
    var enTx by remember(page) { mutableStateOf<Map<Int, List<String>>>(emptyMap()) }
    var tafsirTx by remember(page) { mutableStateOf<Map<Int, List<String>>>(emptyMap()) }
    LaunchedEffect(page, showEn, reload) { if (showEn) runCatching { surahs.associateWith { com.tilawaspace.app.data.QuranExtras.get("en", it) } }.onSuccess { enTx = it } }
    LaunchedEffect(page, showTafsir, reload) { if (showTafsir) runCatching { surahs.associateWith { com.tilawaspace.app.data.QuranExtras.get("tafsir", it) } }.onSuccess { tafsirTx = it } }
    val tx = texts
    Column(Modifier.fillMaxSize().background(c.bg)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("سورة " + surahs.joinToString(" · ") { SURAHS[it - 1].nameAr }, color = c.muted, style = MaterialTheme.typography.labelMedium, modifier = Modifier.weight(1f), maxLines = 1)
            Text("الجزء ${arabicDigits(Mushaf.juzOfPage(page))}", color = c.muted, style = MaterialTheme.typography.labelMedium)
        }
        HorizontalDivider(color = c.border)
        Box(Modifier.weight(1f).fillMaxWidth()) {
            when {
                tx != null -> {
                  val scroll = rememberScrollState()
                  // Where the opened surah begins on this page (its header), measured once laid out.
                  var focusY by remember(page) { mutableStateOf<Int?>(null) }
                  LaunchedEffect(focusY) { focusY?.let { if (it > 0) scroll.animateScrollTo((it - 24).coerceAtLeast(0)) } }
                  Column(
                    Modifier.fillMaxSize().verticalScroll(scroll).padding(horizontal = 16.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    val brand = c.brand
                    val soft = c.brandSoft
                    val textColor = c.text
                    ayahs.groupBy { it.first }.forEach { (s, list) ->
                        val st = tx.getValue(s)
                        if (focus != null && focus.first == s && focusY == null) {
                            Box(Modifier.fillMaxWidth().height(0.dp).onGloballyPositioned { focusY = it.positionInParent().y.toInt() })
                        }
                        if (list.first().second == 1) {
                            SurahHeader(s, st.type)
                            if (s != 1 && s != 9) Text(
                                tx[1]?.ayahs?.firstOrNull() ?: "", fontFamily = quranFont(), fontSize = fontSize.sp, textAlign = TextAlign.Center,
                                color = if (current?.surah == s && current.basmala) brand else textColor,
                                modifier = Modifier.fillMaxWidth().padding(bottom = 4.dp),
                            )
                        }
                        if (showEn || showTafsir) {
                            // Ayah by ayah: the Arabic, then the English meaning and/or the tafsir under it.
                            list.forEach { (_, n) ->
                                val active = current?.surah == s && current.ayah == n && !current.basmala
                                Column(
                                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (active) soft else Color.Transparent)
                                        .clickable { QuranPlayer.play(s, n) }.padding(horizontal = 6.dp, vertical = 8.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    androidx.compose.runtime.CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                                        Text(
                                            st.ayahs.getOrElse(n - 1) { "" } + "\u00A0\u06DD" + arabicDigits(n), fontFamily = quranFont(), fontSize = fontSize.sp,
                                            lineHeight = (fontSize * 1.85).sp, color = if (active) brand else textColor, modifier = Modifier.fillMaxWidth(),
                                        )
                                    }
                                    if (showEn) androidx.compose.runtime.CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                                        Text(enTx[s]?.getOrNull(n - 1) ?: "…", style = MaterialTheme.typography.bodyMedium, color = textColor, modifier = Modifier.fillMaxWidth())
                                    }
                                    if (showTafsir) androidx.compose.runtime.CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                                        Text(
                                            "التفسير: " + (tafsirTx[s]?.getOrNull(n - 1) ?: "…"), style = MaterialTheme.typography.bodySmall, color = c.muted,
                                            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(c.surface2).padding(8.dp),
                                        )
                                    }
                                }
                                HorizontalDivider(color = c.border)
                            }
                            return@forEach
                        }
                        val annotated = androidx.compose.ui.text.buildAnnotatedString {
                            list.forEach { (_, n) ->
                                val active = current?.surah == s && current.ayah == n && !current.basmala
                                withLink(androidx.compose.ui.text.LinkAnnotation.Clickable("ayah-$s-$n") { QuranPlayer.play(s, n) }) {
                                    withStyle(androidx.compose.ui.text.SpanStyle(color = if (active) brand else textColor, background = if (active) soft else Color.Transparent)) {
                                        append(st.ayahs.getOrElse(n - 1) { "" })
                                    }
                                    append("\u00A0")
                                    withStyle(androidx.compose.ui.text.SpanStyle(color = brand)) { append("\u06DD${arabicDigits(n)}") }
                                    append(" ")
                                }
                            }
                        }
                        Text(
                            annotated, fontFamily = quranFont(), fontSize = fontSize.sp, lineHeight = (fontSize * 1.95).sp,
                            textAlign = TextAlign.Justify, color = textColor, modifier = Modifier.fillMaxWidth(),
                        )
                    }
                  }
                }
                error -> ErrorState(t(T.loadError)) { reload++ }
                else -> Loading(Modifier.fillMaxSize(), kind = SkeletonKind.Text, count = 6)
            }
        }
        Text(
            arabicDigits(page), color = c.muted, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
        )
    }
}

/** The ornamented band that opens a surah inside the Mushaf. */
@Composable
private fun SurahHeader(s: Int, type: String) {
    val surah = SURAHS[s - 1]
    Surface(color = Color(0xFF0F5F4A), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        Row(Modifier.padding(horizontal = 14.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(if (type == "medinan") "مدنية" else "مكية", color = Color(0xFFE9C46A), style = MaterialTheme.typography.labelMedium)
            Text("سورة ${surah.nameAr}", fontFamily = quranFont(), fontSize = 22.sp, color = Color.White, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.weight(1f))
            Text("${arabicDigits(surah.ayahs)} آية", color = Color(0xFFE9C46A), style = MaterialTheme.typography.labelMedium)
        }
    }
}

/** Mini player shown while a surah is being recited. */
@Composable
fun PlayerBar(
    surah: Int, ayah: Int, playing: Boolean, failed: Boolean, insetBottom: Boolean = true,
    /** The ayah isn't on the phone and there's no internet. */
    offlineMissing: Boolean = false,
    /** Play button when nothing of this surah is loaded yet (instead of resuming the current recitation). */
    onPlay: (() -> Unit)? = null,
    /** A full seek bar across the surah (the reader screen); the mini player shows a thin progress line. */
    seekable: Boolean = false,
    onOpen: (() -> Unit)? = null,
) {
    val ar = isAr()
    val nav = nav()
    val alt by QuranPlayer.offlineAlternative.collectAsState()
    val s = SURAHS[surah - 1]
    Surface(color = Tilawa.colors.player, shadowElevation = 3.dp, modifier = Modifier.fillMaxWidth()) {
        Column {
        // Hairline that separates the player from the content above it.
        Box(Modifier.fillMaxWidth().height(1.dp).background(Tilawa.colors.border))
        if (onPlay == null) SurahProgress(surah, ayah, playing, seekable)
        // Two rows so the surah name always has the full width (one row left it no room on phones):
        // the surah and reciter with the close button, then the controls centred under them.
        Column((if (insetBottom) Modifier.navigationBarsPadding() else Modifier).padding(start = 14.dp, end = 4.dp, top = 6.dp, bottom = 4.dp)) {
          Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
              Column(Modifier.weight(1f).then(if (onOpen != null) Modifier.clickable { onOpen() } else Modifier)) {
                Text(
                    if (ar) "سورة ${s.nameAr}" else s.nameTranslit,
                    fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                )
                val reciter = if (ar) QuranPlayer.reciter.ar else QuranPlayer.reciter.en
                Text(
                    when {
                        failed && offlineMissing && alt != null -> if (ar) "محمّلة بصوت ${alt?.ar} · اضغط للاستماع" else "Downloaded with ${alt?.en} · tap to listen"
                        failed && offlineMissing -> if (ar) "غير محمّلة للاستماع بدون إنترنت · حمّلها" else "Not downloaded for offline listening · download"
                        failed -> t(T.audioFailed)
                        ayah > 0 && ar -> "الآية ${arabicDigits(ayah)} · $reciter"
                        ayah > 0 -> "Ayah $ayah · $reciter"
                        else -> reciter
                    },
                    color = if (failed) Tilawa.colors.danger else Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall,
                    maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                    modifier = if (failed && offlineMissing) Modifier.clickable { alt?.let { QuranPlayer.useReciter(it) } ?: nav.push(Screen.Offline) } else Modifier,
                )
            }
              if (onPlay == null) IconButton(onClick = { QuranPlayer.stop() }) { Icon(PhR.X, t(T.stop)) }
          }
          Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterHorizontally)) {
            // Previous / next follow reading order (right-to-left in Arabic).
            IconButton(onClick = { QuranPlayer.skip(-1) }, enabled = onPlay == null) { Icon(PhF.SkipBack, null, Modifier.mirrorInRtl()) }
            FilledIconButton(onClick = { onPlay?.invoke() ?: QuranPlayer.toggle() }, colors = IconButtonDefaults.filledIconButtonColors(containerColor = Tilawa.colors.brand)) {
                if (rememberAudioPreparing(playing && onPlay == null, "$surah:$ayah")) ButtonSpinner(22.dp)
                else Icon(if (playing) PhF.Pause else PhF.Play, if (playing) t(T.pause) else t(T.play))
            }
            IconButton(onClick = { QuranPlayer.skip(1) }, enabled = onPlay == null) { Icon(PhF.SkipForward, null, Modifier.mirrorInRtl()) }
            // Repeat: off → this ayah → the whole surah (like the website).
            val repeat by QuranPlayer.repeat.collectAsState()
            IconButton(onClick = { QuranPlayer.cycleRepeat() }) {
                Icon(
                    if (repeat == "ayah") PhR.RepeatOnce else PhR.Repeat,
                    when (repeat) { "ayah" -> if (ar) "تكرار الآية" else "Repeating the ayah"; "surah" -> if (ar) "تكرار السورة" else "Repeating the surah"; else -> if (ar) "التكرار متوقف" else "Repeat off" },
                    tint = if (repeat == "off") Tilawa.colors.muted else Tilawa.colors.brand,
                    modifier = Modifier.size(22.dp).then(if (repeat == "off") Modifier else Modifier.clip(CircleShape).background(Tilawa.colors.brandSoft).padding(2.dp)),
                )
            }
          }
        }
        }
    }
}

/**
 * Progress through the surah, ayah by ayah: where the recitation is (the ayah plus how far into it).
 * Seekable on the reader screen: drag or tap to jump to any ayah, or within the ayah being recited.
 */
@Composable
private fun SurahProgress(surah: Int, ayah: Int, playing: Boolean, seekable: Boolean) {
    val ar = isAr()
    val count = SURAHS.getOrNull(surah - 1)?.ayahs ?: return
    var within by remember(surah, ayah) { mutableStateOf(0f) }
    var dragging by remember { mutableStateOf<Float?>(null) }
    LaunchedEffect(surah, ayah, playing) {
        while (true) {
            val d = sharedAudio.durationMs()
            within = if (d > 0) (sharedAudio.positionMs().toFloat() / d).coerceIn(0f, 1f) else 0f
            if (!playing) break
            kotlinx.coroutines.delay(250)
        }
    }
    val done = ((ayah.coerceAtLeast(1) - 1) + if (ayah > 0) within else 0f) / count
    if (!seekable) {
        androidx.compose.material3.LinearProgressIndicator(
            progress = { done }, modifier = Modifier.fillMaxWidth().height(2.dp),
            color = Tilawa.colors.brand, trackColor = Tilawa.colors.border, drawStopIndicator = {},
        )
        return
    }
    val f = dragging ?: done
    val shown = if (dragging != null) (f * count).toInt().plus(1).coerceIn(1, count) else ayah.coerceAtLeast(1)
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 14.dp).padding(top = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(if (ar) arabicDigits(shown) else "$shown", style = MaterialTheme.typography.labelMedium, color = Tilawa.colors.muted)
        SeekBar(
            fraction = f, enabled = true,
            onSeeking = { dragging = it },
            onSeek = { x ->
                dragging = null
                val pos = x * count
                val a = (pos.toInt() + 1).coerceIn(1, count)
                QuranPlayer.seekInSurah(a, pos - (a - 1))
            },
            modifier = Modifier.weight(1f),
        )
        Text(if (ar) arabicDigits(count) else "$count", style = MaterialTheme.typography.labelMedium, color = Tilawa.colors.muted)
    }
}


/** Choose a reciter: a searchable list (Arabic or English names), the current one marked. */
@Composable
internal fun ReciterPicker(currentId: String, onDismiss: () -> Unit, onPick: (com.tilawaspace.app.data.Reciter) -> Unit) {
    val ar = isAr()
    val c = Tilawa.colors
    var q by remember { mutableStateOf("") }
    val norm = { x: String -> x.lowercase().replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه").replace("ى", "ي") }
    val list = remember(q) { RECITERS.filter { q.isBlank() || norm(it.ar).contains(norm(q.trim())) || norm(it.en).contains(norm(q.trim())) } }
    androidx.compose.material3.AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (ar) "اختر القارئ (${arabicDigits(RECITERS.size)})" else "Choose a reciter (${RECITERS.size})") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                androidx.compose.material3.OutlinedTextField(
                    q, { q = it }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text(if (ar) "ابحث باسم القارئ" else "Search by name") },
                    leadingIcon = { Icon(PhR.MagnifyingGlass, null) },
                )
                androidx.compose.foundation.lazy.LazyColumn(Modifier.heightIn(max = 420.dp)) {
                    items(list.size) { i ->
                        val r = list[i]
                        val on = r.id == currentId
                        Row(
                            Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(if (on) c.brandSoft else Color.Transparent)
                                .clickable { onPick(r) }.padding(horizontal = 12.dp, vertical = 11.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(if (ar) r.ar else r.en, fontWeight = if (on) FontWeight.Bold else FontWeight.Normal, color = if (on) c.brand else c.text)
                                if (r.missing.isNotEmpty()) Text(
                                    if (ar) "${arabicDigits(114 - r.missing.size)} سورة بصوته، والباقي بصوت ${RECITERS[0].ar}"
                                    else "${114 - r.missing.size} surahs in his voice, the rest by ${RECITERS[0].en}",
                                    color = c.muted, style = MaterialTheme.typography.bodySmall,
                                )
                            }
                            if (on) Text("✓", color = c.brand, fontWeight = FontWeight.Bold)
                        }
                    }
                    if (list.isEmpty()) item { Text(if (ar) "لا نتائج" else "No results", color = c.muted, modifier = Modifier.padding(12.dp)) }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}
