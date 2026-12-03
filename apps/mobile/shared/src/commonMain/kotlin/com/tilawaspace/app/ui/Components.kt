package com.tilawaspace.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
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
    Icon(Icons.Filled.Verified, contentDescription = null, tint = Tilawa.colors.brand, modifier = Modifier.size(size))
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

@Composable
fun Loading(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(color = Tilawa.colors.brand, strokeWidth = 3.dp, modifier = Modifier.size(32.dp))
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
fun ErrorState(message: String, onRetry: () -> Unit) {
    EmptyState(message) { TextButton(onClick = onRetry) { Text(t(T.retry)) } }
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
