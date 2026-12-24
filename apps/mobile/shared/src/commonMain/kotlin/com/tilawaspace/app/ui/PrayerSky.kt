package com.tilawaspace.app.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp

/**
 * The sky of a prayer's time, behind the "next prayer" card: dawn for Fajr, a high sun for Dhuhr, a golden
 * afternoon for Asr, sunset for Maghrib, a night with a crescent for Isha, over a skyline of mosques.
 */
private class Sky(val top: Color, val bottom: Color, val body: Color, val glow: Color, val x: Float, val y: Float, val moon: Boolean = false)

// The sun / moon sits on the side the text ends, below the date chip and above the skyline (never under words):
// low at dawn and sunset, higher at midday, the crescent in the middle of the night sky.
private fun skyOf(prayer: String): Sky = when (prayer) {
    "fajr" -> Sky(Color(0xFF2B2D6B), Color(0xFFB46A8F), Color(0xFFFFD2A8), Color(0xFFFFB98A), 0.17f, 0.6f)
    "sunrise" -> Sky(Color(0xFF3D5A98), Color(0xFFF2B58A), Color(0xFFFFE3B0), Color(0xFFFFC48A), 0.17f, 0.56f)
    "asr" -> Sky(Color(0xFFB0711E), Color(0xFFE6BC6E), Color(0xFFFFF1C4), Color(0xFFFFD27A), 0.17f, 0.46f)
    "maghrib" -> Sky(Color(0xFF6E3463), Color(0xFFEE8445), Color(0xFFFFCF7A), Color(0xFFFF9A4A), 0.17f, 0.6f)
    "isha" -> Sky(Color(0xFF0B1838), Color(0xFF263A72), Color(0xFFF5F0D8), Color(0x66F5F0D8), 0.17f, 0.47f, moon = true)
    else -> Sky(Color(0xFF1F8DB5), Color(0xFF8FD0D2), Color(0xFFFFF7D6), Color(0xFFFFE08A), 0.17f, 0.42f) // dhuhr
}

// Two rows of domes and minarets (drawn in a 390 × 120 box, stretched to the card's width).
private const val FAR = "M0 120V86h18v-8h10v8h20V70h6v-6h4v6h6v16h26V58c0-10 12-18 22-22 10 4 22 12 22 22v28h22V74h8v-8h4v8h8v12h30V40l3-8 3 8v46h20V64c0-14 16-24 30-30 14 6 30 16 30 30v22h18V78h10v8h28v34z"
private const val NEAR = "M0 120v-18h30v-6h12v6h40V88c0-8 10-14 18-17 8 3 18 9 18 17v14h34V60l4-10 4 10v42h40V82c0-12 14-21 26-26 12 5 26 14 26 26v20h28V92h10v10h32V76l3-7 3 7v26h62v18z"
private val STARS = listOf(0.06f to 0.3f, 0.32f to 0.34f, 0.44f to 0.52f, 0.36f to 0.62f, 0.5f to 0.28f, 0.08f to 0.62f, 0.28f to 0.48f, 0.52f to 0.44f)

@Composable
fun PrayerSkyCard(prayer: String, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    val sky = remember(prayer) { skyOf(prayer) }
    val far = remember { PathParser().parsePathString(FAR).toPath() }
    val near = remember { PathParser().parsePathString(NEAR).toPath() }
    // The sun / moon sits on the side the text ends (left in Arabic, right in English), never under the words.
    val ltr = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Ltr
    Box(modifier.clip(RoundedCornerShape(24.dp)).heightIn(min = 196.dp)) {
        Canvas(Modifier.matchParentSize()) {
            drawRect(Brush.verticalGradient(listOf(sky.top, sky.bottom)))
            if (sky.moon) STARS.forEach { (x, y) -> drawCircle(Color.White.copy(alpha = 0.75f), radius = 1.6.dp.toPx(), center = Offset(size.width * (if (ltr) 1f - x else x), size.height * y)) }
            val c = Offset(size.width * (if (ltr) 1f - sky.x else sky.x), size.height * sky.y)
            val r = 26.dp.toPx()
            drawCircle(Brush.radialGradient(listOf(sky.glow.copy(alpha = 0.55f), Color.Transparent), center = c, radius = r * 3.2f), radius = r * 3.2f, center = c)
            if (sky.moon) {
                drawCircle(Brush.radialGradient(listOf(Color(0x33F5F0D8), Color.Transparent), center = c, radius = r * 4.5f), radius = r * 4.5f, center = c)
            }
            drawCircle(sky.body, radius = r, center = c)
            if (sky.moon) {
                drawCircle(
                    Brush.verticalGradient(listOf(sky.top, sky.bottom), startY = 0f, endY = size.height),
                    radius = r * 0.85f,
                    center = c + Offset(r * (if (ltr) -0.45f else 0.45f), -r * 0.2f),
                )
            }
            skyline(far, Color(0xFF0A463C).copy(alpha = 0.5f), ltr)
            skyline(near, Color(0xFF0F5F4A), ltr)
        }
        content()
    }
}

private fun DrawScope.skyline(path: androidx.compose.ui.graphics.Path, color: Color, mirror: Boolean = false) {
    val h = size.height * 0.36f
    withTransform({
        translate(if (mirror) size.width else 0f, size.height - h)
        scale((if (mirror) -1f else 1f) * size.width / 390f, h / 120f, pivot = Offset.Zero)
    }) { drawPath(path, color) }
}

/** White text that stays readable on the brightest skies. */
val SkyShadow = Shadow(Color(0x55002A2A), Offset(0f, 2f), 10f)
fun TextStyle.onSky() = copy(shadow = SkyShadow)

/** A small glassy label on the sky (the Hijri date, the countdown). */
@Composable
fun SkyChip(modifier: Modifier = Modifier, dark: Boolean = false, content: @Composable () -> Unit) {
    Box(
        modifier
            .clip(RoundedCornerShape(if (dark) 16.dp else 50.dp))
            .background(if (dark) Color(0x8C063228) else Color.White.copy(alpha = 0.2f))
            .border(1.dp, Color.White.copy(alpha = if (dark) 0.12f else 0.3f), RoundedCornerShape(if (dark) 16.dp else 50.dp))
            .padding(horizontal = if (dark) 14.dp else 12.dp, vertical = if (dark) 7.dp else 4.dp),
    ) { content() }
}
