package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.ui.graphics.drawscope.scale
import com.tilawaspace.app.encodeJpeg
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.clickable
import androidx.compose.foundation.border
import androidx.compose.foundation.background
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FiberManualRecord
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.outlined.LibraryMusic
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.Videocam
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.graphics.Color
import com.tilawaspace.app.AudioPlayer
import com.tilawaspace.app.AudioRecorder
import com.tilawaspace.app.LocalFiles
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.imageToJpeg
import com.tilawaspace.app.rememberCameraLauncher
import com.tilawaspace.app.rememberMicrophonePermission
import androidx.compose.runtime.collectAsState
import io.github.vinceglb.filekit.compose.rememberFilePickerLauncher
import io.github.vinceglb.filekit.core.PickerMode
import io.github.vinceglb.filekit.core.PickerType
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.jetbrains.compose.resources.decodeToImageBitmap

/** A file attached to the post, kept in memory until it's uploaded on publish. */
@OptIn(ExperimentalResourceApi::class)
private class Attachment(val bytes: ByteArray, val fileName: String, val mime: String, val kind: String, val label: String) {
    val preview: ImageBitmap? by lazy { if (kind == "IMAGE") runCatching { bytes.decodeToImageBitmap() }.getOrNull() else null }
}

private val AUDIO_TYPES = mapOf("mp3" to "audio/mpeg", "m4a" to "audio/mp4", "aac" to "audio/aac", "wav" to "audio/wav", "ogg" to "audio/ogg", "webm" to "audio/webm")
private const val MAX_IMAGE = 8L * 1024 * 1024
private const val MAX_AUDIO = 40L * 1024 * 1024

private fun mmss(sec: Int) = "${sec / 60}:${(sec % 60).toString().padStart(2, '0')}"

/** New post: text, photo, audio file or an in-app recording, the surah recited, and who can see it. */
@OptIn(ExperimentalLayoutApi::class, ExperimentalResourceApi::class)
@Composable
fun ComposeScreen(onPublished: () -> Unit) {
    val composeNav = nav()
    val scope = rememberCoroutineScope()
    val ar = isAr()
    var text by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("TEXT") }
    var visibility by remember { mutableStateOf("PUBLIC") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var attachment by remember { mutableStateOf<Attachment?>(null) }
    /** Photos 2…10 of a multi-photo post (the first one, the cover, is [attachment]). */
    var morePhotos by remember { mutableStateOf(listOf<Attachment>()) }
    var surah by remember { mutableStateOf<Int?>(null) }
    var fromAyah by remember { mutableStateOf("") }
    var toAyah by remember { mutableStateOf("") }
    var evaluation by remember { mutableStateOf(true) }
    var surahMenu by remember { mutableStateOf(false) }
    var fromAyahMenu by remember { mutableStateOf(false) }
    var toAyahMenu by remember { mutableStateOf(false) }
    // Audio preview
    val previewPlayer = remember { AudioPlayer() }
    val previewPlaying by previewPlayer.playingUrl.collectAsState()
    // Recording
    val recorder = remember { AudioRecorder() }
    var recording by remember { mutableStateOf(false) }
    var seconds by remember { mutableIntStateOf(0) }
    DisposableEffect(Unit) { onDispose { recorder.cancel(); previewPlayer.release() } }
    LaunchedEffect(recording) { seconds = 0; while (recording) { delay(1000); seconds++ } }

    val tooBig = if (ar) "الملف أكبر من المسموح" else "The file is too large"
    val notImage = if (ar) "تعذّر قراءة الصورة" else "Couldn't read the photo"
    val micDenied = t(T.micDenied)
    val recordedLabel = t(T.recordedAudio)
    val needsAudio = t(T.recitationNeedsAudio)

    val maxPhotos = if (ar) "حتى 10 صور في المنشور الواحد" else "Up to 10 photos in one post"
    // Several photos at once (up to 10 per post): the first is the cover, the rest follow in order.
    val pickImage = rememberFilePickerLauncher(type = PickerType.Image, mode = PickerMode.Multiple(maxItems = 10)) { files ->
        if (!files.isNullOrEmpty()) scope.launch {
            error = null
            val room = 10 - (if (attachment?.kind == "IMAGE") 1 + morePhotos.size else 0)
            if (files.size > room) error = maxPhotos
            val added = files.take(room.coerceAtLeast(0)).mapNotNull { file ->
                val raw = runCatching { file.readBytes() }.getOrNull() ?: return@mapNotNull null
                val gif = file.name.endsWith(".gif", ignoreCase = true)
                val bytes = if (gif) raw else imageToJpeg(raw)
                when {
                    bytes == null -> { error = notImage; null }
                    bytes.size > MAX_IMAGE -> { error = tooBig; null }
                    else -> Attachment(bytes, if (gif) "photo.gif" else "photo.jpg", if (gif) "image/gif" else "image/jpeg", "IMAGE", file.name)
                }
            }
            if (added.isEmpty()) return@launch
            if (attachment?.kind == "IMAGE") morePhotos = morePhotos + added
            else { attachment = added.first(); morePhotos = added.drop(1) }
        }
    }
    val pickAudio = rememberFilePickerLauncher(type = PickerType.File(AUDIO_TYPES.keys.toList()), mode = PickerMode.Single) { file ->
        if (file != null) scope.launch {
            error = null
            val bytes = runCatching { file.readBytes() }.getOrNull() ?: return@launch
            val ext = file.name.substringAfterLast('.', "").lowercase()
            if (bytes.size > MAX_AUDIO) error = tooBig
            else attachment = Attachment(bytes, "audio.${ext.ifEmpty { "mp3" }}", AUDIO_TYPES[ext] ?: "audio/mpeg", "AUDIO", file.name)
        }
    }
    val videoTooBig = if (ar) "الفيديو أكبر من 100 ميجابايت" else "The video is larger than 100 MB"
    val pickVideo = rememberFilePickerLauncher(type = PickerType.Video, mode = PickerMode.Single) { file ->
        if (file != null) scope.launch {
            error = null
            val size = file.getSize() ?: 0L
            if (size > 100L * 1024 * 1024) { error = videoTooBig; return@launch }
            val bytes = runCatching { file.readBytes() }.getOrNull() ?: return@launch
            val ext = file.name.substringAfterLast('.', "mp4").lowercase()
            val mime = when (ext) { "mov" -> "video/quicktime"; "webm" -> "video/webm"; else -> "video/mp4" }
            attachment = Attachment(bytes, "video.$ext", mime, "VIDEO", file.name)
        }
    }
    val askMic = rememberMicrophonePermission { granted ->
        if (!granted) error = micDenied
        else if (recorder.start()) { error = null; recording = true }
        else error = micDenied
    }
    val takePhoto = rememberCameraLauncher { bytes ->
        if (bytes != null) {
            val jpg = imageToJpeg(bytes)
            if (jpg == null) error = notImage
            else if (jpg.size > MAX_IMAGE) error = tooBig
            else {
                val att = Attachment(jpg, "camera.jpg", "image/jpeg", "IMAGE", if (ar) "صورة الكاميرا" else "Camera photo")
                if (attachment?.kind == "IMAGE") morePhotos = morePhotos + att
                else attachment = att
            }
        }
    }

    val isRecitation = type == "RECITATION"
    // Short text can be posted as a designed image card (as on the website).
    var asCard by remember { mutableStateOf(false) }
    var cardTheme by remember { mutableStateOf(CARD_THEMES[0]) }
    val measurer = androidx.compose.ui.text.rememberTextMeasurer()
    val cardFont = quranFont()
    val me = AppState.me.value
    val brand = me?.let { "\u2066@${it.username}\u2069 · tilawaspace.com" } ?: "tilawaspace.com"
    val canBeCard = attachment == null && !recording && !isRecitation && fitsCard(text)
    val useCard = asCard && canBeCard
    val canPublish = !busy && !recording && when {
        isRecitation -> (attachment?.kind == "AUDIO" || attachment?.kind == "VIDEO") && surah != null
        else -> text.isNotBlank() || attachment != null
    }

    ScreenFrame(title = t(T.newPost)) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("TEXT", "RECITATION", "ACHIEVEMENT", "ANNOUNCEMENT", "TEACHING_AD").forEach { tp ->
                    FilterChip(selected = type == tp, onClick = { type = tp }, label = { Text(postTypeName(tp)) })
                }
                // A competition has its own form (dates, places, joining rules…).
                FilterChip(selected = false, onClick = { composeNav.push(Screen.CompetitionForm()) }, label = { Text(postTypeName("COMPETITION")) },
                    leadingIcon = { androidx.compose.material3.Icon(PhR.Medal, null, Modifier.size(18.dp), tint = Tilawa.colors.gold) })
            }
            OutlinedTextField(
                value = text, onValueChange = { if (it.length <= 5000) text = it },
                placeholder = { Text(t(T.composeHint)) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 140.dp), shape = RoundedCornerShape(16.dp),
            )

            if (canBeCard) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(if (ar) "نشر النص كصورة" else "Post the text as an image", Modifier.weight(1f))
                    AppSwitch(asCard, { asCard = it })
                }
                if (useCard) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CARD_THEMES.forEach { th ->
                            Box(Modifier.size(34.dp).clip(CircleShape).background(th.bg1).border(if (th == cardTheme) 3.dp else 1.dp, if (th == cardTheme) Tilawa.colors.brand else Tilawa.colors.border, CircleShape).clickable { cardTheme = th })
                        }
                    }
                    val layout = remember(text, cardTheme) { layoutCardText(measurer, text, cardTheme, cardFont) }
                    val brandLayout = remember(brand, cardTheme) { layoutBrand(measurer, brand, cardTheme) }
                    androidx.compose.foundation.Canvas(Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(16.dp))) {
                        val k = size.width / 1080f
                        scale(k, k, androidx.compose.ui.geometry.Offset.Zero) { drawTextCard(layout, brandLayout, cardTheme) }
                    }
                }
            }
            // Attachment preview / recorder.
            val att = attachment
            when {
                recording -> Surface(shape = RoundedCornerShape(16.dp), color = Tilawa.colors.surface2, modifier = Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Icon(PhF.Record, null, tint = Tilawa.colors.danger)
                        Text("${t(T.recording)}  ${mmss(seconds)}", Modifier.weight(1f), fontWeight = FontWeight.SemiBold)
                        IconButton(onClick = { recorder.cancel(); recording = false }) { Icon(PhR.X, t(T.cancel)) }
                        Button(onClick = {
                            val bytes = recorder.stop()
                            recording = false
                            if (bytes != null) attachment = Attachment(bytes, "recording.m4a", "audio/mp4", "AUDIO", "$recordedLabel · ${mmss(seconds)}")
                        }) { Icon(PhF.Stop, null, Modifier.size(18.dp)); Spacer(Modifier.size(6.dp)); Text(t(T.stop)) }
                    }
                }
                att != null && att.kind == "IMAGE" -> PhotoStrip(
                    listOf(att) + morePhotos,
                    onRemove = { i ->
                        if (i == 0) { attachment = morePhotos.firstOrNull(); morePhotos = morePhotos.drop(1) }
                        else morePhotos = morePhotos.filterIndexed { k, _ -> k != i - 1 }
                    },
                    onAdd = if (1 + morePhotos.size < 10) ({ pickImage.launch() }) else null,
                )
                att != null -> Box(Modifier.fillMaxWidth()) {
                    val preview = att.preview
                    if (preview != null) {
                        Image(preview, null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxWidth().heightIn(max = 320.dp).clip(RoundedCornerShape(16.dp)))
                    } else {
                        val previewUrl = remember(att) {
                            val name = "compose_preview.${att.fileName.substringAfterLast('.', "m4a")}"
                            LocalFiles.write(name, att.bytes)
                            LocalFiles.url(name)
                        }
                        Surface(shape = RoundedCornerShape(16.dp), color = Tilawa.colors.brandSoft, modifier = Modifier.fillMaxWidth()) {
                            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                val isPlaying = previewPlaying == previewUrl
                                IconButton(onClick = { if (isPlaying) previewPlayer.pause() else previewPlayer.play(previewUrl) }, modifier = Modifier.size(32.dp)) {
                                    Icon(if (isPlaying) PhF.Pause else PhF.Play, null, tint = Tilawa.colors.brand)
                                }
                                Text(att.label, color = Tilawa.colors.brand, maxLines = 1, modifier = Modifier.weight(1f).padding(end = 36.dp))
                            }
                        }
                    }
                    Surface(shape = CircleShape, color = Tilawa.colors.surface, modifier = Modifier.align(Alignment.TopEnd).padding(6.dp)) {
                        IconButton(onClick = { previewPlayer.pause(); attachment = null; LocalFiles.delete("compose_preview") }, modifier = Modifier.size(36.dp)) { Icon(PhR.X, t(T.remove)) }
                    }
                }
                else -> Surface(
                    shape = RoundedCornerShape(14.dp), color = Tilawa.colors.surface2,
                    modifier = Modifier.fillMaxWidth().border(1.dp, Tilawa.colors.border, RoundedCornerShape(14.dp)),
                ) {
                    Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp, vertical = 2.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
                        if (!isRecitation) {
                            IconButton(onClick = { pickImage.launch() }) { Icon(PhR.ImageSquare, t(T.attachPhoto), tint = Tilawa.colors.brand, modifier = Modifier.size(22.dp)) }
                            IconButton(onClick = { takePhoto() }) { Icon(PhR.Camera, if (ar) "كاميرا" else "Camera", tint = Tilawa.colors.brand, modifier = Modifier.size(22.dp)) }
                        }
                        IconButton(onClick = { pickVideo.launch() }) { Icon(PhR.VideoCamera, if (ar) "فيديو" else "Video", tint = Tilawa.colors.brand, modifier = Modifier.size(22.dp)) }
                        IconButton(onClick = { askMic() }) { Icon(PhR.Microphone, t(T.record), tint = Tilawa.colors.danger, modifier = Modifier.size(22.dp)) }
                        IconButton(onClick = { pickAudio.launch() }) { Icon(PhR.FileAudio, t(T.attachAudio), tint = Tilawa.colors.brand, modifier = Modifier.size(22.dp)) }
                    }
                }
            }

            // Surah recited (required for a recitation, optional otherwise when audio is attached).
            if (isRecitation || attachment?.kind == "AUDIO" || attachment?.kind == "VIDEO") {
                Box {
                    OutlinedButton(onClick = { surahMenu = true }, modifier = Modifier.fillMaxWidth()) {
                        Text(surah?.let { n -> SURAHS[n - 1].let { if (ar) "${t(T.surah)} ${it.nameAr}" else it.nameTranslit } } ?: t(T.selectSurah))
                    }
                    DropdownMenu(expanded = surahMenu, onDismissRequest = { surahMenu = false }, modifier = Modifier.heightIn(max = 420.dp)) {
                        SURAHS.forEach { s ->
                            DropdownMenuItem(text = { Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}") }, onClick = { surah = s.number; surahMenu = false; fromAyah = ""; toAyah = "" })
                        }
                    }
                }
                surah?.let { n ->
                    val max = SURAHS[n - 1].ayahs
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box(Modifier.weight(1f)) {
                            OutlinedButton(onClick = { fromAyahMenu = true }, modifier = Modifier.fillMaxWidth()) {
                                Text(fromAyah.ifEmpty { t(T.fromAyah) })
                            }
                            DropdownMenu(expanded = fromAyahMenu, onDismissRequest = { fromAyahMenu = false }, modifier = Modifier.heightIn(max = 300.dp)) {
                                (1..max).forEach { a ->
                                    DropdownMenuItem(text = { Text("$a") }, onClick = { fromAyah = "$a"; fromAyahMenu = false })
                                }
                            }
                        }
                        Box(Modifier.weight(1f)) {
                            OutlinedButton(onClick = { toAyahMenu = true }, modifier = Modifier.fillMaxWidth()) {
                                Text(toAyah.ifEmpty { t(T.toAyah) })
                            }
                            DropdownMenu(expanded = toAyahMenu, onDismissRequest = { toAyahMenu = false }, modifier = Modifier.heightIn(max = 300.dp)) {
                                (1..max).forEach { a ->
                                    DropdownMenuItem(text = { Text("$a") }, onClick = { toAyah = "$a"; toAyahMenu = false })
                                }
                            }
                        }
                    }
                }
            }
            if (isRecitation) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(t(T.enableEvaluation), Modifier.weight(1f))
                    AppSwitch(evaluation, { evaluation = it })
                }
                if ((attachment?.kind != "AUDIO" && attachment?.kind != "VIDEO") || surah == null) Text(needsAudio, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            }

            Text(t(T.visibility), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("PUBLIC" to T.visPublic, "FOLLOWERS" to T.visFollowers, "PRIVATE" to T.visPrivate).forEach { (v, label) ->
                    FilterChip(selected = visibility == v, onClick = { visibility = v }, label = { Text(t(label)) })
                }
            }
            error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            Button(
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        runCatching {
                            if (useCard) {
                                val jpg = encodeJpeg(renderTextCard(measurer, text, cardTheme, brand, cardFont))
                                val up = AppState.api.upload(jpg, "text-card.jpg", "image/jpeg")
                                return@runCatching AppState.api.createPost(type = "IMAGE", content = "", visibility = visibility, media = up)
                            }
                            val media = attachment?.let { AppState.api.upload(it.bytes, it.fileName, it.mime) }
                            // The other photos of a multi-photo post (in order, after the cover).
                            val extra = if (attachment?.kind == "IMAGE") morePhotos.map { AppState.api.upload(it.bytes, it.fileName, it.mime).url } else emptyList()
                            val ref = surah?.takeIf { isRecitation || media?.kind == "AUDIO" || media?.kind == "VIDEO" }
                            val from = fromAyah.toIntOrNull()?.takeIf { ref != null }
                            val to = toAyah.toIntOrNull()?.takeIf { from != null && it >= from }
                            AppState.api.createPost(
                                type = type, content = text.trim(), visibility = visibility, media = media,
                                surah = ref,
                                ayahFrom = from, ayahTo = to,
                                evaluation = if (isRecitation) evaluation else null,
                                images = media?.takeIf { extra.isNotEmpty() }?.let { listOf(it.url) + extra },
                            )
                        }.onSuccess { onPublished() }.onFailure { error = it.userMessage() }
                        busy = false
                    }
                },
                enabled = canPublish,
                modifier = Modifier.fillMaxWidth(),
            ) { Text(if (busy) t(T.uploading) else t(T.publish)) }
        }
    }
}


/** The photos of a new post: cover first, each removable, and a tile to add more (up to 10). */
@Composable
private fun PhotoStrip(photos: List<Attachment>, onRemove: (Int) -> Unit, onAdd: (() -> Unit)?) {
    val ar = isAr()
    val c = Tilawa.colors
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(photos.size) { i ->
                Box(Modifier.size(104.dp).clip(RoundedCornerShape(14.dp)).background(c.surface2)) {
                    photos[i].preview?.let { Image(it, null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize()) }
                    if (i == 0 && photos.size > 1) Text(
                        if (ar) "الغلاف" else "Cover", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold,
                        modifier = Modifier.align(Alignment.BottomStart).padding(5.dp).clip(RoundedCornerShape(6.dp)).background(c.brand).padding(horizontal = 6.dp, vertical = 1.dp),
                    )
                    Surface(shape = CircleShape, color = Color.Black.copy(alpha = 0.6f), modifier = Modifier.align(Alignment.TopEnd).padding(4.dp).size(26.dp).clickable { onRemove(i) }) {
                        Box(contentAlignment = Alignment.Center) { Icon(PhR.X, if (ar) "إزالة" else "Remove", tint = Color.White, modifier = Modifier.size(14.dp)) }
                    }
                }
            }
            if (onAdd != null) item {
                Column(
                    Modifier.size(104.dp).clip(RoundedCornerShape(14.dp)).border(2.dp, c.brand.copy(alpha = 0.4f), RoundedCornerShape(14.dp)).clickable(onClick = onAdd),
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    Icon(PhR.Plus, null, tint = c.brand)
                    Text(if (ar) "أضف صورًا" else "Add photos", color = c.brand, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
        Text("${photos.size} / 10", color = c.muted, fontSize = 12.sp)
    }
}
