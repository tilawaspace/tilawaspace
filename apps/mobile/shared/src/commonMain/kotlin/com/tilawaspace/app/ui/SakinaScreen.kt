package com.tilawaspace.app.ui

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import com.tilawaspace.app.AudioPlayer
import com.tilawaspace.app.data.*
import kotlinx.coroutines.delay
import kotlin.math.*
import kotlin.random.Random

private data class Verse(val ar: String, val ref: String, val refEn: String, val en: String)

private data class Scene(
    val id: String, val nameAr: String, val nameEn: String,
    val gradient: Array<Pair<Float, Color>>,
    val accent: Color,
    val starAlpha: Float = 1f,
    val showShooting: Boolean = true,
)

private val VERSES = listOf(
    Verse("أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", "الرعد: ٢٨", "Ar-Ra'd: 28", "Verily, in the remembrance of Allah do hearts find rest"),
    Verse("هُوَ الَّذِي أَنزَلَ السَّكِينَةَ فِي قُلُوبِ الْمُؤْمِنِينَ", "الفتح: ٤", "Al-Fath: 4", "He sent down tranquility into the hearts of the believers"),
    Verse("فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ", "البقرة: ١٥٢", "Al-Baqarah: 152", "So remember Me; I will remember you"),
    Verse("وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ", "البقرة: ١٨٦", "Al-Baqarah: 186", "And when My servants ask about Me — indeed I am near"),
    Verse("إِنَّ مَعَ الْعُسْرِ يُسْرًا", "الشرح: ٦", "Ash-Sharh: 6", "Indeed, with hardship comes ease"),
    Verse("وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ", "الضحى: ٥", "Ad-Duha: 5", "And your Lord is going to give you, and you will be satisfied"),
    Verse("رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", "طه: ٢٥-٢٦", "Ta-Ha: 25–26", "My Lord, expand for me my breast and ease for me my task"),
    Verse("وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ", "الإسراء: ٨٢", "Al-Isra: 82", "We send down of the Quran that which is healing and mercy"),
    Verse("سَلَامٌ قَوْلًا مِّن رَّبٍّ رَّحِيمٍ", "يس: ٥٨", "Ya-Sin: 58", "\"Peace,\" a word from a Merciful Lord"),
    Verse("حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", "آل عمران: ١٧٣", "Ali 'Imran: 173", "Sufficient for us is Allah, and He is the best Disposer of affairs"),
    Verse("وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ", "الطلاق: ٣", "At-Talaq: 3", "Whoever relies upon Allah — then He is sufficient for him"),
    Verse("ادْعُونِي أَسْتَجِبْ لَكُمْ", "غافر: ٦٠", "Ghafir: 60", "Call upon Me; I will respond to you"),
    Verse("يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً", "الفجر: ٢٧-٢٨", "Al-Fajr: 27–28", "O reassured soul, return to your Lord, well-pleased and pleasing to Him"),
    Verse("إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِّنَ الْمُحْسِنِينَ", "الأعراف: ٥٦", "Al-A'raf: 56", "Indeed, the mercy of Allah is near to the doers of good"),
    Verse("وَاللَّهُ يَدْعُو إِلَىٰ دَارِ السَّلَامِ", "يونس: ٢٥", "Yunus: 25", "And Allah invites to the Home of Peace"),
)

private val SCENES = listOf(
    Scene("night", "ليلة هادئة", "Calm Night",
        arrayOf(0f to Color(0xFF030712), 0.3f to Color(0xFF0A1628), 0.6f to Color(0xFF0D1F2D), 1f to Color(0xFF081318)),
        Color(0xFFF5F0D8)),
    Scene("forest", "الغابة", "Forest",
        arrayOf(0f to Color(0xFF020A02), 0.2f to Color(0xFF071A07), 0.45f to Color(0xFF0D2B0D), 0.7f to Color(0xFF081808), 1f to Color(0xFF030803)),
        Color(0xFF95D5B2), starAlpha = 0.05f, showShooting = false),
    Scene("ocean", "البحر", "Ocean",
        arrayOf(0f to Color(0xFF001828), 0.2f to Color(0xFF002A50), 0.4f to Color(0xFF003A6A), 0.65f to Color(0xFF002848), 1f to Color(0xFF001020)),
        Color(0xFF90E0EF), starAlpha = 0f, showShooting = false),
    Scene("desert", "الصحراء", "Desert",
        arrayOf(0f to Color(0xFF0D0A15), 0.15f to Color(0xFF1A1020), 0.35f to Color(0xFF2D1810), 0.55f to Color(0xFF3D2817), 0.75f to Color(0xFF2A1A0A), 1f to Color(0xFF1A0A00)),
        Color(0xFFFFE8D6), starAlpha = 0.4f),
    Scene("mountains", "الجبال", "Mountains",
        arrayOf(0f to Color(0xFF060A12), 0.25f to Color(0xFF0C1525), 0.45f to Color(0xFF121E35), 0.65f to Color(0xFF0E1828), 1f to Color(0xFF080E18)),
        Color(0xFFD6E2E9)),
    Scene("rain", "المطر", "Rain",
        arrayOf(0f to Color(0xFF0A0E14), 0.2f to Color(0xFF141C28), 0.4f to Color(0xFF1A2535), 0.6f to Color(0xFF1E2A3A), 0.8f to Color(0xFF141C28), 1f to Color(0xFF0A0E14)),
        Color(0xFFA8DADC), starAlpha = 0f, showShooting = false),
    Scene("camping", "التخييم", "Camping",
        arrayOf(0f to Color(0xFF030712), 0.25f to Color(0xFF0A1628), 0.5f to Color(0xFF0D1F2D), 0.75f to Color(0xFF081520), 1f to Color(0xFF050A12)),
        Color(0xFFFFB050)),
    Scene("garden", "الحديقة", "Garden",
        arrayOf(0f to Color(0xFF030D08), 0.2f to Color(0xFF0A2010), 0.4f to Color(0xFF0D2A15), 0.6f to Color(0xFF0A2510), 0.8f to Color(0xFF061508), 1f to Color(0xFF030A05)),
        Color(0xFFD8F3DC), starAlpha = 0.08f, showShooting = false),
    Scene("dawn", "الفجر", "Dawn",
        arrayOf(0f to Color(0xFF0A0A20), 0.15f to Color(0xFF15102A), 0.3f to Color(0xFF2A1535), 0.45f to Color(0xFF4A1A30), 0.6f to Color(0xFF7A3020), 0.75f to Color(0xFFA85020), 0.9f to Color(0xFFC07028), 1f to Color(0xFFD08530)),
        Color(0xFFFFD2A8), starAlpha = 0.08f, showShooting = false),
    Scene("twilight", "الشفق", "Twilight",
        arrayOf(0f to Color(0xFF0A0520), 0.15f to Color(0xFF1A0A35), 0.3f to Color(0xFF35154A), 0.45f to Color(0xFF5A2060), 0.55f to Color(0xFF8A3565), 0.65f to Color(0xFFB04A55), 0.75f to Color(0xFFD06545), 0.9f to Color(0xFFE08040), 1f to Color(0xFFC07038)),
        Color(0xFFFFCF7A), starAlpha = 0.2f),
    Scene("snow", "الثلج", "Snow",
        arrayOf(0f to Color(0xFF0A1018), 0.15f to Color(0xFF141C28), 0.3f to Color(0xFF1E2A3A), 0.45f to Color(0xFF2A3848), 0.6f to Color(0xFF354555), 0.75f to Color(0xFF3A4A5A), 0.9f to Color(0xFF2E3E50), 1f to Color(0xFF222E3C)),
        Color(0xFFE8F1F2), starAlpha = 0.3f),
)

private val CALM_SURAH_NUMS = listOf(1, 2, 36, 55, 56, 67, 78, 93, 94, 112)
private val CALM_RECITER_IDS = listOf("alafasy", "husary", "minshawi", "abdulbasit", "maher", "sudais", "dussary", "rifai")
private val TIMER_OPTIONS = listOf(0, 5, 10, 15, 30, 60)

// ═══════════════════════════════════════════════════════════
// PARTICLE SYSTEM
// ═══════════════════════════════════════════════════════════

private class Particle(
    var x: Float, var y: Float,
    var vx: Float, var vy: Float,
    var alpha: Float, var size: Float, var phase: Float,
)

private fun createParticles(sceneId: String, count: Int, w: Float, h: Float): MutableList<Particle> {
    val rng = Random(sceneId.hashCode() + 7)
    return MutableList(count) {
        Particle(
            x = rng.nextFloat() * w, y = rng.nextFloat() * h,
            vx = rng.nextFloat(), vy = rng.nextFloat(),
            alpha = 0f, size = 2f + rng.nextFloat() * 3f,
            phase = rng.nextFloat() * 10f,
        )
    }
}

private fun updateParticles(particles: MutableList<Particle>, sceneId: String, w: Float, h: Float) {
    val rng = Random(particles.hashCode())
    particles.forEach { p ->
        p.phase += 0.05f
        when (sceneId) {
            "night", "mountains" -> {
                p.x += sin(p.phase * 0.5f) * 0.3f
                p.y -= 0.3f
                p.alpha = (sin(p.phase * 2f) * 0.3f + 0.4f).coerceIn(0f, 0.7f)
            }
            "forest" -> {
                p.x += sin(p.phase * 1.5f + p.vx * 10f) * 0.5f
                p.y += cos(p.phase * 1.2f + p.vy * 10f) * 0.4f
                p.alpha = (sin(p.phase * 3f + p.vx * 10f) * 0.5f + 0.3f).coerceIn(0f, 0.9f)
            }
            "ocean" -> {
                p.y -= 0.8f
                p.x += sin(p.phase) * 0.3f
                p.alpha = (0.4f - abs(p.y / h - 0.5f) * 0.6f).coerceIn(0f, 0.4f)
            }
            "desert" -> {
                p.x += 0.6f
                p.y += sin(p.phase * 0.5f) * 0.1f
                p.alpha = (sin(p.phase) * 0.3f + 0.3f).coerceIn(0f, 0.5f)
            }
            "rain" -> {
                p.y += 10f; p.x -= 0.5f
                if (p.y > h) { p.y = -20f; p.x = rng.nextFloat() * w }
                p.alpha = 0.5f
            }
            "camping" -> {
                p.y -= 0.6f
                p.x += sin(p.phase * 2f) * 0.4f
                p.alpha = ((1f - p.y / h) * 0.7f * (sin(p.phase * 4f) * 0.3f + 0.5f)).coerceIn(0f, 0.7f)
            }
            "garden" -> {
                p.y -= 0.4f
                p.x += sin(p.phase * 1.5f) * 0.6f
                p.size = p.vx * 4f * (1f + sin(p.phase * 2f) * 0.3f)
                p.alpha = (sin(p.phase * 1.5f) * 0.3f + 0.4f).coerceIn(0f, 0.6f)
            }
            "dawn", "twilight" -> {
                p.x += sin(p.phase * 0.7f) * 0.3f
                p.y -= 0.2f
                p.alpha = (sin(p.phase * 1.5f) * 0.3f + 0.4f).coerceIn(0f, 0.6f)
            }
            "snow" -> {
                p.y += 0.6f
                p.x += sin(p.phase * 0.8f + p.vx * 5f) * 0.4f
                p.alpha = (0.6f + sin(p.phase) * 0.2f).coerceIn(0f, 0.8f)
                if (p.y > h) { p.y = -10f; p.x = rng.nextFloat() * w }
            }
        }
        if (sceneId !in listOf("rain", "snow")) {
            if (p.y < -20f) { p.y = h + 10f; p.x = rng.nextFloat() * w }
            if (p.y > h + 20f) { p.y = -10f; p.x = rng.nextFloat() * w }
            if (p.x < -20f) p.x = w + 10f
            if (p.x > w + 20f) p.x = -10f
        }
    }
}

private fun particleColor(sceneId: String, p: Particle): Color = when (sceneId) {
    "forest" -> if (p.vx > 0.5f) Color(0xFF64FF96) else Color(0xFFC8FF64)
    "ocean" -> if (p.vy > 0.5f) Color(0xFF00C8FF) else Color(0xFF64DCFF)
    "desert" -> Color(0xFFFFDC96)
    "mountains" -> Color(0xFFC8DCFF)
    "rain" -> Color(0xFFB4D2FF)
    "camping" -> if (p.vx > 0.5f) Color(0xFFFFB432) else Color(0xFFFF781E)
    "garden" -> when { p.vx < 0.33f -> Color(0xFF64FF96); p.vx < 0.66f -> Color(0xFFFFDC64); else -> Color(0xFFFFB4C8) }
    "dawn" -> Color(0xFFFFDC64)
    "twilight" -> if (p.vx > 0.5f) Color(0xFFFF9664) else Color(0xFFC864C8)
    "snow" -> Color.White
    else -> Color.White
}

// ═══════════════════════════════════════════════════════════
// SHOOTING STARS
// ═══════════════════════════════════════════════════════════

private class ShootingStar(
    var active: Boolean = false, var x: Float = 0f, var y: Float = 0f,
    var angle: Float = -35f, var length: Float = 100f, var progress: Float = 0f,
    var cooldown: Float = 0f,
)

private fun createShootingStars(sceneIdx: Int): MutableList<ShootingStar> {
    val rng = Random(sceneIdx * 31 + 99)
    return MutableList(3) { ShootingStar(cooldown = rng.nextFloat() * 12f + 3f) }
}

private fun updateShootingStars(stars: MutableList<ShootingStar>, w: Float, h: Float) {
    stars.forEach { s ->
        if (s.active) {
            s.progress += 0.025f
            if (s.progress >= 1f) { s.active = false; s.cooldown = Random.nextFloat() * 12f + 6f }
        } else {
            s.cooldown -= 0.033f
            if (s.cooldown <= 0f) {
                s.active = true; s.progress = 0f
                s.x = Random.nextFloat() * w * 0.7f + w * 0.1f
                s.y = Random.nextFloat() * h * 0.4f + h * 0.05f
                s.angle = -25f - Random.nextFloat() * 25f
                s.length = 60f + Random.nextFloat() * 60f
            }
        }
    }
}

// ═══════════════════════════════════════════════════════════
// CANVAS DRAWING
// ═══════════════════════════════════════════════════════════

private fun buildTerrainPath(w: Float, h: Float, heights: FloatArray): Path {
    val path = Path()
    val n = heights.size
    val step = w / (n - 1)
    path.moveTo(0f, h)
    path.lineTo(0f, heights[0] * h)
    for (i in 1 until n) {
        val x2 = i * step; val y2 = heights[i] * h
        val cp = step * 0.5f
        path.cubicTo((i - 1) * step + cp, heights[i - 1] * h, x2 - cp, y2, x2, y2)
    }
    path.lineTo(w, h); path.close()
    return path
}

private fun DrawScope.drawStarsField(sceneIdx: Int, alpha: Float, twinkle: Float) {
    if (alpha <= 0f) return
    val rng = Random(42 + sceneIdx)
    repeat(150) {
        val x = rng.nextFloat() * size.width
        val y = rng.nextFloat() * size.height * 0.75f
        val baseA = 0.3f + rng.nextFloat() * 0.5f
        val tw = if (it % 4 == 0) sin(twinkle * PI.toFloat() * 2f + rng.nextFloat() * 6f) * 0.3f else 0f
        val a = (baseA + tw).coerceIn(0.1f, 0.9f) * alpha
        val r = if (it % 10 == 0) 1.8f else if (it % 5 == 0) 1.2f else 0.8f
        drawCircle(Color.White.copy(alpha = a), radius = r, center = Offset(x, y))
    }
}

private fun DrawScope.drawShootingStarsFx(stars: List<ShootingStar>) {
    stars.forEach { s ->
        if (!s.active) return@forEach
        val alpha = when {
            s.progress < 0.2f -> s.progress / 0.2f
            s.progress < 0.6f -> 1f
            else -> (1f - s.progress) / 0.4f
        }
        val rad = s.angle * PI.toFloat() / 180f
        val travel = s.length * s.progress * 3f
        val endX = s.x + cos(rad) * travel
        val endY = s.y + sin(rad) * travel
        val tailLen = s.length * 0.8f
        val startX = endX - cos(rad) * tailLen
        val startY = endY - sin(rad) * tailLen
        drawLine(Color.White.copy(alpha = alpha * 0.5f), Offset(startX, startY), Offset(endX, endY), 1.5f, cap = StrokeCap.Round)
        drawCircle(Color.White.copy(alpha = alpha * 0.9f), 2.5f, Offset(endX, endY))
        drawCircle(Color.White.copy(alpha = alpha * 0.3f), 6f, Offset(endX, endY))
    }
}

private fun DrawScope.drawParticlesFx(particles: List<Particle>, sceneId: String) {
    particles.forEach { p ->
        val c = particleColor(sceneId, p).copy(alpha = p.alpha)
        val center = Offset(p.x, p.y)
        when (sceneId) {
            "rain" -> drawLine(c.copy(alpha = p.alpha * 0.5f), center, Offset(p.x - 1.5f, p.y + 15f), 1.5f)
            "desert" -> drawRect(c, Offset(p.x, p.y), Size(p.size, p.size * 0.6f))
            "forest" -> { drawCircle(c.copy(alpha = c.alpha * 0.3f), p.size * 3f, center); drawCircle(c, p.size, center) }
            "camping" -> { drawCircle(c.copy(alpha = c.alpha * 0.3f), p.size * 2.5f, center); drawCircle(c, p.size, center) }
            "garden" -> { drawCircle(c.copy(alpha = c.alpha * 0.25f), p.size * 3f, center); drawCircle(c, p.size * 1.2f, center) }
            "snow" -> { drawCircle(c.copy(alpha = c.alpha * 0.3f), p.size * 2f, center); drawCircle(c, p.size, center) }
            "ocean" -> { drawCircle(c.copy(alpha = p.alpha * 0.15f), p.size * 1.5f, center); drawCircle(Color.Transparent, p.size, center) }
            else -> drawCircle(c, p.size, center)
        }
    }
}

// ── Per-scene FX ──

private fun DrawScope.drawNightFx(slow: Float) {
    val w = size.width; val h = size.height
    val moonX = w * 0.82f; val moonY = h * 0.12f; val r = 28f
    val glowA = 0.15f + sin(slow * PI.toFloat() * 2f) * 0.08f
    drawCircle(Brush.radialGradient(listOf(Color(0xFFFFF0C8).copy(alpha = glowA), Color.Transparent), center = Offset(moonX + 8f, moonY - 4f), radius = r * 5f), r * 5f, Offset(moonX + 8f, moonY - 4f))
    drawCircle(Color(0xF2FFFFE6), r, Offset(moonX + 10f, moonY - 5f))
    drawCircle(Color(0xFF0A1628), r * 0.88f, Offset(moonX, moonY))
    drawRect(Brush.radialGradient(listOf(Color(0x14C8D2FF), Color.Transparent), center = Offset(w * 0.78f, h * 0.15f), radius = w * 0.4f), size = size)
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0x0F0A1428))), Offset(0f, h * 0.85f), Size(w, h * 0.15f))
}

private fun DrawScope.drawForestFx(slow: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.56f, 0.42f, 0.55f, 0.28f, 0.48f, 0.22f, 0.52f, 0.26f, 0.50f, 0.38f, 0.22f, 0.44f, 0.56f, 0.32f, 0.52f)),
        Brush.verticalGradient(0.2f to Color.Transparent, 0.5f to Color(0x990F320F), 1f to Color(0xFF0A2A0A)))
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.65f, 0.50f, 0.62f, 0.38f, 0.56f, 0.34f, 0.60f, 0.40f, 0.58f, 0.44f, 0.36f, 0.56f, 0.62f, 0.42f, 0.56f)),
        Brush.verticalGradient(0.3f to Color.Transparent, 0.6f to Color(0xB3081E08), 1f to Color(0xFF061A06)))
    val mistA = 0.12f + sin(slow * PI.toFloat() * 2f) * 0.08f
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFF1E501E).copy(alpha = mistA))), Offset(0f, h * 0.7f), Size(w, h * 0.3f))
}

private fun DrawScope.drawOceanFx(slow: Float, med: Float) {
    val w = size.width; val h = size.height
    val wave1Y = sin(med * PI.toFloat() * 2f) * h * 0.015f
    val wave2Y = sin(med * PI.toFloat() * 2f + 2f) * h * 0.012f
    drawPath(buildTerrainPath(w, h + wave1Y, floatArrayOf(0.74f, 0.71f, 0.73f, 0.70f, 0.72f, 0.69f, 0.71f, 0.68f, 0.70f, 0.67f, 0.69f, 0.66f)),
        Brush.verticalGradient(0.6f to Color.Transparent, 0.8f to Color(0x66003C78), 1f to Color(0xB3003C78)))
    drawPath(buildTerrainPath(w, h + wave2Y, floatArrayOf(0.80f, 0.77f, 0.79f, 0.76f, 0.78f, 0.75f, 0.77f, 0.74f, 0.76f, 0.73f, 0.75f, 0.72f)),
        Brush.verticalGradient(0.65f to Color.Transparent, 0.85f to Color(0x4D005090), 1f to Color(0x80005090)))
    val causticA = 0.06f + sin(slow * PI.toFloat() * 4f) * 0.03f
    drawRect(Brush.radialGradient(listOf(Color(0xFF00B4FF).copy(alpha = causticA), Color.Transparent), center = Offset(w * 0.45f, h * 0.35f), radius = w * 0.5f), size = size)
    drawRect(Brush.radialGradient(listOf(Color(0xFF0064B4).copy(alpha = 0.15f), Color.Transparent), center = Offset(w * 0.5f, h * 0.9f), radius = w * 0.5f), size = size)
}

private fun DrawScope.drawDesertFx(slow: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.65f, 0.60f, 0.55f, 0.58f, 0.52f, 0.56f, 0.50f, 0.54f, 0.48f, 0.52f)),
        Brush.verticalGradient(0.4f to Color.Transparent, 0.65f to Color(0x80A06428), 1f to Color(0xB3A06428)))
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.70f, 0.66f, 0.62f, 0.65f, 0.58f, 0.64f, 0.56f, 0.60f, 0.54f, 0.57f, 0.55f)),
        Brush.verticalGradient(0.45f to Color.Transparent, 0.7f to Color(0x80784614), 1f to Color(0xD9784614)))
    val glowA = 0.1f + sin(slow * PI.toFloat() * 2f) * 0.05f
    drawRect(Brush.radialGradient(listOf(Color(0xFFFF9632).copy(alpha = glowA), Color.Transparent), center = Offset(w * 0.5f, h * 0.85f), radius = w * 0.5f), size = size)
}

private fun DrawScope.drawMountainsFx(slow: Float, med: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.55f, 0.42f, 0.30f, 0.25f, 0.35f, 0.48f, 0.44f, 0.32f, 0.28f, 0.24f, 0.30f, 0.44f, 0.50f, 0.40f, 0.34f, 0.30f, 0.38f, 0.42f)),
        Brush.verticalGradient(0.2f to Color.Transparent, 0.5f to Color(0x66283850), 1f to Color(0xE6283850)))
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.60f, 0.52f, 0.44f, 0.40f, 0.48f, 0.56f, 0.50f, 0.42f, 0.38f, 0.42f, 0.52f, 0.56f, 0.48f, 0.44f, 0.46f, 0.50f)),
        Brush.verticalGradient(0.3f to Color.Transparent, 0.55f to Color(0xB3142338), 1f to Color(0xF2142338)))
    val fogA1 = 0.08f + sin(slow * PI.toFloat() * 2f) * 0.05f
    val fogA2 = 0.06f + sin(slow * PI.toFloat() * 2f + 1.5f) * 0.04f
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFF8CADDC).copy(alpha = fogA1), Color.Transparent)), Offset(0f, h * 0.42f), Size(w, h * 0.15f))
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFFA0C0F0).copy(alpha = fogA2), Color.Transparent)), Offset(0f, h * 0.52f), Size(w, h * 0.12f))
}

private fun DrawScope.drawRainFx(fast: Float, med: Float) {
    val w = size.width; val h = size.height
    val rng = Random(42)
    repeat(70) {
        val baseX = rng.nextFloat() * w * 1.2f
        val baseY = rng.nextFloat() * h * 2f
        val yOff = fast * h * 2.5f
        val y = (baseY + yOff) % (h * 2f) - h * 0.3f
        val len = 18f + rng.nextFloat() * 22f
        val a = 0.06f + rng.nextFloat() * 0.08f
        drawLine(Color(0xFFB4D2FF).copy(alpha = a), Offset(baseX, y), Offset(baseX - 2f, y + len), 1f)
    }
    val rng2 = Random(137)
    repeat(50) {
        val baseX = rng2.nextFloat() * w * 1.2f
        val baseY = rng2.nextFloat() * h * 2f
        val yOff = fast * h * 3f
        val y = (baseY + yOff) % (h * 2f) - h * 0.3f
        val len = 12f + rng2.nextFloat() * 18f
        val a = 0.04f + rng2.nextFloat() * 0.06f
        drawLine(Color(0xFFA0C8FF).copy(alpha = a), Offset(baseX, y), Offset(baseX - 1.5f, y + len), 0.8f)
    }
    val lightPhase = (med * 12f) % 1f
    val lightA = when { lightPhase in 0.90f..0.92f -> 0.6f; lightPhase in 0.93f..0.94f -> 0.3f; else -> 0f }
    if (lightA > 0f) drawRect(Color(0xFFC8DCFF).copy(alpha = lightA), size = size)
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFF1E3246).copy(alpha = 0.3f))), Offset(0f, h * 0.85f), Size(w, h * 0.15f))
}

private fun DrawScope.drawCampingFx(slow: Float, fast: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.85f, 0.83f, 0.84f, 0.82f, 0.83f, 0.81f, 0.82f, 0.80f, 0.81f, 0.79f, 0.80f, 0.78f, 0.76f)),
        Brush.verticalGradient(0.7f to Color.Transparent, 0.85f to Color(0xCC0F190F), 1f to Color(0xFF0F190F)))
    val tentX = w * 0.5f; val tentBaseY = h * 0.78f; val tentH = h * 0.14f; val tentW = w * 0.1f
    val tent = Path().apply { moveTo(tentX, tentBaseY - tentH); lineTo(tentX - tentW, tentBaseY); lineTo(tentX + tentW, tentBaseY); close() }
    drawPath(tent, Color(0xCC232837))
    val fireA = 0.25f + sin(fast * PI.toFloat() * 6f) * 0.1f
    val fireA2 = 0.15f + sin(fast * PI.toFloat() * 4f + 1f) * 0.08f
    drawCircle(Brush.radialGradient(listOf(Color(0xFFFFC828).copy(alpha = fireA), Color(0xFFFF6414).copy(alpha = fireA * 0.4f), Color.Transparent), center = Offset(w * 0.5f, h * 0.84f), radius = w * 0.15f), w * 0.15f, Offset(w * 0.5f, h * 0.84f))
    drawCircle(Brush.radialGradient(listOf(Color(0xFFC86414).copy(alpha = fireA2), Color.Transparent), center = Offset(w * 0.5f, h * 0.85f), radius = w * 0.25f), w * 0.25f, Offset(w * 0.5f, h * 0.85f))
}

private fun DrawScope.drawGardenFx(slow: Float, med: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.76f, 0.72f, 0.68f, 0.72f, 0.75f, 0.70f, 0.65f, 0.70f, 0.74f, 0.70f, 0.66f, 0.70f, 0.73f)),
        Brush.verticalGradient(0.55f to Color.Transparent, 0.75f to Color(0x990F3714), 1f to Color(0xE60F3714)))
    drawRect(Brush.radialGradient(listOf(Color(0xFF64FF96).copy(alpha = 0.08f), Color.Transparent), center = Offset(w * 0.5f, h), radius = w * 0.6f), size = size)
    val bokehA = 0.06f + sin(slow * PI.toFloat() * 2f) * 0.04f
    drawCircle(Color(0xFF64FF96).copy(alpha = bokehA), 50f, Offset(w * 0.15f, h * 0.35f))
    drawCircle(Color(0xFFFFDC64).copy(alpha = bokehA * 0.8f), 40f, Offset(w * 0.75f, h * 0.2f))
    drawCircle(Color(0xFFC864FF).copy(alpha = bokehA * 0.6f), 55f, Offset(w * 0.85f, h * 0.65f))
    drawCircle(Color(0xFFFFB4C8).copy(alpha = bokehA * 0.7f), 45f, Offset(w * 0.25f, h * 0.7f))
    drawCircle(Color(0xFF64C8FF).copy(alpha = bokehA * 0.4f), 35f, Offset(w * 0.5f, h * 0.5f))
}

private fun DrawScope.drawDawnFx(slow: Float, med: Float) {
    val w = size.width; val h = size.height
    val sunA = 0.6f + sin(slow * PI.toFloat() * 2f) * 0.2f
    drawCircle(Brush.radialGradient(listOf(Color(0xFFFFC850).copy(alpha = sunA), Color(0xFFFFA028).copy(alpha = sunA * 0.4f), Color(0xFFFF7814).copy(alpha = sunA * 0.1f), Color.Transparent), center = Offset(w * 0.5f, h * 1.02f), radius = w * 0.35f), w * 0.35f, Offset(w * 0.5f, h * 1.02f))
    val rayA = 0.05f + sin(slow * PI.toFloat() * 2f + 1f) * 0.03f
    val rng = Random(88)
    repeat(12) {
        val angle = -PI.toFloat() * (0.1f + rng.nextFloat() * 0.8f)
        val x2 = w * 0.5f + cos(angle) * h * 0.6f
        val y2 = h + sin(angle) * h * 0.6f
        drawLine(Color(0xFFFFB450).copy(alpha = rayA), Offset(w * 0.5f, h), Offset(x2, y2), 2f)
    }
    drawRect(Brush.radialGradient(listOf(Color(0xFFFF8220).copy(alpha = 0.2f), Color.Transparent), center = Offset(w * 0.5f, h), radius = w * 0.7f), size = size)
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.90f, 0.88f, 0.89f, 0.87f, 0.88f, 0.86f, 0.87f, 0.85f, 0.86f, 0.84f, 0.86f, 0.83f)),
        Brush.verticalGradient(0.8f to Color.Transparent, 0.9f to Color(0x9950280F), 1f to Color(0xFF50280F)))
}

private fun DrawScope.drawTwilightFx(slow: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.76f, 0.72f, 0.68f, 0.74f, 0.66f, 0.70f, 0.62f, 0.68f, 0.60f, 0.64f, 0.58f)),
        Brush.verticalGradient(0.5f to Color.Transparent, 0.7f to Color(0xB33C1928), 1f to Color(0xE63C1928)))
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.80f, 0.78f, 0.74f, 0.80f, 0.72f, 0.76f, 0.68f, 0.74f, 0.64f, 0.70f, 0.62f)),
        Brush.verticalGradient(0.55f to Color.Transparent, 0.75f to Color(0xD9230C16), 1f to Color(0xFF230C16)))
    val glowA = 0.08f + sin(slow * PI.toFloat() * 2f) * 0.04f
    drawRect(Brush.radialGradient(listOf(Color(0xFFFF643C).copy(alpha = glowA), Color.Transparent), center = Offset(w * 0.5f, h * 0.65f), radius = w * 0.5f), size = size)
    drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFFFF783C).copy(alpha = 0.06f))), Offset(0f, h * 0.85f), Size(w, h * 0.15f))
}

private fun DrawScope.drawSnowFx(slow: Float, med: Float) {
    val w = size.width; val h = size.height
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.78f, 0.74f, 0.65f, 0.74f, 0.80f, 0.76f, 0.60f, 0.76f, 0.78f, 0.72f, 0.66f, 0.72f, 0.80f, 0.76f, 0.70f, 0.76f)),
        Brush.verticalGradient(0.5f to Color.Transparent, 0.7f to Color(0x80C8D7EB), 1f to Color(0xB3C8D7EB)))
    drawPath(buildTerrainPath(w, h, floatArrayOf(0.82f, 0.80f, 0.70f, 0.80f, 0.84f, 0.82f, 0.74f, 0.82f, 0.84f, 0.78f, 0.72f, 0.78f, 0.84f, 0.80f, 0.76f, 0.82f)),
        Brush.verticalGradient(0.6f to Color.Transparent, 0.8f to Color(0x8CE6F0FA), 1f to Color(0xB3E6F0FA)))
    val snowA = 0.07f + sin(slow * PI.toFloat() * 2f) * 0.03f
    drawRect(Brush.radialGradient(listOf(Color(0xFFC8DCFF).copy(alpha = snowA), Color.Transparent), center = Offset(w * 0.5f, h * 0.85f), radius = w * 0.5f), size = size)
}

private fun DrawScope.drawSceneFx(scene: Scene, slow: Float, med: Float, fast: Float) {
    when (scene.id) {
        "night" -> drawNightFx(slow)
        "forest" -> drawForestFx(slow)
        "ocean" -> drawOceanFx(slow, med)
        "desert" -> drawDesertFx(slow)
        "mountains" -> drawMountainsFx(slow, med)
        "rain" -> drawRainFx(fast, med)
        "camping" -> drawCampingFx(slow, fast)
        "garden" -> drawGardenFx(slow, med)
        "dawn" -> drawDawnFx(slow, med)
        "twilight" -> drawTwilightFx(slow)
        "snow" -> drawSnowFx(slow, med)
    }
}

// ═══════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════

@Composable
fun SakinaScreen() {
    val nav = nav()
    val ar = isAr()
    var sceneIdx by remember { mutableIntStateOf(Random.nextInt(SCENES.size)) }
    var verseIdx by remember { mutableIntStateOf(0) }
    var verseVisible by remember { mutableStateOf(true) }
    var controlsVisible by remember { mutableStateOf(true) }
    var settingsOpen by remember { mutableStateOf(false) }
    var settingsTab by remember { mutableStateOf("reciter") }

    var reciterIdx by remember { mutableIntStateOf(RECITERS.indexOfFirst { it.id in CALM_RECITER_IDS }.coerceAtLeast(0)) }
    var surahNum by remember { mutableIntStateOf(55) }
    var ayahIdx by remember { mutableIntStateOf(1) }
    var playing by remember { mutableStateOf(false) }
    var timerMin by remember { mutableIntStateOf(0) }
    var timerLeft by remember { mutableIntStateOf(0) }

    val player = remember { AudioPlayer() }
    val scene = SCENES[sceneIdx]
    val verse = VERSES[verseIdx]
    val reciter = RECITERS[reciterIdx]
    val surah = remember(surahNum) { SURAHS.firstOrNull { it.number == surahNum } }
    val totalAyahs = surah?.ayahs ?: 7

    val particles = remember(sceneIdx) { createParticles(scene.id, 35, 1200f, 2600f) }
    val shootingStars = remember(sceneIdx) { createShootingStars(sceneIdx) }
    var frame by remember { mutableIntStateOf(0) }

    val inf = rememberInfiniteTransition()
    val slowTime by inf.animateFloat(0f, 1f, infiniteRepeatable(tween(20000, easing = LinearEasing)))
    val medTime by inf.animateFloat(0f, 1f, infiniteRepeatable(tween(8000, easing = LinearEasing)))
    val fastTime by inf.animateFloat(0f, 1f, infiniteRepeatable(tween(3000, easing = LinearEasing)))

    DisposableEffect(Unit) { onDispose { player.release() } }

    LaunchedEffect(sceneIdx) {
        while (true) {
            delay(33)
            updateParticles(particles, scene.id, 1200f, 2600f)
            if (scene.showShooting) updateShootingStars(shootingStars, 1200f, 2600f)
            frame++
        }
    }

    LaunchedEffect(Unit) {
        while (true) {
            delay(12_000)
            verseVisible = false
            delay(2_000)
            verseIdx = (verseIdx + 1) % VERSES.size
            verseVisible = true
        }
    }

    LaunchedEffect(controlsVisible) {
        if (controlsVisible && !settingsOpen) { delay(5_000); controlsVisible = false }
    }

    LaunchedEffect(playing, reciterIdx, surahNum, ayahIdx) {
        if (!playing) return@LaunchedEffect
        val r = RECITERS[reciterIdx]
        val url = "https://everyayah.com/data/${r.everyayah}/${surahNum.toString().padStart(3, '0')}${ayahIdx.toString().padStart(3, '0')}.mp3"
        player.play(url) { ok -> if (ok) ayahIdx = if (ayahIdx < totalAyahs) ayahIdx + 1 else 1 }
    }

    LaunchedEffect(timerMin) {
        if (timerMin == 0) { timerLeft = 0; return@LaunchedEffect }
        timerLeft = timerMin * 60
        while (timerLeft > 0) { delay(1_000); timerLeft-- }
        player.pause(); nav.pop()
    }

    Box(
        Modifier.fillMaxSize().clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) {
            if (settingsOpen) settingsOpen = false else controlsVisible = !controlsVisible
        }
    ) {
        Canvas(Modifier.fillMaxSize()) {
            @Suppress("UNUSED_EXPRESSION") frame
            drawRect(Brush.verticalGradient(*scene.gradient))
            drawStarsField(sceneIdx, scene.starAlpha, slowTime)
            drawSceneFx(scene, slowTime, medTime, fastTime)
            drawParticlesFx(particles, scene.id)
            if (scene.showShooting) drawShootingStarsFx(shootingStars)
        }

        Column(
            Modifier.fillMaxSize().systemBarsPadding().padding(horizontal = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Spacer(Modifier.weight(1f))
            Text(
                "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
                color = scene.accent.copy(alpha = 0.6f), fontSize = 16.sp, textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(16.dp))
            AnimatedVisibility(verseVisible, enter = fadeIn(), exit = fadeOut()) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(verse.ar, color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, lineHeight = 42.sp)
                    if (!ar) {
                        Spacer(Modifier.height(12.dp))
                        Text(verse.en, color = Color.White.copy(alpha = 0.7f), fontSize = 16.sp, textAlign = TextAlign.Center, lineHeight = 24.sp)
                    }
                    Spacer(Modifier.height(10.dp))
                    Text(if (ar) verse.ref else verse.refEn, color = scene.accent.copy(alpha = 0.5f), fontSize = 13.sp, textAlign = TextAlign.Center)
                }
            }
            Spacer(Modifier.weight(1f))
        }

        Row(
            Modifier.align(Alignment.TopCenter).systemBarsPadding().padding(top = 12.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            IconButton(onClick = { sceneIdx = (sceneIdx - 1 + SCENES.size) % SCENES.size }) {
                Icon(Icons.AutoMirrored.Filled.KeyboardArrowLeft, null, tint = Color.White.copy(alpha = if (controlsVisible) 0.9f else 0.3f))
            }
            Row(
                Modifier.clip(RoundedCornerShape(20.dp)).background(Color.Black.copy(alpha = 0.3f)).padding(horizontal = 14.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(PhR.Sparkle, null, modifier = Modifier.size(14.dp), tint = scene.accent)
                Text(if (ar) scene.nameAr else scene.nameEn, color = Color.White, fontSize = 13.sp)
            }
            IconButton(onClick = { sceneIdx = (sceneIdx + 1) % SCENES.size }) {
                Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, null, tint = Color.White.copy(alpha = if (controlsVisible) 0.9f else 0.3f))
            }
        }

        IconButton(
            onClick = { player.pause(); nav.pop() },
            modifier = Modifier.align(Alignment.TopEnd).systemBarsPadding().padding(top = 8.dp, end = 8.dp),
        ) { Icon(PhR.X, null, tint = Color.White.copy(alpha = if (controlsVisible) 0.9f else 0.3f)) }

        if (timerLeft > 0) {
            Row(
                Modifier.align(Alignment.TopStart).systemBarsPadding().padding(top = 16.dp, start = 16.dp)
                    .clip(RoundedCornerShape(16.dp)).background(Color.Black.copy(alpha = 0.3f)).padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text("⏱", fontSize = 12.sp)
                Text("${timerLeft / 60}:${(timerLeft % 60).toString().padStart(2, '0')}", color = Color.White.copy(alpha = 0.8f), fontSize = 13.sp)
            }
        }

        AnimatedVisibility(
            controlsVisible,
            modifier = Modifier.align(Alignment.BottomCenter),
            enter = slideInVertically { it } + fadeIn(), exit = slideOutVertically { it } + fadeOut(),
        ) {
            Column(
                Modifier.fillMaxWidth().background(Color.Black.copy(alpha = 0.4f)).systemBarsPadding().padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    IconButton(onClick = {
                        if (playing) { player.pause(); playing = false } else playing = true
                    }, modifier = Modifier.size(52.dp).clip(CircleShape).background(scene.accent.copy(alpha = 0.3f))) {
                        Icon(if (playing) PhR.Pause else PhR.Play, null, tint = Color.White, modifier = Modifier.size(28.dp))
                    }
                    Column(Modifier.weight(1f)) {
                        Text(if (ar) reciter.ar else reciter.en, color = Color.White, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.clickable { settingsTab = "reciter"; settingsOpen = !settingsOpen; controlsVisible = true })
                        Text(surah?.let { if (ar) it.nameAr else it.nameTranslit } ?: "#$surahNum", color = Color.White.copy(alpha = 0.7f), fontSize = 13.sp, maxLines = 1,
                            modifier = Modifier.clickable { settingsTab = "surah"; settingsOpen = !settingsOpen; controlsVisible = true })
                    }
                    var timerExpanded by remember { mutableStateOf(false) }
                    Box {
                        IconButton(onClick = { timerExpanded = true }) { Text("⏱", fontSize = 18.sp) }
                        DropdownMenu(timerExpanded, onDismissRequest = { timerExpanded = false }) {
                            TIMER_OPTIONS.forEach { m ->
                                DropdownMenuItem(
                                    text = { Text(if (m == 0) (if (ar) "بدون مؤقت" else "No timer") else "$m ${if (ar) "د" else "min"}") },
                                    onClick = { timerMin = m; timerExpanded = false },
                                    leadingIcon = if (m == timerMin) {{ Icon(PhR.CheckCircle, null, modifier = Modifier.size(18.dp)) }} else null,
                                )
                            }
                        }
                    }
                }

                AnimatedVisibility(settingsOpen) {
                    Column(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color.Black.copy(alpha = 0.3f)).padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("reciter" to (if (ar) "القارئ" else "Reciter"), "surah" to (if (ar) "السورة" else "Surah")).forEach { (key, label) ->
                                FilterChip(
                                    selected = settingsTab == key, onClick = { settingsTab = key },
                                    label = { Text(label, fontSize = 13.sp) },
                                    colors = FilterChipDefaults.filterChipColors(selectedContainerColor = scene.accent.copy(alpha = 0.3f), selectedLabelColor = Color.White, labelColor = Color.White.copy(alpha = 0.7f)),
                                )
                            }
                        }
                        if (settingsTab == "reciter") {
                            LazyColumn(Modifier.heightIn(max = 240.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                val calm = RECITERS.filter { it.id in CALM_RECITER_IDS }
                                val others = RECITERS.filter { it.id !in CALM_RECITER_IDS }
                                if (calm.isNotEmpty()) {
                                    item { Text(if (ar) "موصى بها للسكينة" else "Recommended", color = scene.accent.copy(alpha = 0.7f), fontSize = 12.sp, modifier = Modifier.padding(bottom = 4.dp)) }
                                    items(calm) { r -> ReciterRow(r, r == reciter, ar, scene) { reciterIdx = RECITERS.indexOf(r); ayahIdx = 1; if (playing) { player.pause(); playing = true } } }
                                    item { Spacer(Modifier.height(6.dp)) }
                                }
                                items(others) { r -> ReciterRow(r, r == reciter, ar, scene) { reciterIdx = RECITERS.indexOf(r); ayahIdx = 1; if (playing) { player.pause(); playing = true } } }
                            }
                        } else {
                            LazyColumn(Modifier.heightIn(max = 240.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                val calm = SURAHS.filter { it.number in CALM_SURAH_NUMS }
                                val others = SURAHS.filter { it.number !in CALM_SURAH_NUMS }
                                if (calm.isNotEmpty()) {
                                    item { Text(if (ar) "موصى بها للسكينة" else "Recommended", color = scene.accent.copy(alpha = 0.7f), fontSize = 12.sp, modifier = Modifier.padding(bottom = 4.dp)) }
                                    items(calm) { s -> SurahRow(s, s.number == surahNum, ar, scene) { surahNum = s.number; ayahIdx = 1; if (playing) { player.pause(); playing = true } } }
                                    item { Spacer(Modifier.height(6.dp)) }
                                }
                                items(others) { s -> SurahRow(s, s.number == surahNum, ar, scene) { surahNum = s.number; ayahIdx = 1; if (playing) { player.pause(); playing = true } } }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ReciterRow(r: Reciter, selected: Boolean, ar: Boolean, scene: Scene, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
            .background(if (selected) scene.accent.copy(alpha = 0.2f) else Color.Transparent)
            .clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(if (ar) r.ar else r.en, Modifier.weight(1f), color = if (selected) Color.White else Color.White.copy(alpha = 0.8f),
            fontSize = 14.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal, maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (r.id in CALM_RECITER_IDS) { Spacer(Modifier.width(4.dp)); Icon(PhR.Sparkle, null, modifier = Modifier.size(12.dp), tint = scene.accent.copy(alpha = 0.6f)) }
    }
}

@Composable
private fun SurahRow(s: Surah, selected: Boolean, ar: Boolean, scene: Scene, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
            .background(if (selected) scene.accent.copy(alpha = 0.2f) else Color.Transparent)
            .clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("${s.number}. ${if (ar) s.nameAr else s.nameTranslit}", Modifier.weight(1f), color = if (selected) Color.White else Color.White.copy(alpha = 0.8f),
            fontSize = 14.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal, maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (s.number in CALM_SURAH_NUMS) { Spacer(Modifier.width(4.dp)); Icon(PhR.Sparkle, null, modifier = Modifier.size(12.dp), tint = scene.accent.copy(alpha = 0.6f)) }
    }
}
