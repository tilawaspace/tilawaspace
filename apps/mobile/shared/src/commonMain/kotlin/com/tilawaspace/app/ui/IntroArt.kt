package com.tilawaspace.app.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.jetbrains.compose.resources.painterResource
import com.tilawaspace.shared.res.Res
import com.tilawaspace.shared.res.logo
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

private val Gold = Color(0xFFE9C46A)
private val GoldSoft = Color(0xFFF3DCA0)
private val Ink = Color(0xFF0B3F31)
private val Green = Color(0xFF0F5F4A)

/**
 * The intro illustrations, drawn in code (sharp at any size, nothing to download): a slowly turning
 * eight-point star pattern, a golden mihrab arch and twinkling stars behind each page's own scene.
 */
@Composable
fun IntroArt(page: Int, ar: Boolean) {
    val inf = rememberInfiniteTransition()
    val spin by inf.animateFloat(0f, 360f, infiniteRepeatable(tween(90_000, easing = LinearEasing)))
    val twinkle by inf.animateFloat(0f, 1f, infiniteRepeatable(tween(2600, easing = LinearEasing)))
    val float by inf.animateFloat(-1f, 1f, infiniteRepeatable(tween(3200, easing = FastOutSlowInEasing), RepeatMode.Reverse))

    Box(Modifier.size(300.dp), contentAlignment = Alignment.Center) {
        // Geometric star pattern + arch frame + stars
        Canvas(Modifier.fillMaxSize()) {
            rotate(spin, center) { starPattern(Color.White.copy(alpha = 0.07f)) }
            arch(Gold.copy(alpha = 0.85f))
            sparkles(twinkle)
        }
        when (page) {
            0 -> WelcomeScene(float)
            1 -> RecitationScene(inf.animateFloat(0f, 1f, infiniteRepeatable(tween(1400, easing = LinearEasing))).value, float, ar)
            2 -> QuranScene(float, ar)
            else -> LearnScene(float, ar)
        }
    }
}

// ───────────────────────────── Shared drawing ─────────────────────────────

/** Eight-point star (two squares) rings — the classic Islamic geometric motif. */
private fun DrawScope.starPattern(color: Color) {
    val c = center
    listOf(size.minDimension * 0.47f, size.minDimension * 0.33f).forEach { r ->
        repeat(2) { k ->
            val path = Path()
            for (i in 0 until 4) {
                val a = (PI / 2 * i + PI / 4 * k).toFloat()
                val p = Offset(c.x + r * cos(a), c.y + r * sin(a))
                if (i == 0) path.moveTo(p.x, p.y) else path.lineTo(p.x, p.y)
            }
            path.close()
            drawPath(path, color, style = Stroke(1.4.dp.toPx()))
        }
    }
    drawCircle(color, size.minDimension * 0.47f * 0.70f, c, style = Stroke(1.dp.toPx()))
}

/** A pointed mihrab arch framing the scene. */
private fun DrawScope.arch(color: Color) {
    val w = size.width * 0.62f
    val h = size.height * 0.80f
    val left = (size.width - w) / 2
    val top = (size.height - h) / 2
    val path = Path().apply {
        moveTo(left, top + h)
        lineTo(left, top + h * 0.42f)
        cubicTo(left, top + h * 0.16f, left + w * 0.32f, top + h * 0.05f, left + w / 2, top)
        cubicTo(left + w * 0.68f, top + h * 0.05f, left + w, top + h * 0.16f, left + w, top + h * 0.42f)
        lineTo(left + w, top + h)
    }
    drawPath(path, Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.10f), Color.White.copy(alpha = 0.02f))))
    drawPath(path, color, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round))
    // Inner line
    val inset = 7.dp.toPx()
    val inner = Path().apply {
        moveTo(left + inset, top + h)
        lineTo(left + inset, top + h * 0.43f)
        cubicTo(left + inset, top + h * 0.19f, left + w * 0.34f, top + h * 0.09f, left + w / 2, top + inset * 1.6f)
        cubicTo(left + w * 0.66f, top + h * 0.09f, left + w - inset, top + h * 0.19f, left + w - inset, top + h * 0.43f)
        lineTo(left + w - inset, top + h)
    }
    drawPath(inner, color.copy(alpha = 0.35f), style = Stroke(1.dp.toPx()))
}

/** Small four-point stars that fade in and out one after another. */
private fun DrawScope.sparkles(t: Float) {
    val spots = listOf(0.12f to 0.20f, 0.88f to 0.16f, 0.06f to 0.62f, 0.93f to 0.58f, 0.22f to 0.90f, 0.80f to 0.88f, 0.50f to 0.04f)
    spots.forEachIndexed { i, (x, y) ->
        val phase = ((t + i / spots.size.toFloat()) % 1f)
        val a = (sin(phase * PI * 2).toFloat() * 0.5f + 0.5f)
        val r = (3 + (i % 3) * 1.5f).dp.toPx() * (0.6f + a * 0.6f)
        val p = Offset(size.width * x, size.height * y)
        val path = Path().apply {
            moveTo(p.x, p.y - r); quadraticBezierTo(p.x, p.y, p.x + r, p.y); quadraticBezierTo(p.x, p.y, p.x, p.y + r)
            quadraticBezierTo(p.x, p.y, p.x - r, p.y); quadraticBezierTo(p.x, p.y, p.x, p.y - r); close()
        }
        drawPath(path, GoldSoft.copy(alpha = 0.25f + a * 0.75f))
    }
}

@Composable
private fun BoxScope.FloatingCard(x: Dp, y: Dp, lift: Float, content: @Composable () -> Unit) {
    Surface(
        Modifier.align(Alignment.Center).offset(x = x, y = y + (lift * 5).dp),
        shape = RoundedCornerShape(14.dp), color = Color.White, shadowElevation = 6.dp,
    ) { Box(Modifier.padding(horizontal = 10.dp, vertical = 7.dp)) { content() } }
}

@Composable
private fun CardRow(icon: ImageVector, tint: Color, title: String, sub: String? = null) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
        Box(Modifier.size(26.dp).clip(CircleShape).background(tint.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
            Icon(icon, null, Modifier.size(15.dp), tint = tint)
        }
        Column {
            Text(title, color = Ink, fontWeight = FontWeight.Bold, fontSize = 12.sp, lineHeight = 14.sp)
            if (sub != null) Text(sub, color = Color(0xFF6B7C75), fontSize = 10.sp, lineHeight = 12.sp)
        }
    }
}

// ───────────────────────────── Scenes ─────────────────────────────

/** Welcome: the logo in the arch, a crescent and a gently swinging lantern. */
@Composable
private fun BoxScope.WelcomeScene(float: Float) {
    // Glow behind the logo
    Box(Modifier.align(Alignment.Center).offset(y = 18.dp).size(150.dp).clip(CircleShape)
        .background(Brush.radialGradient(listOf(Gold.copy(alpha = 0.45f), Color.Transparent))))
    Box(Modifier.align(Alignment.Center).offset(y = 18.dp).size(108.dp).clip(CircleShape).background(Color.White), contentAlignment = Alignment.Center) {
        Image(painterResource(Res.drawable.logo), null, Modifier.size(84.dp).clip(CircleShape))
    }
    // Crescent
    Canvas(Modifier.align(Alignment.Center).offset(x = 70.dp, y = (-88).dp).size(34.dp)) {
        drawCircle(Gold, size.minDimension / 2)
        drawCircle(Green, size.minDimension / 2.3f, Offset(size.width * 0.66f, size.height * 0.40f))
    }
    // Lantern on a chain, swinging
    Box(
        Modifier.align(Alignment.Center).offset(x = (-58).dp, y = (-70).dp).width(30.dp).height(78.dp)
            .graphicsLayer { rotationZ = float * 6f; transformOrigin = TransformOrigin(0.5f, 0f) },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val cx = size.width / 2
            drawLine(GoldSoft, Offset(cx, 0f), Offset(cx, size.height * 0.30f), 1.5.dp.toPx())
            val top = size.height * 0.30f
            val body = Path().apply {
                moveTo(cx - size.width * 0.18f, top)
                lineTo(cx + size.width * 0.18f, top)
                lineTo(cx + size.width * 0.48f, top + size.height * 0.22f)
                lineTo(cx + size.width * 0.34f, size.height * 0.92f)
                lineTo(cx - size.width * 0.34f, size.height * 0.92f)
                lineTo(cx - size.width * 0.48f, top + size.height * 0.22f)
                close()
            }
            drawPath(body, Brush.verticalGradient(listOf(GoldSoft, Gold)))
            drawCircle(Color.White.copy(alpha = 0.85f), size.width * 0.16f, Offset(cx, top + size.height * 0.33f))
            drawLine(Ink.copy(alpha = 0.35f), Offset(cx, top + 2), Offset(cx, size.height * 0.92f), 1.dp.toPx())
        }
    }
}

/** Share your recitation: a microphone with a live sound wave and the feedback it gets. */
@Composable
private fun BoxScope.RecitationScene(t: Float, float: Float, ar: Boolean) {
    // Sound wave
    Canvas(Modifier.align(Alignment.Center).offset(y = 64.dp).width(150.dp).height(44.dp)) {
        val n = 15
        val gap = size.width / n
        for (i in 0 until n) {
            val env = sin(PI * (i + 0.5) / n).toFloat()
            val h = size.height * (0.18f + 0.82f * env * (0.55f + 0.45f * sin((t * 2 * PI + i * 0.7)).toFloat().let { it * it }))
            val x = gap * i + gap / 2
            drawLine(if (i % 2 == 0) Gold else Color.White.copy(alpha = 0.85f), Offset(x, (size.height - h) / 2), Offset(x, (size.height + h) / 2), gap * 0.42f, cap = StrokeCap.Round)
        }
    }
    // Microphone
    Box(Modifier.align(Alignment.Center).offset(y = (-6).dp).size(96.dp).clip(CircleShape)
        .background(Brush.radialGradient(listOf(Gold, Color(0xFFD4A84A)))), contentAlignment = Alignment.Center) {
        Icon(PhR.Microphone, null, Modifier.size(48.dp), tint = Ink)
    }
    // Pulse ring
    Canvas(Modifier.align(Alignment.Center).offset(y = (-6).dp).size(150.dp)) {
        drawCircle(Gold.copy(alpha = (1f - t) * 0.6f), size.minDimension / 2 * (0.66f + 0.34f * t), style = Stroke(2.dp.toPx()))
    }
    FloatingCard(x = 78.dp, y = (-86).dp, lift = float) {
        CardRow(PhR.Star, Color(0xFFD4A84A), if (ar) "تقييم المعلم ٤٫٩" else "Teacher rating 4.9", if (ar) "تجويد ممتاز" else "Great tajweed")
    }
    FloatingCard(x = (-80).dp, y = (-30).dp, lift = -float) {
        CardRow(PhR.Heart, Color(0xFFE5484D), if (ar) "٢٤٨ إعجاب" else "248 likes")
    }
    FloatingCard(x = 74.dp, y = 112.dp, lift = float) {
        CardRow(PhR.ChatCircle, Green, if (ar) "ما شاء الله!" else "Masha'Allah!")
    }
}

/** Quran & worship: an open, glowing mushaf, the Qibla compass and the next prayer. */
@Composable
private fun BoxScope.QuranScene(float: Float, ar: Boolean) {
    val needle by rememberInfiniteTransition().animateFloat(-18f, 18f, infiniteRepeatable(tween(2400, easing = FastOutSlowInEasing), RepeatMode.Reverse))
    Box(Modifier.align(Alignment.Center).offset(y = 6.dp).size(190.dp).clip(CircleShape)
        .background(Brush.radialGradient(listOf(Gold.copy(alpha = 0.40f), Color.Transparent))))
    // Open book
    Canvas(Modifier.align(Alignment.Center).offset(y = 10.dp).width(168.dp).height(112.dp)) {
        val w = size.width; val h = size.height; val mid = w / 2
        fun page(leftSide: Boolean) = Path().apply {
            val s = if (leftSide) -1f else 1f
            moveTo(mid, h * 0.12f)
            cubicTo(mid + s * w * 0.18f, 0f, mid + s * w * 0.36f, 0f, mid + s * w * 0.49f, h * 0.06f)
            lineTo(mid + s * w * 0.49f, h * 0.90f)
            cubicTo(mid + s * w * 0.36f, h * 0.84f, mid + s * w * 0.18f, h * 0.84f, mid, h * 0.96f)
            close()
        }
        drawPath(page(true), Color.White)
        drawPath(page(false), Color(0xFFFBF7EC))
        drawPath(page(true), Gold, style = Stroke(1.5.dp.toPx()))
        drawPath(page(false), Gold, style = Stroke(1.5.dp.toPx()))
        drawLine(Gold.copy(alpha = 0.7f), Offset(mid, h * 0.12f), Offset(mid, h * 0.96f), 1.5.dp.toPx())
        // Text lines
        for (side in listOf(-1f, 1f)) for (k in 0 until 5) {
            val y = h * (0.28f + k * 0.12f)
            val x0 = mid + side * w * 0.07f; val x1 = mid + side * w * (if (k == 4) 0.28f else 0.42f)
            drawLine(Ink.copy(alpha = 0.22f), Offset(minOf(x0, x1), y), Offset(maxOf(x0, x1), y), 2.2.dp.toPx(), cap = StrokeCap.Round)
        }
        // Ayah marker
        drawCircle(Gold, 4.5.dp.toPx(), Offset(mid + w * 0.30f, h * 0.76f))
    }
    // Compass
    Surface(Modifier.align(Alignment.Center).offset(x = (-92).dp, y = (-84).dp).size(58.dp), shape = CircleShape, color = Color.White, shadowElevation = 6.dp) {
        Canvas(Modifier.fillMaxSize().padding(7.dp)) {
            drawCircle(Green.copy(alpha = 0.15f), style = Stroke(1.5.dp.toPx()))
            for (i in 0 until 8) {
                val a = (PI / 4 * i).toFloat(); val r = size.minDimension / 2
                drawLine(Green.copy(alpha = 0.4f), center + Offset(cos(a), sin(a)) * (r * 0.78f), center + Offset(cos(a), sin(a)) * r, 1.dp.toPx())
            }
            rotate(needle + 35f, center) {
                val r = size.minDimension / 2 * 0.72f
                drawPath(Path().apply { moveTo(center.x, center.y - r); lineTo(center.x + 5.dp.toPx(), center.y); lineTo(center.x - 5.dp.toPx(), center.y); close() }, Gold)
                drawPath(Path().apply { moveTo(center.x, center.y + r); lineTo(center.x + 5.dp.toPx(), center.y); lineTo(center.x - 5.dp.toPx(), center.y); close() }, Green.copy(alpha = 0.5f))
            }
            drawCircle(Ink, 2.5.dp.toPx())
        }
    }
    FloatingCard(x = 78.dp, y = (-92).dp, lift = float) {
        CardRow(PhR.Mosque, Green, if (ar) "العصر ١٥:١٦" else "Asr 15:16", if (ar) "الأذان بعد ٢٤ دقيقة" else "Adhan in 24 min")
    }
    FloatingCard(x = (-2).dp, y = 112.dp, lift = -float) {
        CardRow(PhR.Waveform, Color(0xFFD4A84A), if (ar) "تلاوة مشاري العفاسي" else "Recited by Alafasy")
    }
}

/** Learn & teach: a teacher card, memorization progress, a certificate and a kids' badge. */
@Composable
private fun BoxScope.LearnScene(float: Float, ar: Boolean) {
    val progress = remember { Animatable(0f) }
    LaunchedEffect(Unit) { progress.animateTo(0.72f, tween(1600, easing = FastOutSlowInEasing)) }
    // Progress ring with the percentage
    Box(Modifier.align(Alignment.Center).offset(y = 4.dp).size(124.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = 11.dp.toPx()
            drawArc(Color.White.copy(alpha = 0.16f), 0f, 360f, false, style = Stroke(stroke), topLeft = Offset(stroke / 2, stroke / 2), size = Size(size.width - stroke, size.height - stroke))
            drawArc(Brush.sweepGradient(listOf(GoldSoft, Gold, GoldSoft)), -90f, 360f * progress.value, false,
                style = Stroke(stroke, cap = StrokeCap.Round), topLeft = Offset(stroke / 2, stroke / 2), size = Size(size.width - stroke, size.height - stroke))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("${(progress.value * 100).toInt()}%", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 26.sp)
            Text(if (ar) "الحفظ" else "Memorized", color = GoldSoft, fontSize = 11.sp)
        }
    }
    FloatingCard(x = 70.dp, y = (-96).dp, lift = float) {
        CardRow(PhR.ChalkboardTeacher, Green, if (ar) "الشيخ يوسف ✓" else "Sheikh Yusuf ✓", if (ar) "معلم تجويد موثّق" else "Verified tajweed teacher")
    }
    FloatingCard(x = (-84).dp, y = 70.dp, lift = -float) {
        CardRow(PhR.Certificate, Color(0xFFD4A84A), if (ar) "شهادة جزء عمّ" else "Juz' Amma certificate")
    }
    // Kids star badge
    Box(Modifier.align(Alignment.Center).offset(x = 96.dp, y = 84.dp + (float * 4).dp).size(46.dp).clip(CircleShape).background(Gold), contentAlignment = Alignment.Center) {
        Icon(PhR.Baby, null, Modifier.size(24.dp), tint = Ink)
    }
}

