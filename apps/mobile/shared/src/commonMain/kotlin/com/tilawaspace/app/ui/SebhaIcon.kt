package com.tilawaspace.app.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

/**
 * Sebha (prayer beads) icon for the tasbih, drawn in the same line style as the Phosphor icons
 * (256 grid, 12-unit strokes). [filled]: solid beads, for the selected state. The website has the
 * same drawing (apps/web/src/components/SebhaIcon.tsx).
 */
private fun sebha(filled: Boolean): ImageVector = ImageVector.Builder(
    name = if (filled) "SebhaFill" else "Sebha", defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 256f, viewportHeight = 256f,
).apply {
    path(
        fill = if (filled) SolidColor(Color.Black) else null, stroke = SolidColor(Color.Black), strokeLineWidth = 12f,
        strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
    ) {
            moveTo(66.3f, 151.0f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(37.1f, 115.1f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(36.6f, 70.3f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(64.9f, 33.9f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(111.0f, 20.0f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(157.1f, 33.9f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(185.4f, 70.3f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(184.9f, 115.1f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(155.7f, 151.0f); arcToRelative(17f, 17f, 0f, true, true, 34f, 0f); arcToRelative(17f, 17f, 0f, true, true, -34f, 0f); close()
            moveTo(115f, 190f); arcToRelative(13f, 18f, 0f, true, true, 26f, 0f); arcToRelative(13f, 18f, 0f, true, true, -26f, 0f); close()
    }
    path(stroke = SolidColor(Color.Black), strokeLineWidth = 12f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round) {
            moveTo(93.3f, 163.0f); lineTo(121f, 172f)
            moveTo(162.7f, 163.0f); lineTo(135f, 172f)
            moveTo(128f, 208f); lineTo(128f, 246f)
            moveTo(128f, 210f); lineTo(110f, 242f)
            moveTo(128f, 210f); lineTo(146f, 242f)
    }
}.build()

val SebhaIcon: ImageVector by lazy { sebha(false) }
val SebhaIconFilled: ImageVector by lazy { sebha(true) }
