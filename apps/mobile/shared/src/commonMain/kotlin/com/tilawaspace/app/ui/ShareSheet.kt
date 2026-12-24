package com.tilawaspace.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.SITE
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.mediaUrl
import com.tilawaspace.app.openUrl
import com.tilawaspace.app.shareText
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Brand marks (Simple Icons, CC0) for the share targets. */
private object Brands {
    private fun brand(name: String, d: String) = ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f)
        .apply { addPath(addPathNodes(d), fill = SolidColor(Color.White)) }.build()
    val Whatsapp = brand("Whatsapp", "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z")
    val Telegram = brand("Telegram", "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z")
    val Facebook = brand("Facebook", "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z")
    val X = brand("X", "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z")
}

private fun enc(s: String): String = buildString {
    s.encodeToByteArray().forEach { b ->
        val c = b.toInt().toChar()
        if (c.isLetterOrDigit() && b >= 0 || c in "-_.~") append(c) else append("%" + (b.toInt() and 0xFF).toString(16).uppercase().padStart(2, '0'))
    }
}

/**
 * Share a post: a preview of what people will see (the post's image or its generated card), one-tap targets
 * (WhatsApp, Telegram, Facebook, X), copy link and the system share menu.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PostShareSheet(post: Post, onDismiss: () -> Unit) {
    val c = Tilawa.colors
    val ar = isAr()
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    var copied by remember { mutableStateOf(false) }
    val url = "$SITE/p/${post.id}"
    val preview = if (post.mediaKind == "IMAGE" && post.mediaUrl != null) mediaUrl(post.mediaUrl) else "$SITE/api/v1/og/post/${post.id}.png"
    val surah = post.surahNumber?.let { n -> SURAHS.getOrNull(n - 1)?.let { if (ar) "سورة ${it.nameAr}" else it.nameTranslit } }
    val headline = listOfNotNull(post.author.displayName, surah).joinToString(" · ")
    val excerpt = post.content.replace(Regex("\\s+"), " ").take(140)
    val text = listOf(headline, excerpt).filter { it.isNotBlank() }.joinToString("\n")

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = c.surface) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp).navigationBarsPadding().padding(bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text(if (ar) "مشاركة المنشور" else "Share post", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            // Link preview
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).border(1.dp, c.border, RoundedCornerShape(14.dp)).background(c.surface2)) {
                AsyncImage(preview, null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxWidth().aspectRatio(1200f / 630f).background(Color(0xFF0F5F4A)))
                Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text("tilawaspace.com", color = c.muted, style = MaterialTheme.typography.labelSmall)
                    Text(headline, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    if (excerpt.isNotBlank()) Text(excerpt, color = c.muted, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
            // Targets
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                ShareTarget(Brands.Whatsapp, Color(0xFF25D366), "WhatsApp") { openUrl("https://api.whatsapp.com/send?text=" + enc("$text\n$url")) }
                ShareTarget(Brands.Telegram, Color(0xFF26A5E4), "Telegram") { openUrl("https://t.me/share/url?url=" + enc(url) + "&text=" + enc(text)) }
                ShareTarget(Brands.Facebook, Color(0xFF0866FF), "Facebook") { openUrl("https://www.facebook.com/sharer/sharer.php?u=" + enc(url)) }
                ShareTarget(Brands.X, Color(0xFF000000), "X") { openUrl("https://twitter.com/intent/tweet?url=" + enc(url) + "&text=" + enc(text.take(200))) }
                ShareTarget(PhR.DotsThreeVertical, Color(0xFF6B7280), if (ar) "المزيد" else "More") { shareText("$text\n$url") }
            }
            // Copy link
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(50)).background(c.surface2).border(1.dp, c.border, RoundedCornerShape(50)).padding(start = 14.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("⁦$url⁩", Modifier.weight(1f), color = c.muted, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Button(onClick = {
                    clipboard.setText(AnnotatedString(url)); copied = true
                    scope.launch { delay(1800); copied = false }
                }, shape = RoundedCornerShape(50)) { Text(if (copied) (if (ar) "تم النسخ ✓" else "Copied ✓") else (if (ar) "نسخ الرابط" else "Copy link")) }
            }
        }
    }
}

@Composable
private fun ShareTarget(icon: ImageVector, color: Color, label: String, onClick: () -> Unit) {
    Column(Modifier.clip(RoundedCornerShape(12.dp)).clickable(onClick = onClick).padding(4.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(52.dp).background(color, CircleShape), contentAlignment = Alignment.Center) { Icon(icon, label, tint = Color.White, modifier = Modifier.size(26.dp)) }
        Text(label, style = MaterialTheme.typography.labelSmall)
    }
}
