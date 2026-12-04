package com.tilawaspace.app.ui

import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.ui.focus.focusRequester
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.foundation.clickable
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.foundation.background
import androidx.compose.animation.core.animateFloat
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import com.tilawaspace.app.data.mediaUrl

/** Profile picture, or the first letter on the brand's soft green (like the website). */
@Composable
fun Avatar(name: String, url: String?, size: Dp = 44.dp, modifier: Modifier = Modifier) {
    val c = Tilawa.colors
    val src = mediaUrl(url)
    Box(
        modifier.size(size).clip(CircleShape).background(c.brandSoft).border(1.dp, c.border, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        if (src != null) {
            AsyncImage(model = src, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
        } else {
            Text(name.trim().take(1).uppercase(), color = c.brand, fontWeight = FontWeight.Bold, fontSize = (size.value * 0.42f).sp)
        }
    }
}

@Composable
fun VerifiedBadge(size: Dp = 16.dp) {
    Icon(PhF.SealCheck, contentDescription = null, tint = Tilawa.colors.brand, modifier = Modifier.size(size))
}

@Composable
fun Chip(text: String, gold: Boolean = false, modifier: Modifier = Modifier) {
    val c = Tilawa.colors
    Box(
        modifier.clip(RoundedCornerShape(50)).background(if (gold) c.goldSoft else c.surface2)
            .border(1.dp, if (gold) c.gold.copy(alpha = 0.6f) else c.border, RoundedCornerShape(50))
            .padding(horizontal = 10.dp, vertical = 2.dp),
    ) {
        Text(text, style = MaterialTheme.typography.labelSmall, color = if (gold) Color6B4E10 else c.muted)
    }
}

private val Color6B4E10 = androidx.compose.ui.graphics.Color(0xFF7A5A14)

/** Shapes of the loading placeholders. */
enum class SkeletonKind { Posts, Rows, Text, Block }

/** Shimmering brush shared by all skeleton shapes. */
@Composable
fun shimmerBrush(): androidx.compose.ui.graphics.Brush {
    val base = Tilawa.colors.border.copy(alpha = 0.55f)
    val light = Tilawa.colors.surface2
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

@Composable
fun SkeletonBox(modifier: Modifier, shape: androidx.compose.ui.graphics.Shape = RoundedCornerShape(8.dp), brush: androidx.compose.ui.graphics.Brush = shimmerBrush()) {
    Box(modifier.clip(shape).background(brush))
}

/**
 * Loading placeholder in the shape of the content (skeleton with shimmer) — used everywhere
 * instead of a spinner. [count] = how many items to sketch.
 */
@Composable
fun Loading(modifier: Modifier = Modifier, kind: SkeletonKind = SkeletonKind.Posts, count: Int = 2) {
    val brush = shimmerBrush()
    Column(modifier.fillMaxWidth().padding(vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        repeat(count) { i ->
            when (kind) {
                SkeletonKind.Posts -> Card {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            SkeletonBox(Modifier.size(44.dp), CircleShape, brush)
                            Column(Modifier.padding(horizontal = 10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                SkeletonBox(Modifier.fillMaxWidth(0.45f).height(12.dp), brush = brush)
                                SkeletonBox(Modifier.fillMaxWidth(0.3f).height(10.dp), brush = brush)
                            }
                        }
                        SkeletonBox(Modifier.fillMaxWidth().height(12.dp), brush = brush)
                        SkeletonBox(Modifier.fillMaxWidth(0.8f).height(12.dp), brush = brush)
                        if (i % 2 == 0) SkeletonBox(Modifier.fillMaxWidth().height(44.dp), RoundedCornerShape(50), brush)
                    }
                }
                SkeletonKind.Rows -> Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                    SkeletonBox(Modifier.size(42.dp), CircleShape, brush)
                    Column(Modifier.padding(horizontal = 12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SkeletonBox(Modifier.fillMaxWidth(if (i % 2 == 0) 0.6f else 0.45f).height(12.dp), brush = brush)
                        SkeletonBox(Modifier.fillMaxWidth(0.35f).height(10.dp), brush = brush)
                    }
                }
                SkeletonKind.Text -> Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SkeletonBox(Modifier.fillMaxWidth().height(18.dp), brush = brush)
                    SkeletonBox(Modifier.fillMaxWidth(0.9f).height(18.dp), brush = brush)
                    SkeletonBox(Modifier.fillMaxWidth(0.7f).height(18.dp), brush = brush)
                }
                SkeletonKind.Block -> SkeletonBox(Modifier.fillMaxWidth().height(if (i == 0) 150.dp else 90.dp), RoundedCornerShape(18.dp), brush)
            }
        }
    }
}

@Composable
fun EmptyState(text: String, action: (@Composable () -> Unit)? = null) {
    Column(
        Modifier.fillMaxWidth().padding(40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(text, color = Tilawa.colors.muted, textAlign = TextAlign.Center)
        action?.invoke()
    }
}

@Composable
fun ErrorState(message: String, detail: String? = null, onRetry: () -> Unit) {
    EmptyState(message) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            // The server's own message (e.g. "Session expired") helps the member and support.
            detail?.takeIf { it.isNotBlank() && !it.startsWith("HTTP") }?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center) }
            TextButton(onClick = onRetry) { Text(t(T.retry)) }
        }
    }
}

@Composable
fun Card(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val c = Tilawa.colors
    Box(
        modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(c.surface).border(1.dp, c.border, RoundedCornerShape(16.dp)),
    ) { content() }
}

@Composable
fun SectionRow(content: @Composable () -> Unit) = Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) { content() }


/** Flips a directional icon in right-to-left layouts (for icons without an AutoMirrored version). */
@Composable
fun Modifier.mirrorInRtl(): Modifier {
    val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
    return if (rtl) this.then(Modifier.graphicsLayer(scaleX = -1f)) else this
}

/** Compact one-line search field (46 dp) used on every search screen; the hint never wraps. */
@Composable
fun SearchField(value: String, onValueChange: (String) -> Unit, placeholder: String, modifier: Modifier = Modifier, autoFocus: Boolean = false) {
    val c = Tilawa.colors
    var focused by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(false) }
    // autoFocus: put the cursor in the field and open the keyboard as soon as the screen appears.
    val focus = androidx.compose.runtime.remember { androidx.compose.ui.focus.FocusRequester() }
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    if (autoFocus) androidx.compose.runtime.LaunchedEffect(Unit) {
        kotlinx.coroutines.delay(150)
        runCatching { focus.requestFocus(); keyboard?.show() }
    }
    androidx.compose.foundation.text.BasicTextField(
        value = value, onValueChange = onValueChange, singleLine = true,
        textStyle = MaterialTheme.typography.bodyMedium.copy(color = c.text),
        cursorBrush = androidx.compose.ui.graphics.SolidColor(c.brand),
        keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Search),
        modifier = modifier.fillMaxWidth().height(46.dp).focusRequester(focus).onFocusChanged { focused = it.isFocused },
        decorationBox = { inner ->
            Row(
                Modifier.fillMaxSize().clip(RoundedCornerShape(50)).background(c.surface)
                    .border(if (focused) 1.5.dp else 1.dp, if (focused) c.brand else c.border, RoundedCornerShape(50))
                    .padding(horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(PhR.MagnifyingGlass, null, tint = c.muted, modifier = Modifier.size(20.dp))
                Box(Modifier.weight(1f).padding(horizontal = 10.dp), contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) Text(placeholder, color = c.muted, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    inner()
                }
                if (value.isNotEmpty()) Icon(
                    PhR.X, t(T.cancel), tint = c.muted,
                    modifier = Modifier.size(20.dp).clip(CircleShape).clickable { onValueChange("") },
                )
            }
        },
    )
}

/** Show / hide toggle for a password field: `visualTransformation = pw.transformation, trailingIcon = pw.trailing`. */
class PasswordVisibility(private val shown: androidx.compose.runtime.MutableState<Boolean>) {
    val transformation: androidx.compose.ui.text.input.VisualTransformation
        get() = if (shown.value) androidx.compose.ui.text.input.VisualTransformation.None else androidx.compose.ui.text.input.PasswordVisualTransformation()
    val trailing: @Composable () -> Unit = {
        androidx.compose.material3.IconButton(onClick = { shown.value = !shown.value }) {
            Icon(
                if (shown.value) PhR.EyeSlash else PhR.Eye,
                if (shown.value) t(Str("إخفاء كلمة المرور", "Hide password")) else t(Str("إظهار كلمة المرور", "Show password")),
                tint = Tilawa.colors.muted,
            )
        }
    }
}

@Composable
fun rememberPasswordVisibility() = PasswordVisibility(androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(false) })


/** Unread counter: strong red with white bold digits, readable in light and dark mode. */
@Composable
fun CountBadge(n: Int) {
    androidx.compose.material3.Badge(containerColor = androidx.compose.ui.graphics.Color(0xFFE5484D), contentColor = androidx.compose.ui.graphics.Color.White) {
        Text(if (n > 99) "99+" else "$n", fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
    }
}


/** "Go to" chevron at the end of a row: points right in English and left in Arabic (auto-mirrored). */
@androidx.compose.runtime.Composable
fun RowChevron(tint: androidx.compose.ui.graphics.Color = Tilawa.colors.muted, size: androidx.compose.ui.unit.Dp = 22.dp) =
    androidx.compose.material3.Icon(
        androidx.compose.material.icons.Icons.AutoMirrored.Filled.KeyboardArrowRight, null,
        tint = tint, modifier = androidx.compose.ui.Modifier.size(size),
    )
