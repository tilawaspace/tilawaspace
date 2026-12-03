package com.tilawaspace.app.ui

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp

/** Short text posted as a designed square image — same look as the website (apps/web/src/lib/textCard.ts). */
data class CardTheme(val id: String, val bg1: Color, val bg2: Color, val fg: Color, val accent: Color, val sub: Color)

val CARD_THEMES = listOf(
    CardTheme("green", Color(0xFF157A5E), Color(0xFF0A4536), Color(0xFFFDF6E3), Color(0xFFE2C272), Color(0xFFCFE6DD)),
    CardTheme("cream", Color(0xFFF7F1E3), Color(0xFFF7F1E3), Color(0xFF0F5F4A), Color(0xFFC9A24A), Color(0xFF66736D)),
    CardTheme("mint", Color(0xFFE8F3EF), Color(0xFFE8F3EF), Color(0xFF0C4F3D), Color(0xFFC9A24A), Color(0xFF4D6B60)),
    CardTheme("white", Color.White, Color.White, Color(0xFF1D2723), Color(0xFFC9A24A), Color(0xFF66736D)),
)

private const val SIZE = 1080f

/** Short enough (and without media) to look good as a card. */
fun fitsCard(text: String): Boolean {
    val t = text.trim()
    return t.length in 2..220 && t.split('\n').size <= 6
}

private fun DrawScope.star(c: Offset, color: Color, bg: Color) {
    drawCircle(bg, 26f, c)
    for (r in listOf(0f, 45f)) rotate(r, c) { drawRect(color, Offset(c.x - 18f, c.y - 18f), Size(36f, 36f), style = Stroke(2.4f)) }
    drawCircle(color, 7.5f, c, style = Stroke(2.4f))
}

/** Lays out the text at the largest size that fits the frame. */
fun layoutCardText(measurer: TextMeasurer, text: String, theme: CardTheme, font: FontFamily): TextLayoutResult {
    var size = 96
    var layout: TextLayoutResult
    while (true) {
        layout = measurer.measure(
            text.trim(),
            style = TextStyle(color = theme.fg, fontSize = size.sp, fontFamily = font, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, lineHeight = (size * 1.75).sp),
            constraints = Constraints(maxWidth = 820),
            density = Density(1f),
        )
        if (layout.size.height <= 640 || size <= 40) return layout
        size -= 4
    }
}

/** Draws the card in a 1080×1080 coordinate space. */
fun DrawScope.drawTextCard(layout: TextLayoutResult, brandLayout: TextLayoutResult, theme: CardTheme) {
    drawRect(Brush.radialGradient(listOf(theme.bg1, theme.bg2), center = Offset(SIZE / 2, SIZE * 0.35f), radius = SIZE * 0.8f), size = Size(SIZE, SIZE))
    drawRoundRect(theme.accent, Offset(44f, 44f), Size(SIZE - 88, SIZE - 88), CornerRadius(28f), style = Stroke(3f))
    drawRoundRect(theme.accent.copy(alpha = 0.6f), Offset(58f, 58f), Size(SIZE - 116, SIZE - 116), CornerRadius(20f), style = Stroke(1.2f))
    val starBg = if (theme.id == "green") Color(0xFF0F5F4A) else theme.bg1
    listOf(Offset(54f, 54f), Offset(SIZE - 54, 54f), Offset(54f, SIZE - 54), Offset(SIZE - 54, SIZE - 54)).forEach { star(it, theme.accent, starBg) }
    translate((SIZE - layout.size.width) / 2, (SIZE - layout.size.height) / 2 - 10) { drawText(layout) }
    translate((SIZE - brandLayout.size.width) / 2, SIZE - 104 - brandLayout.size.height / 2f) { drawText(brandLayout) }
}

fun layoutBrand(measurer: TextMeasurer, brand: String, theme: CardTheme): TextLayoutResult =
    measurer.measure(brand, style = TextStyle(color = theme.sub, fontSize = 26.sp, fontWeight = FontWeight.SemiBold), density = Density(1f))

/** The card as a 1080×1080 image (for upload). */
fun renderTextCard(measurer: TextMeasurer, text: String, theme: CardTheme, brand: String, font: FontFamily): ImageBitmap {
    val bmp = ImageBitmap(SIZE.toInt(), SIZE.toInt())
    val layout = layoutCardText(measurer, text, theme, font)
    val brandLayout = layoutBrand(measurer, brand, theme)
    CanvasDrawScope().draw(Density(1f), LayoutDirection.Ltr, Canvas(bmp), Size(SIZE, SIZE)) { drawTextCard(layout, brandLayout, theme) }
    return bmp
}
