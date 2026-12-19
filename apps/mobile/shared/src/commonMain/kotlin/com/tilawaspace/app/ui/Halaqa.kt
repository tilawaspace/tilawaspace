package com.tilawaspace.app.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import com.tilawaspace.shared.res.Res
import com.tilawaspace.shared.res.halaqa_bg
import kotlinx.coroutines.isActive
import org.jetbrains.compose.resources.painterResource
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/**
 * The teaching circle (حلقة) above the ayah — the same picture as the website: the sheikh on the right facing the
 * children (boys in front, girls behind), each with a mushaf on its stand, no faces. The scene is a bundled picture;
 * the glow and the voice waves are drawn over it: the sheikh's while he recites, the children's on their turn.
 */
enum class HalaqaMode { Idle, Sheikh, Kids }

private class Waves(val x: Float, val y: Float, val s: Float, val dir: Int)
private class Glow(val x: Float, val y: Float, val r: Float)

// Positions in the scene's 1200×600 units (as in the website's Halaqa.tsx).
private val kidsAt = listOf(
    floatArrayOf(350f, 470f, 0.82f), floatArrayOf(600f, 470f, 0.82f), // the girls, behind
    floatArrayOf(180f, 565f, 1f), floatArrayOf(430f, 565f, 1f), // the boys, in front
)
private val kidGlows = kidsAt.map { (x, y, s) -> Glow(x + 10 * s, y - 120 * s, 120 * s) }
private val kidWaves = kidsAt.map { (x, y, s) -> Waves(x + 36 * s, y - 198 * s, 0.6f * s, 1) }
private val sheikhGlow = Glow(920f, 290f, 250f)
private val sheikhWaves = Waves(930f - 46 * 1.25f, 520f - 200 * 1.25f, 1f, -1)

private val gold = Color(0xFFF0B43A)
private val haloColor = Color(0xFFFFE08A)

@Composable
fun Halaqa(mode: HalaqaMode, modifier: Modifier = Modifier) {
    val sheikh by animateFloatAsState(if (mode == HalaqaMode.Sheikh) 1f else 0f, tween(350))
    val kids by animateFloatAsState(if (mode == HalaqaMode.Kids) 1f else 0f, tween(350))
    // The waves move like a voice: syllable after syllable (4–6 a second), each a little louder or softer,
    // with short breaths between words — the inner ring first, the outer rings a moment later.
    var a1 by remember { mutableFloatStateOf(1f) }
    var a2 by remember { mutableFloatStateOf(1f) }
    var a3 by remember { mutableFloatStateOf(1f) }
    val active = mode != HalaqaMode.Idle
    LaunchedEffect(active) {
        if (!active) return@LaunchedEffect
        var last = 0L; var phase = 0.0; var rate = 5.0; var gain = 0.8; var rest = 0.0
        val hist = ArrayDeque<Float>()
        while (isActive) {
            androidx.compose.runtime.withFrameNanos { t ->
                val dt = if (last == 0L) 0.016 else ((t - last) / 1e9).coerceAtMost(0.05); last = t
                if (rest > 0) rest -= dt else {
                    phase += dt * rate * PI
                    if (phase >= PI) {
                        phase -= PI; rate = 4 + Random.nextDouble() * 2.2; gain = 0.55 + Random.nextDouble() * 0.45
                        if (Random.nextDouble() < 0.12) rest = 0.12 + Random.nextDouble() * 0.25
                    }
                }
                val a = if (rest > 0) 0.08f else (sin(phase).coerceAtLeast(0.0).pow(0.6) * gain).toFloat()
                hist.addFirst(a); if (hist.size > 12) hist.removeLast()
                a1 = a; a2 = hist.getOrNull(4) ?: a; a3 = hist.getOrNull(9) ?: a
            }
        }
    }
    Box(modifier.fillMaxWidth().aspectRatio(2f).clip(RoundedCornerShape(18.dp))) {
        Image(painterResource(Res.drawable.halaqa_bg), contentDescription = null, contentScale = ContentScale.FillBounds, modifier = Modifier.fillMaxSize())
        Canvas(Modifier.fillMaxSize()) {
            val k = size.width / 1200f
            val amps = floatArrayOf(a1, a2, a3)
            if (sheikh > 0f) { glow(sheikhGlow, k, sheikh); waves(sheikhWaves, k, sheikh, amps) }
            if (kids > 0f) { kidGlows.forEach { glow(it, k, kids) }; kidWaves.forEach { waves(it, k, kids, amps) } }
        }
    }
}

private fun DrawScope.glow(g: Glow, k: Float, alpha: Float) {
    val c = Offset(g.x * k, g.y * k)
    drawCircle(Brush.radialGradient(listOf(haloColor.copy(alpha = .45f * alpha), haloColor.copy(alpha = 0f)), c, g.r * k), g.r * k, c)
}

/** Three arcs in front of a face, like the website's: radius 26·n, chord 40·n, each breathing with its own amplitude. */
private fun DrawScope.waves(w: Waves, k: Float, alpha: Float, amps: FloatArray) {
    val half = asin(20.0 / 26.0) * 180 / PI
    for (n in 1..3) {
        val s = w.s * k
        val px = w.x * k + w.dir * (30 + n * 22) * s
        val py = w.y * k - n * 20 * s
        val r = n * 26 * s
        val chord = n * 40 * s
        val d = sqrt(r * r - (chord / 2) * (chord / 2))
        val cx = px - w.dir * d
        val cy = py + chord / 2
        val a = amps[n - 1]
        val minOp = floatArrayOf(.25f, .2f, .15f)[n - 1]
        val pivot = Offset(px + w.dir * (r - d) / 2, cy)
        withTransform({ scale(.8f + .35f * a, .8f + .35f * a, pivot) }) {
            drawArc(
                gold.copy(alpha = alpha * (minOp + (1 - minOp) * a)),
                startAngle = (if (w.dir > 0) 0.0 else 180.0).toFloat() - half.toFloat(), sweepAngle = 2 * half.toFloat(), useCenter = false,
                topLeft = Offset(cx - r, cy - r), size = Size(2 * r, 2 * r),
                style = Stroke(width = 6 * s, cap = StrokeCap.Round),
            )
        }
    }
}
