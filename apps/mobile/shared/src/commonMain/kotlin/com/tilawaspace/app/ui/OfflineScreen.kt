package com.tilawaspace.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.Offline
import com.tilawaspace.app.data.QuranPlayer
import com.tilawaspace.app.data.RECITERS
import com.tilawaspace.app.data.SURAHS

private object TO {
    val title = Str("القرآن بدون إنترنت", "Quran offline")
    val hero = Str("حمّل المصحف والتلاوات على جهازك لتقرأ وتستمع في أي مكان — حتى بدون اتصال.", "Download the Quran and recitations to read and listen anywhere — even with no connection.")
    val used = Str("المساحة المستخدمة", "Storage used")
    val text = Str("نص المصحف كاملًا", "Full Quran text")
    val textHint = Str("١١٤ سورة بالرسم العثماني · أقل من ٢ ميجابايت", "114 surahs in Uthmani script · under 2 MB")
    val download = Str("تحميل", "Download")
    val downloaded = Str("تم التحميل", "Downloaded")
    val delete = Str("حذف", "Delete")
    val audio = Str("التلاوات الصوتية", "Recitations")
    val audioHint = Str("اختر القارئ ثم حمّل السور التي تريد سماعها بدون إنترنت.", "Pick a reciter, then download the surahs you want to hear offline.")
    val all = Str("تحميل كل السور", "Download all surahs")
    val allNote = Str("المصحف كاملًا بصوت قارئ واحد يحتاج تقريبًا ٥٠٠–٩٠٠ ميجابايت. يُفضّل استخدام Wi-Fi.", "The whole Quran in one voice takes about 500–900 MB. Wi-Fi recommended.")
    val deleteAll = Str("حذف تلاوات هذا القارئ", "Delete this reciter's audio")
    val surahs = Str("سورة", "surahs")
    val search = Str("ابحث عن سورة", "Search for a surah")
    val offlineReady = Str("جاهزة بدون إنترنت", "Ready offline")
    val failed = Str("تعذّر تحميل بعض الملفات — تحقّق من الاتصال وحاول مرة أخرى.", "Some files couldn't be downloaded — check your connection and try again.")
}

private fun mb(bytes: Long): String {
    val m = bytes / 1_048_576.0
    return if (m < 10) ((m * 10).toInt() / 10.0).toString() else m.toInt().toString()
}

/** Download the Quran text and recitations for offline use. */
@Composable
fun OfflineScreen() {
    val c = Tilawa.colors
    val ar = isAr()
    val version by Offline.version.collectAsState()
    val textProgress by Offline.textProgress.collectAsState()
    val audioProgress by Offline.audioProgress.collectAsState()
    val error by Offline.error.collectAsState()
    var reciterId by remember { mutableStateOf(QuranPlayer.reciter.id) }
    val reciter = RECITERS.firstOrNull { it.id == reciterId } ?: RECITERS[0]
    var query by remember { mutableStateOf("") }
    // Counts are cheap file checks; recomputed when a download finishes or the reciter changes.
    val textCount = remember(version, textProgress) { Offline.textCount() }
    val surahCount = remember(version, reciterId) { Offline.downloadedSurahs(reciter) }
    val used = remember(version) { Offline.totalBytes() }
    val audioUsed = remember(version, reciterId) { Offline.audioBytes(reciter) }
    val list = remember(query) {
        val q = query.trim()
        if (q.isEmpty()) SURAHS else SURAHS.filter { it.nameAr.contains(q) || it.nameTranslit.contains(q, true) || it.number.toString() == q }
    }

    ScreenFrame(title = t(TO.title)) { padding ->
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = padding.calculateTopPadding() + 12.dp, bottom = padding.calculateBottomPadding() + 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // Hero
            item {
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp))
                        .background(Brush.linearGradient(listOf(Color(0xFF14785C), Color(0xFF0A4434)))).padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Box(Modifier.size(48.dp).background(Color.White.copy(alpha = 0.14f), CircleShape), contentAlignment = Alignment.Center) {
                            Icon(PhR.CloudArrowDown, null, tint = Color(0xFFE9C46A), modifier = Modifier.size(28.dp))
                        }
                        Text(t(TO.title), color = Color.White, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge)
                    }
                    Text(t(TO.hero), color = Color.White.copy(alpha = 0.88f), style = MaterialTheme.typography.bodyMedium)
                    Row(
                        Modifier.clip(RoundedCornerShape(50)).background(Color.White.copy(alpha = 0.12f)).padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(PhR.WifiSlash, null, tint = Color.White, modifier = Modifier.size(16.dp))
                        Text("${t(TO.used)}: ⁦${mb(used)} MB⁩", color = Color.White, style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
            error?.let { item { Text(t(TO.failed), color = c.danger, style = MaterialTheme.typography.bodySmall) } }

            // Text
            item {
                OfflineCard {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        IconBadge(PhR.BookOpenText)
                        Column(Modifier.weight(1f)) {
                            Text(t(TO.text), fontWeight = FontWeight.Bold)
                            Text(t(TO.textHint), color = c.muted, style = MaterialTheme.typography.bodySmall)
                        }
                        when {
                            textProgress != null -> CircularProgressIndicator(progress = { textProgress ?: 0f }, modifier = Modifier.size(32.dp), strokeWidth = 3.dp, color = c.brand)
                            textCount == 114 -> DoneChip()
                            else -> Button(onClick = { Offline.downloadText() }, shape = RoundedCornerShape(50)) { Text(t(TO.download)) }
                        }
                    }
                    textProgress?.let { LinearProgressIndicator(progress = { it }, modifier = Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(50)), color = c.brand, trackColor = c.border, drawStopIndicator = {}) }
                    if (textCount == 114 && textProgress == null) TextButton(onClick = { Offline.deleteText() }) { Text(t(TO.delete), color = c.danger) }
                }
            }

            // Audio
            item {
                OfflineCard {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        IconBadge(PhR.Headphones)
                        Column(Modifier.weight(1f)) {
                            Text(t(TO.audio), fontWeight = FontWeight.Bold)
                            Text(t(TO.audioHint), color = c.muted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        RECITERS.forEach { r ->
                            val on = r.id == reciterId
                            Text(
                                if (ar) r.ar else r.en,
                                Modifier.clip(RoundedCornerShape(50)).background(if (on) c.brand else c.surface2)
                                    .border(1.dp, if (on) c.brand else c.border, RoundedCornerShape(50))
                                    .clickable { reciterId = r.id; QuranPlayer.setReciter(r.id) }.padding(horizontal = 14.dp, vertical = 8.dp),
                                color = if (on) Color.White else c.text, style = MaterialTheme.typography.labelLarge, maxLines = 1,
                            )
                        }
                    }
                    // Summary bar
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("⁦$surahCount / 114⁩ ${t(TO.surahs)}", fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Text("⁦${mb(audioUsed)} MB⁩", color = c.muted, style = MaterialTheme.typography.bodySmall)
                        }
                        LinearProgressIndicator(progress = { surahCount / 114f }, modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(50)), color = c.gold, trackColor = c.border, drawStopIndicator = {})
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { Offline.downloadAll(reciter) }, enabled = surahCount < 114, shape = RoundedCornerShape(50), modifier = Modifier.weight(1f)) {
                            Icon(PhR.DownloadSimple, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text(t(TO.all), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        if (audioUsed > 0) OutlinedButton(onClick = { Offline.deleteReciter(reciter) }, shape = RoundedCornerShape(50)) { Icon(PhR.Trash, t(TO.deleteAll), tint = c.danger) }
                    }
                    Text(t(TO.allNote), color = c.muted, style = MaterialTheme.typography.labelSmall)
                }
            }

            item { SearchField(query, { query = it }, t(TO.search)) }

            items(list, key = { it.number }) { s ->
                val k = Offline.key(reciter, s.number)
                val p = audioProgress[k]
                val done = remember(version, reciterId, s.number) { Offline.surahDownloaded(reciter, s.number) }
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(c.surface).border(1.dp, if (done) c.brand.copy(alpha = 0.35f) else c.border, RoundedCornerShape(14.dp))
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Box(Modifier.size(38.dp).background(if (done) c.brand else c.brandSoft, CircleShape), contentAlignment = Alignment.Center) {
                        Text(if (ar) arabicDigits(s.number) else "${s.number}", color = if (done) Color.White else c.brand, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    }
                    Column(Modifier.weight(1f)) {
                        Text(if (ar) "سورة ${s.nameAr}" else s.nameTranslit, fontWeight = FontWeight.SemiBold)
                        if (p != null) LinearProgressIndicator(progress = { p }, modifier = Modifier.fillMaxWidth().padding(top = 6.dp).height(4.dp).clip(RoundedCornerShape(50)), color = c.brand, trackColor = c.border, drawStopIndicator = {})
                        else Text(
                            if (done) t(TO.offlineReady) else "${if (ar) arabicDigits(s.ayahs) else s.ayahs} ${t(T.ayahCount)}",
                            color = if (done) c.brand else c.muted, style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    when {
                        p != null -> IconButton(onClick = { Offline.cancel(reciter, s.number) }) { Icon(PhR.StopCircle, null, tint = c.muted) }
                        done -> IconButton(onClick = { Offline.deleteSurah(reciter, s.number) }) { Icon(PhR.Trash, t(TO.delete), tint = c.muted) }
                        else -> IconButton(onClick = { Offline.downloadSurah(reciter, s.number) }) { Icon(PhR.DownloadSimple, t(TO.download), tint = c.brand) }
                    }
                }
            }
        }
    }
}

@Composable
private fun OfflineCard(content: @Composable () -> Unit) {
    val c = Tilawa.colors
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(c.surface).border(1.dp, c.border, RoundedCornerShape(18.dp)).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) { content() }
}

@Composable
private fun IconBadge(icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Box(Modifier.size(44.dp).background(Tilawa.colors.brandSoft, RoundedCornerShape(12.dp)), contentAlignment = Alignment.Center) {
        Icon(icon, null, tint = Tilawa.colors.brand, modifier = Modifier.size(24.dp))
    }
}

@Composable
private fun DoneChip() {
    Row(
        Modifier.clip(RoundedCornerShape(50)).background(Tilawa.colors.brandSoft).padding(horizontal = 10.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Icon(PhR.CheckCircle, null, tint = Tilawa.colors.brand, modifier = Modifier.size(16.dp))
        Text(t(TO.downloaded), color = Tilawa.colors.brand, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
    }
}
