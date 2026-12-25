package com.tilawaspace.app.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType.Companion.NonZero
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap.Companion.Butt
import androidx.compose.ui.graphics.StrokeJoin.Companion.Miter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.ImageVector.Builder
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

// Phosphor icons (MIT, phosphoricons.com) — the same icon set as the website, so the app looks the same.
// Generated from the com.adamglin:phosphor-icon vectors; only the icons the app uses.

/** Regular weight (outline), as on the website. */
object PhR {
    val House: ImageVector
        get() {
            if (_house != null) {
                return _house!!
            }
            _house = Builder(name = "House", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(219.31f, 108.68f)
                    lineToRelative(-80.0f, -80.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -22.62f, 0.0f)
                    lineToRelative(-80.0f, 80.0f)
                    arcTo(15.87f, 15.87f, 0.0f, false, false, 32.0f, 120.0f)
                    verticalLineToRelative(96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    verticalLineTo(160.0f)
                    horizontalLineToRelative(32.0f)
                    verticalLineToRelative(56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    verticalLineTo(120.0f)
                    arcTo(15.87f, 15.87f, 0.0f, false, false, 219.31f, 108.68f)
                    close()
                    moveTo(208.0f, 208.0f)
                    horizontalLineTo(160.0f)
                    verticalLineTo(152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    horizontalLineTo(104.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(56.0f)
                    horizontalLineTo(48.0f)
                    verticalLineTo(120.0f)
                    lineToRelative(80.0f, -80.0f)
                    lineToRelative(80.0f, 80.0f)
                    close()
                }
            }
            .build()
            return _house!!
        }
    
    private var _house: ImageVector? = null

    val BookOpenText: ImageVector
        get() {
            if (_bookOpenText != null) {
                return _bookOpenText!!
            }
            _bookOpenText = Builder(name = "BookOpenText", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(232.0f, 48.0f)
                    lineTo(160.0f, 48.0f)
                    arcToRelative(40.0f, 40.0f, 0.0f, false, false, -32.0f, 16.0f)
                    arcTo(40.0f, 40.0f, 0.0f, false, false, 96.0f, 48.0f)
                    lineTo(24.0f, 48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    lineTo(16.0f, 200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    lineTo(96.0f, 208.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, -24.0f)
                    horizontalLineToRelative(72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(240.0f, 56.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 232.0f, 48.0f)
                    close()
                    moveTo(96.0f, 192.0f)
                    lineTo(32.0f, 192.0f)
                    lineTo(32.0f, 64.0f)
                    lineTo(96.0f, 64.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, 24.0f)
                    lineTo(120.0f, 200.0f)
                    arcTo(39.81f, 39.81f, 0.0f, false, false, 96.0f, 192.0f)
                    close()
                    moveTo(224.0f, 192.0f)
                    lineTo(160.0f, 192.0f)
                    arcToRelative(39.81f, 39.81f, 0.0f, false, false, -24.0f, 8.0f)
                    lineTo(136.0f, 88.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, -24.0f)
                    horizontalLineToRelative(64.0f)
                    close()
                    moveTo(160.0f, 88.0f)
                    horizontalLineToRelative(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 16.0f)
                    lineTo(160.0f, 104.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    close()
                    moveTo(208.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(160.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(40.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 208.0f, 128.0f)
                    close()
                    moveTo(208.0f, 160.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(160.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(40.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 208.0f, 160.0f)
                    close()
                }
            }
            .build()
            return _bookOpenText!!
        }
    
    private var _bookOpenText: ImageVector? = null

    val PlusCircle: ImageVector
        get() {
            if (_plusCircle != null) {
                return _plusCircle!!
            }
            _plusCircle = Builder(name = "PlusCircle", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 232.0f, 128.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, false, 128.0f, 24.0f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, true, true, 88.0f, -88.0f)
                    arcTo(88.1f, 88.1f, 0.0f, false, true, 128.0f, 216.0f)
                    close()
                    moveTo(176.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(136.0f, 136.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(120.0f, 136.0f)
                    lineTo(88.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(32.0f)
                    lineTo(120.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    horizontalLineToRelative(32.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 176.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _plusCircle!!
        }
    
    private var _plusCircle: ImageVector? = null

    val Plus: ImageVector
        get() {
            if (_plus != null) {
                return _plus!!
            }
            _plus = Builder(name = "Plus", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    horizontalLineTo(136.0f)
                    verticalLineToRelative(80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(136.0f)
                    horizontalLineTo(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(80.0f)
                    verticalLineTo(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(80.0f)
                    horizontalLineToRelative(80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 224.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _plus!!
        }
    
    private var _plus: ImageVector? = null

    val Checks: ImageVector
        get() {
            if (_checks != null) {
                return _checks!!
            }
            _checks = Builder(name = "Checks", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(149.61f, 85.71f)
                    lineToRelative(-89.6f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.22f, 0.0f)
                    lineTo(10.39f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 11.22f, -11.41f)
                    lineTo(54.4f, 156.79f)
                    lineToRelative(84.0f, -82.5f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 11.22f, 11.42f)
                    close()
                    moveTo(245.71f, 74.39f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, -0.1f)
                    lineToRelative(-84.0f, 82.5f)
                    lineToRelative(-18.83f, -18.5f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.21f, 11.42f)
                    lineToRelative(24.43f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.22f, 0.0f)
                    lineToRelative(89.6f, -88.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 245.71f, 74.39f)
                    close()
                }
            }
            .build()
            return _checks!!
        }
    
    private var _checks: ImageVector? = null

    val Mosque: ImageVector
        get() {
            if (_mosque != null) {
                return _mosque!!
            }
            _mosque = Builder(name = "Mosque", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 128.0f)
                    arcToRelative(23.84f, 23.84f, 0.0f, false, false, -8.0f, 1.38f)
                    lineTo(216.0f, 128.0f)
                    curveToRelative(0.0f, -41.78f, -31.07f, -62.46f, -53.76f, -77.56f)
                    curveTo(148.16f, 41.06f, 136.0f, 33.0f, 136.0f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    curveToRelative(0.0f, 9.0f, -12.16f, 17.06f, -26.24f, 26.44f)
                    curveTo(71.07f, 65.54f, 40.0f, 86.22f, 40.0f, 128.0f)
                    verticalLineToRelative(1.38f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 8.0f, 152.0f)
                    verticalLineToRelative(56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    lineTo(80.0f, 216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(88.0f, 176.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(152.0f, 176.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(248.0f, 152.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 224.0f, 128.0f)
                    close()
                    moveTo(102.63f, 63.76f)
                    curveToRelative(9.67f, -6.44f, 19.0f, -12.68f, 25.37f, -20.0f)
                    curveToRelative(6.34f, 7.35f, 15.7f, 13.59f, 25.37f, 20.0f)
                    curveToRelative(20.0f, 13.32f, 42.48f, 28.29f, 46.11f, 56.24f)
                    horizontalLineToRelative(-143.0f)
                    curveTo(60.15f, 92.05f, 82.6f, 77.08f, 102.63f, 63.76f)
                    close()
                    moveTo(24.0f, 152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(48.0f)
                    lineTo(24.0f, 200.0f)
                    close()
                    moveTo(160.0f, 152.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -24.0f, 24.0f)
                    verticalLineToRelative(24.0f)
                    lineTo(120.0f, 200.0f)
                    lineTo(120.0f, 176.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -48.0f, 0.0f)
                    verticalLineToRelative(24.0f)
                    lineTo(56.0f, 200.0f)
                    lineTo(56.0f, 136.0f)
                    lineTo(200.0f, 136.0f)
                    verticalLineToRelative(64.0f)
                    lineTo(184.0f, 200.0f)
                    lineTo(184.0f, 176.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 160.0f, 152.0f)
                    close()
                    moveTo(232.0f, 200.0f)
                    lineTo(216.0f, 200.0f)
                    lineTo(216.0f, 152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _mosque!!
        }
    
    private var _mosque: ImageVector? = null

    val User: ImageVector
        get() {
            if (_user != null) {
                return _user!!
            }
            _user = Builder(name = "User", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(230.92f, 212.0f)
                    curveToRelative(-15.23f, -26.33f, -38.7f, -45.21f, -66.09f, -54.16f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, false, -73.66f, 0.0f)
                    curveTo(63.78f, 166.78f, 40.31f, 185.66f, 25.08f, 212.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, 13.85f, 8.0f)
                    curveToRelative(18.84f, -32.56f, 52.14f, -52.0f, 89.07f, -52.0f)
                    reflectiveCurveToRelative(70.23f, 19.44f, 89.07f, 52.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, 13.85f, -8.0f)
                    close()
                    moveTo(72.0f, 96.0f)
                    arcToRelative(56.0f, 56.0f, 0.0f, true, true, 56.0f, 56.0f)
                    arcTo(56.06f, 56.06f, 0.0f, false, true, 72.0f, 96.0f)
                    close()
                }
            }
            .build()
            return _user!!
        }
    
    private var _user: ImageVector? = null

    val MagnifyingGlass: ImageVector
        get() {
            if (_magnifyingGlass != null) {
                return _magnifyingGlass!!
            }
            _magnifyingGlass = Builder(name = "MagnifyingGlass", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(229.66f, 218.34f)
                    lineToRelative(-50.07f, -50.06f)
                    arcToRelative(88.11f, 88.11f, 0.0f, true, false, -11.31f, 11.31f)
                    lineToRelative(50.06f, 50.07f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.32f, -11.32f)
                    close()
                    moveTo(40.0f, 112.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, true, 72.0f, 72.0f)
                    arcTo(72.08f, 72.08f, 0.0f, false, true, 40.0f, 112.0f)
                    close()
                }
            }
            .build()
            return _magnifyingGlass!!
        }
    
    private var _magnifyingGlass: ImageVector? = null

    val ChatsCircle: ImageVector
        get() {
            if (_chatsCircle != null) {
                return _chatsCircle!!
            }
            _chatsCircle = Builder(name = "ChatsCircle", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(232.07f, 186.76f)
                    arcToRelative(80.0f, 80.0f, 0.0f, false, false, -62.5f, -114.17f)
                    arcTo(80.0f, 80.0f, 0.0f, true, false, 23.93f, 138.76f)
                    lineToRelative(-7.27f, 24.71f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 19.87f, 19.87f)
                    lineToRelative(24.71f, -7.27f)
                    arcToRelative(80.39f, 80.39f, 0.0f, false, false, 25.18f, 7.35f)
                    arcToRelative(80.0f, 80.0f, 0.0f, false, false, 108.34f, 40.65f)
                    lineToRelative(24.71f, 7.27f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 19.87f, -19.86f)
                    close()
                    moveTo(62.0f, 159.5f)
                    arcToRelative(8.28f, 8.28f, 0.0f, false, false, -2.26f, 0.32f)
                    lineTo(32.0f, 168.0f)
                    lineToRelative(8.17f, -27.76f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -0.63f, -6.0f)
                    arcToRelative(64.0f, 64.0f, 0.0f, true, true, 26.26f, 26.26f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 62.0f, 159.5f)
                    close()
                    moveTo(215.79f, 188.23f)
                    lineTo(224.0f, 216.0f)
                    lineToRelative(-27.76f, -8.17f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -6.0f, 0.63f)
                    arcToRelative(64.05f, 64.05f, 0.0f, false, true, -85.87f, -24.88f)
                    arcTo(79.93f, 79.93f, 0.0f, false, false, 174.7f, 89.71f)
                    arcToRelative(64.0f, 64.0f, 0.0f, false, true, 41.75f, 92.48f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 215.82f, 188.23f)
                    close()
                }
            }
            .build()
            return _chatsCircle!!
        }
    
    private var _chatsCircle: ImageVector? = null

    val Bell: ImageVector
        get() {
            if (_bell != null) {
                return _bell!!
            }
            _bell = Builder(name = "Bell", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(221.8f, 175.94f)
                    curveTo(216.25f, 166.38f, 208.0f, 139.33f, 208.0f, 104.0f)
                    arcToRelative(80.0f, 80.0f, 0.0f, true, false, -160.0f, 0.0f)
                    curveToRelative(0.0f, 35.34f, -8.26f, 62.38f, -13.81f, 71.94f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 48.0f, 200.0f)
                    horizontalLineTo(88.81f)
                    arcToRelative(40.0f, 40.0f, 0.0f, false, false, 78.38f, 0.0f)
                    horizontalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 13.8f, -24.06f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, -22.62f, -16.0f)
                    horizontalLineToRelative(45.24f)
                    arcTo(24.0f, 24.0f, 0.0f, false, true, 128.0f, 216.0f)
                    close()
                    moveTo(48.0f, 184.0f)
                    curveToRelative(7.7f, -13.24f, 16.0f, -43.92f, 16.0f, -80.0f)
                    arcToRelative(64.0f, 64.0f, 0.0f, true, true, 128.0f, 0.0f)
                    curveToRelative(0.0f, 36.05f, 8.28f, 66.73f, 16.0f, 80.0f)
                    close()
                }
            }
            .build()
            return _bell!!
        }
    
    private var _bell: ImageVector? = null

    val BellRinging: ImageVector
        get() {
            if (_bellRinging != null) {
                return _bellRinging!!
            }
            _bellRinging = Builder(name = "BellRinging", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 71.1f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -10.78f, -3.42f)
                    arcToRelative(94.13f, 94.13f, 0.0f, false, false, -33.46f, -36.91f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 8.54f, -13.54f)
                    arcToRelative(111.46f, 111.46f, 0.0f, false, true, 39.12f, 43.09f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 224.0f, 71.1f)
                    close()
                    moveTo(35.71f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.1f, -4.32f)
                    arcTo(94.13f, 94.13f, 0.0f, false, true, 76.27f, 30.77f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, -8.54f, -13.54f)
                    arcTo(111.46f, 111.46f, 0.0f, false, false, 28.61f, 60.32f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 35.71f, 72.0f)
                    close()
                    moveTo(221.81f, 175.94f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 208.0f, 200.0f)
                    lineTo(167.2f, 200.0f)
                    arcToRelative(40.0f, 40.0f, 0.0f, false, true, -78.4f, 0.0f)
                    lineTo(48.0f, 200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -13.79f, -24.06f)
                    curveTo(43.22f, 160.39f, 48.0f, 138.28f, 48.0f, 112.0f)
                    arcToRelative(80.0f, 80.0f, 0.0f, false, true, 160.0f, 0.0f)
                    curveTo(208.0f, 138.27f, 212.78f, 160.38f, 221.81f, 175.94f)
                    close()
                    moveTo(150.62f, 200.0f)
                    lineTo(105.38f, 200.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 45.24f, 0.0f)
                    close()
                    moveTo(208.0f, 184.0f)
                    curveToRelative(-10.64f, -18.27f, -16.0f, -42.49f, -16.0f, -72.0f)
                    arcToRelative(64.0f, 64.0f, 0.0f, false, false, -128.0f, 0.0f)
                    curveToRelative(0.0f, 29.52f, -5.38f, 53.74f, -16.0f, 72.0f)
                    close()
                }
            }
            .build()
            return _bellRinging!!
        }
    
    private var _bellRinging: ImageVector? = null

    val DotsNine: ImageVector
        get() {
            if (_dotsNine != null) {
                return _dotsNine!!
            }
            _dotsNine = Builder(name = "DotsNine", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(72.0f, 60.0f)
                    arcTo(12.0f, 12.0f, 0.0f, true, true, 60.0f, 48.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 72.0f, 60.0f)
                    close()
                    moveTo(128.0f, 48.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 48.0f)
                    close()
                    moveTo(196.0f, 72.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 196.0f, 72.0f)
                    close()
                    moveTo(60.0f, 116.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 60.0f, 116.0f)
                    close()
                    moveTo(128.0f, 116.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 116.0f)
                    close()
                    moveTo(196.0f, 116.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 196.0f, 116.0f)
                    close()
                    moveTo(60.0f, 184.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 60.0f, 184.0f)
                    close()
                    moveTo(128.0f, 184.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 184.0f)
                    close()
                    moveTo(196.0f, 184.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 196.0f, 184.0f)
                    close()
                }
            }
            .build()
            return _dotsNine!!
        }
    
    private var _dotsNine: ImageVector? = null

    val Gear: ImageVector
        get() {
            if (_gear != null) {
                return _gear!!
            }
            _gear = Builder(name = "Gear", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 80.0f)
                    arcToRelative(48.0f, 48.0f, 0.0f, true, false, 48.0f, 48.0f)
                    arcTo(48.05f, 48.05f, 0.0f, false, false, 128.0f, 80.0f)
                    close()
                    moveTo(128.0f, 160.0f)
                    arcToRelative(32.0f, 32.0f, 0.0f, true, true, 32.0f, -32.0f)
                    arcTo(32.0f, 32.0f, 0.0f, false, true, 128.0f, 160.0f)
                    close()
                    moveTo(216.0f, 130.16f)
                    quadToRelative(0.06f, -2.16f, 0.0f, -4.32f)
                    lineToRelative(14.92f, -18.64f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 1.48f, -7.06f)
                    arcToRelative(107.21f, 107.21f, 0.0f, false, false, -10.88f, -26.25f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -6.0f, -3.93f)
                    lineToRelative(-23.72f, -2.64f)
                    quadToRelative(-1.48f, -1.56f, -3.0f, -3.0f)
                    lineTo(186.0f, 40.54f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -3.94f, -6.0f)
                    arcToRelative(107.71f, 107.71f, 0.0f, false, false, -26.25f, -10.87f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -7.06f, 1.49f)
                    lineTo(130.16f, 40.0f)
                    quadTo(128.0f, 40.0f, 125.84f, 40.0f)
                    lineTo(107.2f, 25.11f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -7.06f, -1.48f)
                    arcTo(107.6f, 107.6f, 0.0f, false, false, 73.89f, 34.51f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -3.93f, 6.0f)
                    lineTo(67.32f, 64.27f)
                    quadToRelative(-1.56f, 1.49f, -3.0f, 3.0f)
                    lineTo(40.54f, 70.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -6.0f, 3.94f)
                    arcToRelative(107.71f, 107.71f, 0.0f, false, false, -10.87f, 26.25f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 1.49f, 7.06f)
                    lineTo(40.0f, 125.84f)
                    quadTo(40.0f, 128.0f, 40.0f, 130.16f)
                    lineTo(25.11f, 148.8f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -1.48f, 7.06f)
                    arcToRelative(107.21f, 107.21f, 0.0f, false, false, 10.88f, 26.25f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 6.0f, 3.93f)
                    lineToRelative(23.72f, 2.64f)
                    quadToRelative(1.49f, 1.56f, 3.0f, 3.0f)
                    lineTo(70.0f, 215.46f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 3.94f, 6.0f)
                    arcToRelative(107.71f, 107.71f, 0.0f, false, false, 26.25f, 10.87f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.06f, -1.49f)
                    lineTo(125.84f, 216.0f)
                    quadToRelative(2.16f, 0.06f, 4.32f, 0.0f)
                    lineToRelative(18.64f, 14.92f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.06f, 1.48f)
                    arcToRelative(107.21f, 107.21f, 0.0f, false, false, 26.25f, -10.88f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 3.93f, -6.0f)
                    lineToRelative(2.64f, -23.72f)
                    quadToRelative(1.56f, -1.48f, 3.0f, -3.0f)
                    lineTo(215.46f, 186.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 6.0f, -3.94f)
                    arcToRelative(107.71f, 107.71f, 0.0f, false, false, 10.87f, -26.25f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -1.49f, -7.06f)
                    close()
                    moveTo(199.9f, 123.66f)
                    arcToRelative(73.93f, 73.93f, 0.0f, false, true, 0.0f, 8.68f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 1.74f, 5.48f)
                    lineToRelative(14.19f, 17.73f)
                    arcToRelative(91.57f, 91.57f, 0.0f, false, true, -6.23f, 15.0f)
                    lineTo(187.0f, 173.11f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -5.1f, 2.64f)
                    arcToRelative(74.11f, 74.11f, 0.0f, false, true, -6.14f, 6.14f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -2.64f, 5.1f)
                    lineToRelative(-2.51f, 22.58f)
                    arcToRelative(91.32f, 91.32f, 0.0f, false, true, -15.0f, 6.23f)
                    lineToRelative(-17.74f, -14.19f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -5.0f, -1.75f)
                    horizontalLineToRelative(-0.48f)
                    arcToRelative(73.93f, 73.93f, 0.0f, false, true, -8.68f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -5.48f, 1.74f)
                    lineTo(100.45f, 215.8f)
                    arcToRelative(91.57f, 91.57f, 0.0f, false, true, -15.0f, -6.23f)
                    lineTo(82.89f, 187.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -2.64f, -5.1f)
                    arcToRelative(74.11f, 74.11f, 0.0f, false, true, -6.14f, -6.14f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -5.1f, -2.64f)
                    lineTo(46.43f, 170.6f)
                    arcToRelative(91.32f, 91.32f, 0.0f, false, true, -6.23f, -15.0f)
                    lineToRelative(14.19f, -17.74f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 1.74f, -5.48f)
                    arcToRelative(73.93f, 73.93f, 0.0f, false, true, 0.0f, -8.68f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -1.74f, -5.48f)
                    lineTo(40.2f, 100.45f)
                    arcToRelative(91.57f, 91.57f, 0.0f, false, true, 6.23f, -15.0f)
                    lineTo(69.0f, 82.89f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.1f, -2.64f)
                    arcToRelative(74.11f, 74.11f, 0.0f, false, true, 6.14f, -6.14f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 82.89f, 69.0f)
                    lineTo(85.4f, 46.43f)
                    arcToRelative(91.32f, 91.32f, 0.0f, false, true, 15.0f, -6.23f)
                    lineToRelative(17.74f, 14.19f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.48f, 1.74f)
                    arcToRelative(73.93f, 73.93f, 0.0f, false, true, 8.68f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.48f, -1.74f)
                    lineTo(155.55f, 40.2f)
                    arcToRelative(91.57f, 91.57f, 0.0f, false, true, 15.0f, 6.23f)
                    lineTo(173.11f, 69.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 2.64f, 5.1f)
                    arcToRelative(74.11f, 74.11f, 0.0f, false, true, 6.14f, 6.14f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.1f, 2.64f)
                    lineToRelative(22.58f, 2.51f)
                    arcToRelative(91.32f, 91.32f, 0.0f, false, true, 6.23f, 15.0f)
                    lineToRelative(-14.19f, 17.74f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 199.87f, 123.66f)
                    close()
                }
            }
            .build()
            return _gear!!
        }
    
    private var _gear: ImageVector? = null

    val Compass: ImageVector
        get() {
            if (_compass != null) {
                return _compass!!
            }
            _compass = Builder(name = "Compass", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 232.0f, 128.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, false, 128.0f, 24.0f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, true, true, 88.0f, -88.0f)
                    arcTo(88.1f, 88.1f, 0.0f, false, true, 128.0f, 216.0f)
                    close()
                    moveTo(172.42f, 72.84f)
                    lineToRelative(-64.0f, 32.0f)
                    arcToRelative(8.05f, 8.05f, 0.0f, false, false, -3.58f, 3.58f)
                    lineToRelative(-32.0f, 64.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 80.0f, 184.0f)
                    arcToRelative(8.1f, 8.1f, 0.0f, false, false, 3.58f, -0.84f)
                    lineToRelative(64.0f, -32.0f)
                    arcToRelative(8.05f, 8.05f, 0.0f, false, false, 3.58f, -3.58f)
                    lineToRelative(32.0f, -64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -10.74f, -10.74f)
                    close()
                    moveTo(138.0f, 138.0f)
                    lineTo(97.89f, 158.11f)
                    lineTo(118.0f, 118.0f)
                    lineToRelative(40.15f, -20.07f)
                    close()
                }
            }
            .build()
            return _compass!!
        }
    
    private var _compass: ImageVector? = null

    val ChalkboardTeacher: ImageVector
        get() {
            if (_chalkboardTeacher != null) {
                return _chalkboardTeacher!!
            }
            _chalkboardTeacher = Builder(name = "ChalkboardTeacher", defaultWidth = 24.0.dp,
                    defaultHeight = 24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(216.0f, 40.0f)
                    lineTo(40.0f, 40.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 24.0f, 56.0f)
                    lineTo(24.0f, 200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(53.39f, 216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.23f, -4.57f)
                    arcToRelative(48.0f, 48.0f, 0.0f, false, true, 86.76f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.23f, 4.57f)
                    lineTo(216.0f, 216.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(232.0f, 56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 216.0f, 40.0f)
                    close()
                    moveTo(80.0f, 144.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, true, true, 24.0f, 24.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, true, 80.0f, 144.0f)
                    close()
                    moveTo(216.0f, 200.0f)
                    lineTo(159.43f, 200.0f)
                    arcToRelative(64.39f, 64.39f, 0.0f, false, false, -28.83f, -26.16f)
                    arcToRelative(40.0f, 40.0f, 0.0f, true, false, -53.2f, 0.0f)
                    arcTo(64.39f, 64.39f, 0.0f, false, false, 48.57f, 200.0f)
                    lineTo(40.0f, 200.0f)
                    lineTo(40.0f, 56.0f)
                    lineTo(216.0f, 56.0f)
                    close()
                    moveTo(56.0f, 96.0f)
                    lineTo(56.0f, 80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    lineTo(192.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, 8.0f)
                    verticalLineToRelative(96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(176.0f, 184.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(8.0f)
                    lineTo(184.0f, 88.0f)
                    lineTo(72.0f, 88.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _chalkboardTeacher!!
        }
    
    private var _chalkboardTeacher: ImageVector? = null

    val Lightbulb: ImageVector
        get() {
            if (_lightbulb != null) {
                return _lightbulb!!
            }
            _lightbulb = Builder(name = "Lightbulb", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(176.0f, 232.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(88.0f, 240.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 176.0f, 232.0f)
                    close()
                    moveTo(216.0f, 104.0f)
                    arcToRelative(87.55f, 87.55f, 0.0f, false, true, -33.64f, 69.21f)
                    arcTo(16.24f, 16.24f, 0.0f, false, false, 176.0f, 186.0f)
                    verticalLineToRelative(6.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, 16.0f)
                    lineTo(96.0f, 208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, -16.0f)
                    verticalLineToRelative(-6.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -6.23f, -12.66f)
                    arcTo(87.59f, 87.59f, 0.0f, false, true, 40.0f, 104.49f)
                    curveTo(39.74f, 56.83f, 78.26f, 17.14f, 125.88f, 16.0f)
                    arcTo(88.0f, 88.0f, 0.0f, false, true, 216.0f, 104.0f)
                    close()
                    moveTo(200.0f, 104.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, false, false, -73.74f, -72.0f)
                    curveToRelative(-39.0f, 0.92f, -70.47f, 33.39f, -70.26f, 72.39f)
                    arcToRelative(71.65f, 71.65f, 0.0f, false, false, 27.64f, 56.3f)
                    arcTo(32.0f, 32.0f, 0.0f, false, true, 96.0f, 186.0f)
                    verticalLineToRelative(6.0f)
                    horizontalLineToRelative(64.0f)
                    verticalLineToRelative(-6.0f)
                    arcToRelative(32.15f, 32.15f, 0.0f, false, true, 12.47f, -25.35f)
                    arcTo(71.65f, 71.65f, 0.0f, false, false, 200.0f, 104.0f)
                    close()
                    moveTo(183.89f, 94.66f)
                    arcToRelative(57.6f, 57.6f, 0.0f, false, false, -46.56f, -46.55f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -2.66f, 15.78f)
                    curveToRelative(16.57f, 2.79f, 30.63f, 16.85f, 33.44f, 33.45f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 176.0f, 104.0f)
                    arcToRelative(9.0f, 9.0f, 0.0f, false, false, 1.35f, -0.11f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 183.89f, 94.66f)
                    close()
                }
            }
            .build()
            return _lightbulb!!
        }
    
    private var _lightbulb: ImageVector? = null

    val Buildings: ImageVector
        get() {
            if (_buildings != null) {
                return _buildings!!
            }
            _buildings = Builder(name = "Buildings", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(240.0f, 208.0f)
                    lineTo(224.0f, 208.0f)
                    lineTo(224.0f, 96.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -16.0f, -16.0f)
                    lineTo(144.0f, 80.0f)
                    lineTo(144.0f, 32.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -24.88f, -13.32f)
                    lineTo(39.12f, 72.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 32.0f, 85.34f)
                    lineTo(32.0f, 208.0f)
                    lineTo(16.0f, 208.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    lineTo(240.0f, 224.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                    moveTo(208.0f, 96.0f)
                    lineTo(208.0f, 208.0f)
                    lineTo(144.0f, 208.0f)
                    lineTo(144.0f, 96.0f)
                    close()
                    moveTo(48.0f, 85.34f)
                    lineTo(128.0f, 32.0f)
                    lineTo(128.0f, 208.0f)
                    lineTo(48.0f, 208.0f)
                    close()
                    moveTo(112.0f, 112.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(96.0f, 112.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 16.0f, 0.0f)
                    close()
                    moveTo(80.0f, 112.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(64.0f, 112.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 16.0f, 0.0f)
                    close()
                    moveTo(80.0f, 168.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(64.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(112.0f, 168.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(96.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _buildings!!
        }
    
    private var _buildings: ImageVector? = null

    val Coins: ImageVector
        get() {
            if (_coins != null) {
                return _coins!!
            }
            _coins = Builder(name = "Coins", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(184.0f, 89.57f)
                    lineTo(184.0f, 84.0f)
                    curveToRelative(0.0f, -25.08f, -37.83f, -44.0f, -88.0f, -44.0f)
                    reflectiveCurveTo(8.0f, 58.92f, 8.0f, 84.0f)
                    verticalLineToRelative(40.0f)
                    curveToRelative(0.0f, 20.89f, 26.25f, 37.49f, 64.0f, 42.46f)
                    lineTo(72.0f, 172.0f)
                    curveToRelative(0.0f, 25.08f, 37.83f, 44.0f, 88.0f, 44.0f)
                    reflectiveCurveToRelative(88.0f, -18.92f, 88.0f, -44.0f)
                    lineTo(248.0f, 132.0f)
                    curveTo(248.0f, 111.3f, 222.58f, 94.68f, 184.0f, 89.57f)
                    close()
                    moveTo(232.0f, 132.0f)
                    curveToRelative(0.0f, 13.22f, -30.79f, 28.0f, -72.0f, 28.0f)
                    curveToRelative(-3.73f, 0.0f, -7.43f, -0.13f, -11.08f, -0.37f)
                    curveTo(170.49f, 151.77f, 184.0f, 139.0f, 184.0f, 124.0f)
                    lineTo(184.0f, 105.74f)
                    curveTo(213.87f, 110.19f, 232.0f, 122.27f, 232.0f, 132.0f)
                    close()
                    moveTo(72.0f, 150.25f)
                    lineTo(72.0f, 126.46f)
                    arcTo(183.74f, 183.74f, 0.0f, false, false, 96.0f, 128.0f)
                    arcToRelative(183.74f, 183.74f, 0.0f, false, false, 24.0f, -1.54f)
                    verticalLineToRelative(23.79f)
                    arcTo(163.0f, 163.0f, 0.0f, false, true, 96.0f, 152.0f)
                    arcTo(163.0f, 163.0f, 0.0f, false, true, 72.0f, 150.25f)
                    close()
                    moveTo(168.0f, 109.93f)
                    lineTo(168.0f, 124.0f)
                    curveToRelative(0.0f, 8.39f, -12.41f, 17.4f, -32.0f, 22.87f)
                    lineTo(136.0f, 123.5f)
                    curveTo(148.91f, 120.37f, 159.84f, 115.71f, 168.0f, 109.93f)
                    close()
                    moveTo(96.0f, 56.0f)
                    curveToRelative(41.21f, 0.0f, 72.0f, 14.78f, 72.0f, 28.0f)
                    reflectiveCurveToRelative(-30.79f, 28.0f, -72.0f, 28.0f)
                    reflectiveCurveTo(24.0f, 97.22f, 24.0f, 84.0f)
                    reflectiveCurveTo(54.79f, 56.0f, 96.0f, 56.0f)
                    close()
                    moveTo(24.0f, 124.0f)
                    lineTo(24.0f, 109.93f)
                    curveToRelative(8.16f, 5.78f, 19.09f, 10.44f, 32.0f, 13.57f)
                    verticalLineToRelative(23.37f)
                    curveTo(36.41f, 141.4f, 24.0f, 132.39f, 24.0f, 124.0f)
                    close()
                    moveTo(88.0f, 172.0f)
                    verticalLineToRelative(-4.17f)
                    curveToRelative(2.63f, 0.1f, 5.29f, 0.17f, 8.0f, 0.17f)
                    curveToRelative(3.88f, 0.0f, 7.67f, -0.13f, 11.39f, -0.35f)
                    arcTo(121.92f, 121.92f, 0.0f, false, false, 120.0f, 171.41f)
                    verticalLineToRelative(23.46f)
                    curveTo(100.41f, 189.4f, 88.0f, 180.39f, 88.0f, 172.0f)
                    close()
                    moveTo(136.0f, 198.25f)
                    lineTo(136.0f, 174.4f)
                    arcToRelative(179.48f, 179.48f, 0.0f, false, false, 24.0f, 1.6f)
                    arcToRelative(183.74f, 183.74f, 0.0f, false, false, 24.0f, -1.54f)
                    verticalLineToRelative(23.79f)
                    arcToRelative(165.45f, 165.45f, 0.0f, false, true, -48.0f, 0.0f)
                    close()
                    moveTo(200.0f, 194.87f)
                    lineTo(200.0f, 171.5f)
                    curveToRelative(12.91f, -3.13f, 23.84f, -7.79f, 32.0f, -13.57f)
                    lineTo(232.0f, 172.0f)
                    curveTo(232.0f, 180.39f, 219.59f, 189.4f, 200.0f, 194.87f)
                    close()
                }
            }
            .build()
            return _coins!!
        }
    
    private var _coins: ImageVector? = null

    val Headphones: ImageVector
        get() {
            if (_headphones != null) {
                return _headphones!!
            }
            _headphones = Builder(name = "Headphones", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(201.89f, 54.66f)
                    arcTo(103.43f, 103.43f, 0.0f, false, false, 128.79f, 24.0f)
                    lineTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, false, false, 24.0f, 128.0f)
                    verticalLineToRelative(56.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, 24.0f)
                    lineTo(64.0f, 208.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, -24.0f)
                    lineTo(88.0f, 144.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -24.0f, -24.0f)
                    lineTo(40.36f, 120.0f)
                    arcTo(88.0f, 88.0f, 0.0f, false, true, 128.0f, 40.0f)
                    horizontalLineToRelative(0.67f)
                    arcToRelative(87.71f, 87.71f, 0.0f, false, true, 87.0f, 80.0f)
                    lineTo(192.0f, 120.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -24.0f, 24.0f)
                    verticalLineToRelative(40.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, 24.0f)
                    horizontalLineToRelative(16.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, -24.0f)
                    lineTo(232.0f, 128.0f)
                    arcTo(103.41f, 103.41f, 0.0f, false, false, 201.89f, 54.66f)
                    close()
                    moveTo(64.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, 8.0f)
                    verticalLineToRelative(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(48.0f, 192.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    lineTo(40.0f, 136.0f)
                    close()
                    moveTo(216.0f, 184.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(192.0f, 192.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    lineTo(184.0f, 144.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    horizontalLineToRelative(24.0f)
                    close()
                }
            }
            .build()
            return _headphones!!
        }
    
    private var _headphones: ImageVector? = null

    val Sparkle: ImageVector
        get() {
            if (_sparkle != null) {
                return _sparkle!!
            }
            _sparkle = Builder(name = "Sparkle", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(197.58f, 129.06f)
                    lineTo(146.0f, 110.0f)
                    lineToRelative(-19.0f, -51.62f)
                    arcToRelative(15.92f, 15.92f, 0.0f, false, false, -29.88f, 0.0f)
                    lineTo(78.0f, 110.0f)
                    lineToRelative(-51.62f, 19.0f)
                    arcToRelative(15.92f, 15.92f, 0.0f, false, false, 0.0f, 29.88f)
                    lineTo(78.0f, 178.0f)
                    lineToRelative(19.0f, 51.62f)
                    arcToRelative(15.92f, 15.92f, 0.0f, false, false, 29.88f, 0.0f)
                    lineTo(146.0f, 178.0f)
                    lineToRelative(51.62f, -19.0f)
                    arcToRelative(15.92f, 15.92f, 0.0f, false, false, 0.0f, -29.88f)
                    close()
                    moveTo(137.0f, 164.22f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -4.74f, 4.74f)
                    lineTo(112.0f, 223.85f)
                    lineTo(91.78f, 169.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 87.0f, 164.22f)
                    lineTo(32.15f, 144.0f)
                    lineTo(87.0f, 123.78f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 91.78f, 119.0f)
                    lineTo(112.0f, 64.15f)
                    lineTo(132.22f, 119.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 4.74f, 4.74f)
                    lineTo(191.85f, 144.0f)
                    close()
                    moveTo(144.0f, 40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    horizontalLineToRelative(16.0f)
                    verticalLineTo(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineTo(32.0f)
                    horizontalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 16.0f)
                    horizontalLineTo(184.0f)
                    verticalLineTo(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(48.0f)
                    horizontalLineTo(152.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 144.0f, 40.0f)
                    close()
                    moveTo(248.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    horizontalLineToRelative(-8.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(96.0f)
                    horizontalLineToRelative(-8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(8.0f)
                    verticalLineTo(72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(8.0f)
                    horizontalLineToRelative(8.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 248.0f, 88.0f)
                    close()
                }
            }
            .build()
            return _sparkle!!
        }
    
    private var _sparkle: ImageVector? = null

    val MoonStars: ImageVector
        get() {
            if (_moonStars != null) return _moonStars!!
            _moonStars = Builder(name = "MoonStars", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(240.0f, 96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    horizontalLineTo(224.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(104.0f)
                    horizontalLineTo(200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(8.0f)
                    verticalLineTo(80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(8.0f)
                    horizontalLineToRelative(8.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 240.0f, 96.0f)
                    close()
                    moveTo(144.0f, 56.0f)
                    horizontalLineToRelative(8.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    verticalLineTo(56.0f)
                    horizontalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    horizontalLineToRelative(-8.0f)
                    verticalLineTo(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(8.0f)
                    horizontalLineToRelative(-8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    close()
                    moveToRelative(72.77f, 97.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 1.43f, 8.47f)
                    arcTo(100.0f, 100.0f, 0.0f, true, true, 94.51f, 37.8f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 10.45f, 9.48f)
                    arcTo(84.07f, 84.07f, 0.0f, false, false, 209.0f, 151.52f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 216.77f, 153.0f)
                    close()
                    moveTo(190.82f, 169.07f)
                    arcTo(100.14f, 100.14f, 0.0f, false, true, 86.93f, 65.18f)
                    arcTo(84.0f, 84.0f, 0.0f, true, false, 190.82f, 169.07f)
                    close()
                }
            }
            .build()
            return _moonStars!!
        }

    private var _moonStars: ImageVector? = null

    val Baby: ImageVector
        get() {
            if (_baby != null) {
                return _baby!!
            }
            _baby = Builder(name = "Baby", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(92.0f, 140.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, 12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 92.0f, 140.0f)
                    close()
                    moveTo(164.0f, 116.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 164.0f, 116.0f)
                    close()
                    moveTo(151.73f, 161.23f)
                    arcToRelative(45.0f, 45.0f, 0.0f, false, true, -47.46f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.54f, 13.54f)
                    arcToRelative(61.0f, 61.0f, 0.0f, false, false, 64.54f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.54f, -13.54f)
                    close()
                    moveTo(232.0f, 128.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, true, 128.0f, 24.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, true, 232.0f, 128.0f)
                    close()
                    moveTo(216.0f, 128.0f)
                    arcToRelative(88.11f, 88.11f, 0.0f, false, false, -84.09f, -87.91f)
                    curveTo(120.32f, 56.38f, 120.0f, 71.88f, 120.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, -48.0f, 0.0f)
                    curveToRelative(0.0f, -0.73f, 0.13f, -14.3f, 8.46f, -30.63f)
                    arcTo(88.0f, 88.0f, 0.0f, true, false, 216.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _baby!!
        }
    
    private var _baby: ImageVector? = null

    val Briefcase: ImageVector
        get() {
            if (_briefcase != null) {
                return _briefcase!!
            }
            _briefcase = Builder(name = "Briefcase", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(216.0f, 56.0f)
                    lineTo(176.0f, 56.0f)
                    lineTo(176.0f, 48.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -24.0f, -24.0f)
                    lineTo(104.0f, 24.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 80.0f, 48.0f)
                    verticalLineToRelative(8.0f)
                    lineTo(40.0f, 56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 24.0f, 72.0f)
                    lineTo(24.0f, 200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(216.0f, 216.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(232.0f, 72.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 216.0f, 56.0f)
                    close()
                    moveTo(96.0f, 48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    horizontalLineToRelative(48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, 8.0f)
                    verticalLineToRelative(8.0f)
                    lineTo(96.0f, 56.0f)
                    close()
                    moveTo(216.0f, 72.0f)
                    verticalLineToRelative(41.61f)
                    arcTo(184.0f, 184.0f, 0.0f, false, true, 128.0f, 136.0f)
                    arcToRelative(184.07f, 184.07f, 0.0f, false, true, -88.0f, -22.38f)
                    lineTo(40.0f, 72.0f)
                    close()
                    moveTo(216.0f, 200.0f)
                    lineTo(40.0f, 200.0f)
                    lineTo(40.0f, 131.64f)
                    arcTo(200.19f, 200.19f, 0.0f, false, false, 128.0f, 152.0f)
                    arcToRelative(200.25f, 200.25f, 0.0f, false, false, 88.0f, -20.37f)
                    lineTo(216.0f, 200.0f)
                    close()
                    moveTo(104.0f, 112.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    horizontalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 16.0f)
                    lineTo(112.0f, 120.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 104.0f, 112.0f)
                    close()
                }
            }
            .build()
            return _briefcase!!
        }
    
    private var _briefcase: ImageVector? = null

    val GraduationCap: ImageVector
        get() {
            if (_graduationCap != null) {
                return _graduationCap!!
            }
            _graduationCap = Builder(name = "GraduationCap", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(251.76f, 88.94f)
                    lineToRelative(-120.0f, -64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -7.52f, 0.0f)
                    lineToRelative(-120.0f, 64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 14.12f)
                    lineTo(32.0f, 117.87f)
                    verticalLineToRelative(48.42f)
                    arcToRelative(15.91f, 15.91f, 0.0f, false, false, 4.06f, 10.65f)
                    curveTo(49.16f, 191.53f, 78.51f, 216.0f, 128.0f, 216.0f)
                    arcToRelative(130.0f, 130.0f, 0.0f, false, false, 48.0f, -8.76f)
                    lineTo(176.0f, 240.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(192.0f, 199.51f)
                    arcToRelative(115.63f, 115.63f, 0.0f, false, false, 27.94f, -22.57f)
                    arcTo(15.91f, 15.91f, 0.0f, false, false, 224.0f, 166.29f)
                    lineTo(224.0f, 117.87f)
                    lineToRelative(27.76f, -14.81f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -14.12f)
                    close()
                    moveTo(128.0f, 200.0f)
                    curveToRelative(-43.27f, 0.0f, -68.72f, -21.14f, -80.0f, -33.71f)
                    lineTo(48.0f, 126.4f)
                    lineToRelative(76.24f, 40.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.52f, 0.0f)
                    lineTo(176.0f, 143.47f)
                    verticalLineToRelative(46.34f)
                    curveTo(163.4f, 195.69f, 147.52f, 200.0f, 128.0f, 200.0f)
                    close()
                    moveTo(208.0f, 166.25f)
                    arcToRelative(97.83f, 97.83f, 0.0f, false, true, -16.0f, 14.25f)
                    lineTo(192.0f, 134.93f)
                    lineToRelative(16.0f, -8.53f)
                    close()
                    moveTo(188.0f, 118.94f)
                    lineToRelative(-0.22f, -0.13f)
                    lineToRelative(-56.0f, -29.87f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -7.52f, 14.12f)
                    lineTo(171.0f, 128.0f)
                    lineToRelative(-43.0f, 22.93f)
                    lineTo(25.0f, 96.0f)
                    lineTo(128.0f, 41.07f)
                    lineTo(231.0f, 96.0f)
                    close()
                }
            }
            .build()
            return _graduationCap!!
        }
    
    private var _graduationCap: ImageVector? = null

    val BookmarkSimple: ImageVector
        get() {
            if (_bookmarkSimple != null) {
                return _bookmarkSimple!!
            }
            _bookmarkSimple = Builder(name = "BookmarkSimple", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(184.0f, 32.0f)
                    lineTo(72.0f, 32.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 56.0f, 48.0f)
                    lineTo(56.0f, 224.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 12.24f, 6.78f)
                    lineTo(128.0f, 193.43f)
                    lineToRelative(59.77f, 37.35f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 200.0f, 224.0f)
                    lineTo(200.0f, 48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 184.0f, 32.0f)
                    close()
                    moveTo(184.0f, 209.57f)
                    lineTo(132.23f, 177.22f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.48f, 0.0f)
                    lineTo(72.0f, 209.57f)
                    lineTo(72.0f, 48.0f)
                    lineTo(184.0f, 48.0f)
                    close()
                }
            }
            .build()
            return _bookmarkSimple!!
        }
    
    private var _bookmarkSimple: ImageVector? = null

    val ShieldCheck: ImageVector
        get() {
            if (_shieldCheck != null) {
                return _shieldCheck!!
            }
            _shieldCheck = Builder(name = "ShieldCheck", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 40.0f)
                    lineTo(48.0f, 40.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 32.0f, 56.0f)
                    verticalLineToRelative(56.0f)
                    curveToRelative(0.0f, 52.72f, 25.52f, 84.67f, 46.93f, 102.19f)
                    curveToRelative(23.06f, 18.86f, 46.0f, 25.26f, 47.0f, 25.53f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 4.2f, 0.0f)
                    curveToRelative(1.0f, -0.27f, 23.91f, -6.67f, 47.0f, -25.53f)
                    curveTo(198.48f, 196.67f, 224.0f, 164.72f, 224.0f, 112.0f)
                    lineTo(224.0f, 56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 208.0f, 40.0f)
                    close()
                    moveTo(208.0f, 112.0f)
                    curveToRelative(0.0f, 37.07f, -13.66f, 67.16f, -40.6f, 89.42f)
                    arcTo(129.3f, 129.3f, 0.0f, false, true, 128.0f, 223.62f)
                    arcToRelative(128.25f, 128.25f, 0.0f, false, true, -38.92f, -21.81f)
                    curveTo(61.82f, 179.51f, 48.0f, 149.3f, 48.0f, 112.0f)
                    lineToRelative(0.0f, -56.0f)
                    lineToRelative(160.0f, 0.0f)
                    close()
                    moveTo(82.34f, 141.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, -11.32f)
                    lineTo(112.0f, 148.69f)
                    lineToRelative(50.34f, -50.35f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, 11.32f)
                    lineToRelative(-56.0f, 56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 0.0f)
                    close()
                }
            }
            .build()
            return _shieldCheck!!
        }
    
    private var _shieldCheck: ImageVector? = null

    val EnvelopeSimple: ImageVector
        get() {
            if (_envelopeSimple != null) {
                return _envelopeSimple!!
            }
            _envelopeSimple = Builder(name = "EnvelopeSimple", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 48.0f)
                    horizontalLineTo(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineTo(192.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    horizontalLineTo(216.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    verticalLineTo(56.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 224.0f, 48.0f)
                    close()
                    moveTo(203.43f, 64.0f)
                    lineTo(128.0f, 133.15f)
                    lineTo(52.57f, 64.0f)
                    close()
                    moveTo(216.0f, 192.0f)
                    horizontalLineTo(40.0f)
                    verticalLineTo(74.19f)
                    lineToRelative(82.59f, 75.71f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 10.82f, 0.0f)
                    lineTo(216.0f, 74.19f)
                    verticalLineTo(192.0f)
                    close()
                }
            }
            .build()
            return _envelopeSimple!!
        }
    
    private var _envelopeSimple: ImageVector? = null

    val Sun: ImageVector
        get() {
            if (_sun != null) {
                return _sun!!
            }
            _sun = Builder(name = "Sun", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp, viewportWidth
                    = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(120.0f, 40.0f)
                    lineTo(120.0f, 16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    lineTo(136.0f, 40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    close()
                    moveTo(192.0f, 128.0f)
                    arcToRelative(64.0f, 64.0f, 0.0f, true, true, -64.0f, -64.0f)
                    arcTo(64.07f, 64.07f, 0.0f, false, true, 192.0f, 128.0f)
                    close()
                    moveTo(176.0f, 128.0f)
                    arcToRelative(48.0f, 48.0f, 0.0f, true, false, -48.0f, 48.0f)
                    arcTo(48.05f, 48.05f, 0.0f, false, false, 176.0f, 128.0f)
                    close()
                    moveTo(58.34f, 69.66f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 69.66f, 58.34f)
                    lineToRelative(-16.0f, -16.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 42.34f, 53.66f)
                    close()
                    moveTo(58.34f, 186.34f)
                    lineTo(42.34f, 202.34f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.32f, 11.32f)
                    lineToRelative(16.0f, -16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, -11.32f)
                    close()
                    moveTo(192.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.66f, -2.34f)
                    lineToRelative(16.0f, -16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, -11.32f)
                    lineToRelative(-16.0f, 16.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 192.0f, 72.0f)
                    close()
                    moveTo(197.66f, 186.34f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, 11.32f)
                    lineToRelative(16.0f, 16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.32f, -11.32f)
                    close()
                    moveTo(48.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    lineTo(16.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    lineTo(40.0f, 136.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 48.0f, 128.0f)
                    close()
                    moveTo(128.0f, 208.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(136.0f, 216.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 128.0f, 208.0f)
                    close()
                    moveTo(240.0f, 120.0f)
                    lineTo(216.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                }
            }
            .build()
            return _sun!!
        }
    
    private var _sun: ImageVector? = null

    val Heart: ImageVector
        get() {
            if (_heart != null) {
                return _heart!!
            }
            _heart = Builder(name = "Heart", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(178.0f, 40.0f)
                    curveToRelative(-20.65f, 0.0f, -38.73f, 8.88f, -50.0f, 23.89f)
                    curveTo(116.73f, 48.88f, 98.65f, 40.0f, 78.0f, 40.0f)
                    arcToRelative(62.07f, 62.07f, 0.0f, false, false, -62.0f, 62.0f)
                    curveToRelative(0.0f, 70.0f, 103.79f, 126.66f, 108.21f, 129.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 7.58f, 0.0f)
                    curveTo(136.21f, 228.66f, 240.0f, 172.0f, 240.0f, 102.0f)
                    arcTo(62.07f, 62.07f, 0.0f, false, false, 178.0f, 40.0f)
                    close()
                    moveTo(128.0f, 214.8f)
                    curveTo(109.74f, 204.16f, 32.0f, 155.69f, 32.0f, 102.0f)
                    arcTo(46.06f, 46.06f, 0.0f, false, true, 78.0f, 56.0f)
                    curveToRelative(19.45f, 0.0f, 35.78f, 10.36f, 42.6f, 27.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 14.8f, 0.0f)
                    curveToRelative(6.82f, -16.67f, 23.15f, -27.0f, 42.6f, -27.0f)
                    arcToRelative(46.06f, 46.06f, 0.0f, false, true, 46.0f, 46.0f)
                    curveTo(224.0f, 155.61f, 146.24f, 204.15f, 128.0f, 214.8f)
                    close()
                }
            }
            .build()
            return _heart!!
        }
    
    private var _heart: ImageVector? = null

    val ChatCircle: ImageVector
        get() {
            if (_chatCircle != null) {
                return _chatCircle!!
            }
            _chatCircle = Builder(name = "ChatCircle", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, false, false, 36.18f, 176.88f)
                    lineTo(24.83f, 210.93f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 20.24f, 20.24f)
                    lineToRelative(34.05f, -11.35f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 128.0f, 24.0f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(87.87f, 87.87f, 0.0f, false, true, -44.06f, -11.81f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -6.54f, -0.67f)
                    lineTo(40.0f, 216.0f)
                    lineTo(52.47f, 178.6f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -0.66f, -6.54f)
                    arcTo(88.0f, 88.0f, 0.0f, true, true, 128.0f, 216.0f)
                    close()
                }
            }
            .build()
            return _chatCircle!!
        }
    
    private var _chatCircle: ImageVector? = null

    val Star: ImageVector
        get() {
            if (_star != null) {
                return _star!!
            }
            _star = Builder(name = "Star", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(239.18f, 97.26f)
                    arcTo(16.38f, 16.38f, 0.0f, false, false, 224.92f, 86.0f)
                    lineToRelative(-59.0f, -4.76f)
                    lineTo(143.14f, 26.15f)
                    arcToRelative(16.36f, 16.36f, 0.0f, false, false, -30.27f, 0.0f)
                    lineTo(90.11f, 81.23f)
                    lineTo(31.08f, 86.0f)
                    arcToRelative(16.46f, 16.46f, 0.0f, false, false, -9.37f, 28.86f)
                    lineToRelative(45.0f, 38.83f)
                    lineTo(53.0f, 211.75f)
                    arcToRelative(16.38f, 16.38f, 0.0f, false, false, 24.5f, 17.82f)
                    lineTo(128.0f, 198.49f)
                    lineToRelative(50.53f, 31.08f)
                    arcTo(16.4f, 16.4f, 0.0f, false, false, 203.0f, 211.75f)
                    lineToRelative(-13.76f, -58.07f)
                    lineToRelative(45.0f, -38.83f)
                    arcTo(16.43f, 16.43f, 0.0f, false, false, 239.18f, 97.26f)
                    close()
                    moveTo(223.84f, 102.73f)
                    lineTo(175.14f, 144.73f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -2.56f, 7.91f)
                    lineToRelative(14.88f, 62.8f)
                    arcToRelative(0.37f, 0.37f, 0.0f, false, true, -0.17f, 0.48f)
                    curveToRelative(-0.18f, 0.14f, -0.23f, 0.11f, -0.38f, 0.0f)
                    lineToRelative(-54.72f, -33.65f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.38f, 0.0f)
                    lineTo(69.09f, 215.94f)
                    curveToRelative(-0.15f, 0.09f, -0.19f, 0.12f, -0.38f, 0.0f)
                    arcToRelative(0.37f, 0.37f, 0.0f, false, true, -0.17f, -0.48f)
                    lineToRelative(14.88f, -62.8f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -2.56f, -7.91f)
                    lineToRelative(-48.7f, -42.0f)
                    curveToRelative(-0.12f, -0.1f, -0.23f, -0.19f, -0.13f, -0.5f)
                    reflectiveCurveToRelative(0.18f, -0.27f, 0.33f, -0.29f)
                    lineToRelative(63.92f, -5.16f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 103.0f, 91.86f)
                    lineToRelative(24.62f, -59.61f)
                    curveToRelative(0.08f, -0.17f, 0.11f, -0.25f, 0.35f, -0.25f)
                    reflectiveCurveToRelative(0.27f, 0.08f, 0.35f, 0.25f)
                    lineTo(153.0f, 91.86f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 6.75f, 4.92f)
                    lineToRelative(63.92f, 5.16f)
                    curveToRelative(0.15f, 0.0f, 0.24f, 0.0f, 0.33f, 0.29f)
                    reflectiveCurveTo(224.0f, 102.63f, 223.84f, 102.73f)
                    close()
                }
            }
            .build()
            return _star!!
        }
    
    private var _star: ImageVector? = null

    val ShareFat: ImageVector
        get() {
            if (_shareFat != null) {
                return _shareFat!!
            }
            _shareFat = Builder(name = "ShareFat", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(237.66f, 106.35f)
                    lineToRelative(-80.0f, -80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 144.0f, 32.0f)
                    verticalLineTo(72.35f)
                    curveToRelative(-25.94f, 2.22f, -54.59f, 14.92f, -78.16f, 34.91f)
                    curveToRelative(-28.38f, 24.08f, -46.05f, 55.11f, -49.76f, 87.37f)
                    arcToRelative(12.0f, 12.0f, 0.0f, false, false, 20.68f, 9.58f)
                    horizontalLineToRelative(0.0f)
                    curveToRelative(11.0f, -11.71f, 50.14f, -48.74f, 107.24f, -52.0f)
                    verticalLineTo(192.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 13.66f, 5.65f)
                    lineToRelative(80.0f, -80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 237.66f, 106.35f)
                    close()
                    moveTo(160.0f, 172.69f)
                    verticalLineTo(144.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    curveToRelative(-28.08f, 0.0f, -55.43f, 7.33f, -81.29f, 21.8f)
                    arcToRelative(196.17f, 196.17f, 0.0f, false, false, -36.57f, 26.52f)
                    curveToRelative(5.8f, -23.84f, 20.42f, -46.51f, 42.05f, -64.86f)
                    curveTo(99.41f, 99.77f, 127.75f, 88.0f, 152.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    verticalLineTo(51.32f)
                    lineTo(220.69f, 112.0f)
                    close()
                }
            }
            .build()
            return _shareFat!!
        }
    
    private var _shareFat: ImageVector? = null

    val DotsThreeVertical: ImageVector
        get() {
            if (_dotsThreeVertical != null) {
                return _dotsThreeVertical!!
            }
            _dotsThreeVertical = Builder(name = "DotsThreeVertical", defaultWidth = 24.0.dp,
                    defaultHeight = 24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(140.0f, 128.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 140.0f, 128.0f)
                    close()
                    moveTo(128.0f, 72.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 72.0f)
                    close()
                    moveTo(128.0f, 184.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 184.0f)
                    close()
                }
            }
            .build()
            return _dotsThreeVertical!!
        }
    
    private var _dotsThreeVertical: ImageVector? = null

    val X: ImageVector
        get() {
            if (_x != null) {
                return _x!!
            }
            _x = Builder(name = "X", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp, viewportWidth =
                    256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(205.66f, 194.34f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 11.32f)
                    lineTo(128.0f, 139.31f)
                    lineTo(61.66f, 205.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, -11.32f)
                    lineTo(116.69f, 128.0f)
                    lineTo(50.34f, 61.66f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 61.66f, 50.34f)
                    lineTo(128.0f, 116.69f)
                    lineToRelative(66.34f, -66.35f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, 11.32f)
                    lineTo(139.31f, 128.0f)
                    close()
                }
            }
            .build()
            return _x!!
        }
    
    private var _x: ImageVector? = null

    val Microphone: ImageVector
        get() {
            if (_microphone != null) {
                return _microphone!!
            }
            _microphone = Builder(name = "Microphone", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 176.0f)
                    arcToRelative(48.05f, 48.05f, 0.0f, false, false, 48.0f, -48.0f)
                    lineTo(176.0f, 64.0f)
                    arcToRelative(48.0f, 48.0f, 0.0f, false, false, -96.0f, 0.0f)
                    verticalLineToRelative(64.0f)
                    arcTo(48.05f, 48.05f, 0.0f, false, false, 128.0f, 176.0f)
                    close()
                    moveTo(96.0f, 64.0f)
                    arcToRelative(32.0f, 32.0f, 0.0f, false, true, 64.0f, 0.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(32.0f, 32.0f, 0.0f, false, true, -64.0f, 0.0f)
                    close()
                    moveTo(136.0f, 207.6f)
                    lineTo(136.0f, 240.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(120.0f, 207.6f)
                    arcTo(80.11f, 80.11f, 0.0f, false, true, 48.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    arcToRelative(64.0f, 64.0f, 0.0f, false, false, 128.0f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    arcTo(80.11f, 80.11f, 0.0f, false, true, 136.0f, 207.6f)
                    close()
                }
            }
            .build()
            return _microphone!!
        }
    
    private var _microphone: ImageVector? = null

    val ImageSquare: ImageVector
        get() {
            if (_imageSquare != null) {
                return _imageSquare!!
            }
            _imageSquare = Builder(name = "ImageSquare", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 32.0f)
                    lineTo(48.0f, 32.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 32.0f, 48.0f)
                    lineTo(32.0f, 208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(208.0f, 224.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(224.0f, 48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 208.0f, 32.0f)
                    close()
                    moveTo(48.0f, 48.0f)
                    lineTo(208.0f, 48.0f)
                    verticalLineToRelative(77.38f)
                    lineToRelative(-24.69f, -24.7f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -22.62f, 0.0f)
                    lineTo(53.37f, 208.0f)
                    lineTo(48.0f, 208.0f)
                    close()
                    moveTo(208.0f, 208.0f)
                    lineTo(76.0f, 208.0f)
                    lineToRelative(96.0f, -96.0f)
                    lineToRelative(36.0f, 36.0f)
                    verticalLineToRelative(60.0f)
                    close()
                    moveTo(96.0f, 120.0f)
                    arcTo(24.0f, 24.0f, 0.0f, true, false, 72.0f, 96.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 96.0f, 120.0f)
                    close()
                    moveTo(96.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, -8.0f, 8.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 96.0f, 88.0f)
                    close()
                }
            }
            .build()
            return _imageSquare!!
        }
    
    private var _imageSquare: ImageVector? = null

    val MapPin: ImageVector
        get() {
            if (_mapPin != null) {
                return _mapPin!!
            }
            _mapPin = Builder(name = "MapPin", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 64.0f)
                    arcToRelative(40.0f, 40.0f, 0.0f, true, false, 40.0f, 40.0f)
                    arcTo(40.0f, 40.0f, 0.0f, false, false, 128.0f, 64.0f)
                    close()
                    moveTo(128.0f, 128.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, true, true, 24.0f, -24.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, true, 128.0f, 128.0f)
                    close()
                    moveTo(128.0f, 16.0f)
                    arcToRelative(88.1f, 88.1f, 0.0f, false, false, -88.0f, 88.0f)
                    curveToRelative(0.0f, 31.4f, 14.51f, 64.68f, 42.0f, 96.25f)
                    arcToRelative(254.19f, 254.19f, 0.0f, false, false, 41.45f, 38.3f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 9.18f, 0.0f)
                    arcTo(254.19f, 254.19f, 0.0f, false, false, 174.0f, 200.25f)
                    curveToRelative(27.45f, -31.57f, 42.0f, -64.85f, 42.0f, -96.25f)
                    arcTo(88.1f, 88.1f, 0.0f, false, false, 128.0f, 16.0f)
                    close()
                    moveTo(128.0f, 222.0f)
                    curveToRelative(-16.53f, -13.0f, -72.0f, -60.75f, -72.0f, -118.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, false, true, 144.0f, 0.0f)
                    curveTo(200.0f, 161.23f, 144.53f, 209.0f, 128.0f, 222.0f)
                    close()
                }
            }
            .build()
            return _mapPin!!
        }
    
    private var _mapPin: ImageVector? = null

    val Trash: ImageVector
        get() {
            if (_trash != null) {
                return _trash!!
            }
            _trash = Builder(name = "Trash", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(216.0f, 48.0f)
                    lineTo(176.0f, 48.0f)
                    lineTo(176.0f, 40.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, -24.0f, -24.0f)
                    lineTo(104.0f, 16.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 80.0f, 40.0f)
                    verticalLineToRelative(8.0f)
                    lineTo(40.0f, 48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(8.0f)
                    lineTo(48.0f, 208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(192.0f, 224.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(208.0f, 64.0f)
                    horizontalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                    moveTo(96.0f, 40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    horizontalLineToRelative(48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, 8.0f)
                    verticalLineToRelative(8.0f)
                    lineTo(96.0f, 48.0f)
                    close()
                    moveTo(192.0f, 208.0f)
                    lineTo(64.0f, 208.0f)
                    lineTo(64.0f, 64.0f)
                    lineTo(192.0f, 64.0f)
                    close()
                    moveTo(112.0f, 104.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(96.0f, 104.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(160.0f, 104.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(144.0f, 104.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _trash!!
        }
    
    private var _trash: ImageVector? = null

    val PencilSimple: ImageVector
        get() {
            if (_pencilSimple != null) {
                return _pencilSimple!!
            }
            _pencilSimple = Builder(name = "PencilSimple", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(227.31f, 73.37f)
                    lineTo(182.63f, 28.68f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -22.63f, 0.0f)
                    lineTo(36.69f, 152.0f)
                    arcTo(15.86f, 15.86f, 0.0f, false, false, 32.0f, 163.31f)
                    verticalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    horizontalLineTo(92.69f)
                    arcTo(15.86f, 15.86f, 0.0f, false, false, 104.0f, 219.31f)
                    lineTo(227.31f, 96.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 0.0f, -22.63f)
                    close()
                    moveTo(92.69f, 208.0f)
                    horizontalLineTo(48.0f)
                    verticalLineTo(163.31f)
                    lineToRelative(88.0f, -88.0f)
                    lineTo(180.69f, 120.0f)
                    close()
                    moveTo(192.0f, 108.68f)
                    lineTo(147.31f, 64.0f)
                    lineToRelative(24.0f, -24.0f)
                    lineTo(216.0f, 84.68f)
                    close()
                }
            }
            .build()
            return _pencilSimple!!
        }
    
    private var _pencilSimple: ImageVector? = null

    val CalendarBlank: ImageVector
        get() {
            if (_calendarBlank != null) {
                return _calendarBlank!!
            }
            _calendarBlank = Builder(name = "CalendarBlank", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 32.0f)
                    horizontalLineTo(184.0f)
                    verticalLineTo(24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(8.0f)
                    horizontalLineTo(88.0f)
                    verticalLineTo(24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(8.0f)
                    horizontalLineTo(48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 32.0f, 48.0f)
                    verticalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    horizontalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    verticalLineTo(48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 208.0f, 32.0f)
                    close()
                    moveTo(72.0f, 48.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    verticalLineTo(48.0f)
                    horizontalLineToRelative(80.0f)
                    verticalLineToRelative(8.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    verticalLineTo(48.0f)
                    horizontalLineToRelative(24.0f)
                    verticalLineTo(80.0f)
                    horizontalLineTo(48.0f)
                    verticalLineTo(48.0f)
                    close()
                    moveTo(208.0f, 208.0f)
                    horizontalLineTo(48.0f)
                    verticalLineTo(96.0f)
                    horizontalLineTo(208.0f)
                    verticalLineTo(208.0f)
                    close()
                }
            }
            .build()
            return _calendarBlank!!
        }
    
    private var _calendarBlank: ImageVector? = null

    val Certificate: ImageVector
        get() {
            if (_certificate != null) {
                return _certificate!!
            }
            _certificate = Builder(name = "Certificate", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(72.0f, 144.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(48.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 128.0f, 136.0f)
                    close()
                    moveTo(120.0f, 96.0f)
                    lineTo(72.0f, 96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                    moveTo(232.0f, 161.47f)
                    lineTo(232.0f, 224.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 220.0f, 231.0f)
                    lineToRelative(-24.0f, -13.74f)
                    lineTo(172.0f, 231.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 160.0f, 224.0f)
                    lineTo(160.0f, 200.0f)
                    lineTo(40.0f, 200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, -16.0f)
                    lineTo(24.0f, 56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 40.0f, 40.0f)
                    lineTo(216.0f, 40.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 16.0f, 16.0f)
                    lineTo(232.0f, 86.53f)
                    arcToRelative(51.88f, 51.88f, 0.0f, false, true, 0.0f, 74.94f)
                    close()
                    moveTo(160.0f, 184.0f)
                    lineTo(160.0f, 161.47f)
                    arcTo(52.0f, 52.0f, 0.0f, false, true, 216.0f, 76.0f)
                    lineTo(216.0f, 56.0f)
                    lineTo(40.0f, 56.0f)
                    lineTo(40.0f, 184.0f)
                    close()
                    moveTo(216.0f, 172.0f)
                    arcToRelative(51.88f, 51.88f, 0.0f, false, true, -40.0f, 0.0f)
                    verticalLineToRelative(38.22f)
                    lineToRelative(16.0f, -9.16f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 7.94f, 0.0f)
                    lineToRelative(16.0f, 9.16f)
                    close()
                    moveTo(232.0f, 124.0f)
                    arcToRelative(36.0f, 36.0f, 0.0f, true, false, -36.0f, 36.0f)
                    arcTo(36.0f, 36.0f, 0.0f, false, false, 232.0f, 124.0f)
                    close()
                }
            }
            .build()
            return _certificate!!
        }
    
    private var _certificate: ImageVector? = null

    val VideoCamera: ImageVector
        get() {
            if (_videoCamera != null) {
                return _videoCamera!!
            }
            _videoCamera = Builder(name = "VideoCamera", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(251.77f, 73.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.21f, 0.39f)
                    lineTo(208.0f, 97.05f)
                    lineTo(208.0f, 72.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, -16.0f, -16.0f)
                    lineTo(32.0f, 56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 16.0f, 72.0f)
                    lineTo(16.0f, 184.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(192.0f, 200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(208.0f, 159.0f)
                    lineToRelative(35.56f, 23.71f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 248.0f, 184.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(256.0f, 80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 251.77f, 73.0f)
                    close()
                    moveTo(192.0f, 184.0f)
                    lineTo(32.0f, 184.0f)
                    lineTo(32.0f, 72.0f)
                    lineTo(192.0f, 72.0f)
                    lineTo(192.0f, 184.0f)
                    close()
                    moveTo(240.0f, 161.05f)
                    lineTo(208.0f, 139.72f)
                    lineTo(208.0f, 116.28f)
                    lineTo(240.0f, 95.0f)
                    close()
                }
            }
            .build()
            return _videoCamera!!
        }
    
    private var _videoCamera: ImageVector? = null

    val Waveform: ImageVector
        get() {
            if (_waveform != null) {
                return _waveform!!
            }
            _waveform = Builder(name = "Waveform", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(56.0f, 96.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(40.0f, 96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(88.0f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    lineTo(80.0f, 224.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(96.0f, 32.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 88.0f, 24.0f)
                    close()
                    moveTo(128.0f, 56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    lineTo(120.0f, 192.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(136.0f, 64.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 128.0f, 56.0f)
                    close()
                    moveTo(168.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(176.0f, 96.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 168.0f, 88.0f)
                    close()
                    moveTo(208.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(216.0f, 80.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 208.0f, 72.0f)
                    close()
                }
            }
            .build()
            return _waveform!!
        }
    
    private var _waveform: ImageVector? = null

    val Camera: ImageVector
        get() {
            if (_camera != null) {
                return _camera!!
            }
            _camera = Builder(name = "Camera", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 56.0f)
                    lineTo(180.28f, 56.0f)
                    lineTo(166.65f, 35.56f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 160.0f, 32.0f)
                    lineTo(96.0f, 32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -6.65f, 3.56f)
                    lineTo(75.71f, 56.0f)
                    lineTo(48.0f, 56.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 24.0f, 80.0f)
                    lineTo(24.0f, 192.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, 24.0f)
                    lineTo(208.0f, 216.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, false, 24.0f, -24.0f)
                    lineTo(232.0f, 80.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 208.0f, 56.0f)
                    close()
                    moveTo(216.0f, 192.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(48.0f, 200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    lineTo(40.0f, 80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.0f)
                    lineTo(80.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 6.66f, -3.56f)
                    lineTo(100.28f, 48.0f)
                    horizontalLineToRelative(55.43f)
                    lineToRelative(13.63f, 20.44f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 176.0f, 72.0f)
                    horizontalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, 8.0f)
                    close()
                    moveTo(128.0f, 88.0f)
                    arcToRelative(44.0f, 44.0f, 0.0f, true, false, 44.0f, 44.0f)
                    arcTo(44.05f, 44.05f, 0.0f, false, false, 128.0f, 88.0f)
                    close()
                    moveTo(128.0f, 160.0f)
                    arcToRelative(28.0f, 28.0f, 0.0f, true, true, 28.0f, -28.0f)
                    arcTo(28.0f, 28.0f, 0.0f, false, true, 128.0f, 160.0f)
                    close()
                }
            }
            .build()
            return _camera!!
        }
    
    private var _camera: ImageVector? = null

    val MagnifyingGlassPlus: ImageVector
        get() {
            if (_magnifyingGlassPlus != null) {
                return _magnifyingGlassPlus!!
            }
            _magnifyingGlassPlus = Builder(name = "MagnifyingGlassPlus", defaultWidth = 24.0.dp,
                    defaultHeight = 24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(152.0f, 112.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(120.0f, 120.0f)
                    verticalLineToRelative(24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(104.0f, 120.0f)
                    lineTo(80.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(24.0f)
                    lineTo(104.0f, 80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(24.0f)
                    horizontalLineToRelative(24.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 152.0f, 112.0f)
                    close()
                    moveTo(229.66f, 229.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 0.0f)
                    lineToRelative(-50.06f, -50.07f)
                    arcToRelative(88.11f, 88.11f, 0.0f, true, true, 11.31f, -11.31f)
                    lineToRelative(50.07f, 50.06f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 229.66f, 229.66f)
                    close()
                    moveTo(112.0f, 184.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, false, -72.0f, -72.0f)
                    arcTo(72.08f, 72.08f, 0.0f, false, false, 112.0f, 184.0f)
                    close()
                }
            }
            .build()
            return _magnifyingGlassPlus!!
        }
    
    private var _magnifyingGlassPlus: ImageVector? = null

    val MagnifyingGlassMinus: ImageVector
        get() {
            if (_magnifyingGlassMinus != null) {
                return _magnifyingGlassMinus!!
            }
            _magnifyingGlassMinus = Builder(name = "MagnifyingGlassMinus", defaultWidth = 24.0.dp,
                    defaultHeight = 24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(152.0f, 112.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(80.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(64.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 152.0f, 112.0f)
                    close()
                    moveTo(229.66f, 229.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 0.0f)
                    lineToRelative(-50.06f, -50.07f)
                    arcToRelative(88.11f, 88.11f, 0.0f, true, true, 11.31f, -11.31f)
                    lineToRelative(50.07f, 50.06f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 229.66f, 229.66f)
                    close()
                    moveTo(112.0f, 184.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, false, -72.0f, -72.0f)
                    arcTo(72.08f, 72.08f, 0.0f, false, false, 112.0f, 184.0f)
                    close()
                }
            }
            .build()
            return _magnifyingGlassMinus!!
        }
    
    private var _magnifyingGlassMinus: ImageVector? = null

    val UserSound: ImageVector
        get() {
            if (_userSound != null) {
                return _userSound!!
            }
            _userSound = Builder(name = "UserSound", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(144.0f, 165.68f)
                    arcToRelative(68.0f, 68.0f, 0.0f, true, false, -71.9f, 0.0f)
                    curveToRelative(-20.65f, 6.76f, -39.23f, 19.39f, -54.17f, 37.17f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 12.25f, 10.3f)
                    curveTo(50.25f, 189.19f, 77.91f, 176.0f, 108.0f, 176.0f)
                    reflectiveCurveToRelative(57.75f, 13.19f, 77.88f, 37.15f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, 12.25f, -10.3f)
                    curveTo(183.18f, 185.07f, 164.6f, 172.44f, 144.0f, 165.68f)
                    close()
                    moveTo(56.0f, 108.0f)
                    arcToRelative(52.0f, 52.0f, 0.0f, true, true, 52.0f, 52.0f)
                    arcTo(52.06f, 52.06f, 0.0f, false, true, 56.0f, 108.0f)
                    close()
                    moveTo(207.36f, 65.6f)
                    arcToRelative(108.36f, 108.36f, 0.0f, false, true, 0.0f, 84.8f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -7.36f, 4.86f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -7.36f, -11.15f)
                    arcToRelative(92.26f, 92.26f, 0.0f, false, false, 0.0f, -72.22f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 14.72f, -6.29f)
                    close()
                    moveTo(248.0f, 108.0f)
                    arcToRelative(139.0f, 139.0f, 0.0f, false, true, -11.29f, 55.15f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -14.7f, -6.3f)
                    arcToRelative(124.43f, 124.43f, 0.0f, false, false, 0.0f, -97.7f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, 14.7f, -6.3f)
                    arcTo(139.0f, 139.0f, 0.0f, false, true, 248.0f, 108.0f)
                    close()
                }
            }
            .build()
            return _userSound!!
        }
    
    private var _userSound: ImageVector? = null

    val Crosshair: ImageVector
        get() {
            if (_crosshair != null) {
                return _crosshair!!
            }
            _crosshair = Builder(name = "Crosshair", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(232.0f, 120.0f)
                    horizontalLineToRelative(-8.34f)
                    arcTo(96.14f, 96.14f, 0.0f, false, false, 136.0f, 32.34f)
                    lineTo(136.0f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(8.34f)
                    arcTo(96.14f, 96.14f, 0.0f, false, false, 32.34f, 120.0f)
                    lineTo(24.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(8.34f)
                    arcTo(96.14f, 96.14f, 0.0f, false, false, 120.0f, 223.66f)
                    lineTo(120.0f, 232.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    verticalLineToRelative(-8.34f)
                    arcTo(96.14f, 96.14f, 0.0f, false, false, 223.66f, 136.0f)
                    lineTo(232.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                    moveTo(136.0f, 207.6f)
                    lineTo(136.0f, 200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(7.6f)
                    arcTo(80.15f, 80.15f, 0.0f, false, true, 48.4f, 136.0f)
                    lineTo(56.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    lineTo(48.4f, 120.0f)
                    arcTo(80.15f, 80.15f, 0.0f, false, true, 120.0f, 48.4f)
                    lineTo(120.0f, 56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(136.0f, 48.4f)
                    arcTo(80.15f, 80.15f, 0.0f, false, true, 207.6f, 120.0f)
                    lineTo(200.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(7.6f)
                    arcTo(80.15f, 80.15f, 0.0f, false, true, 136.0f, 207.6f)
                    close()
                    moveTo(128.0f, 88.0f)
                    arcToRelative(40.0f, 40.0f, 0.0f, true, false, 40.0f, 40.0f)
                    arcTo(40.0f, 40.0f, 0.0f, false, false, 128.0f, 88.0f)
                    close()
                    moveTo(128.0f, 152.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, true, true, 24.0f, -24.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, true, 128.0f, 152.0f)
                    close()
                }
            }
            .build()
            return _crosshair!!
        }
    
    private var _crosshair: ImageVector? = null

    val City: ImageVector
        get() {
            if (_city != null) {
                return _city!!
            }
            _city = Builder(name = "City", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(240.0f, 208.0f)
                    horizontalLineToRelative(-8.0f)
                    lineTo(232.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    lineTo(160.0f, 80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(40.0f)
                    lineTo(104.0f, 128.0f)
                    lineTo(104.0f, 40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    lineTo(32.0f, 32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    lineTo(24.0f, 208.0f)
                    lineTo(16.0f, 208.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    lineTo(240.0f, 224.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, -16.0f)
                    close()
                    moveTo(168.0f, 96.0f)
                    horizontalLineToRelative(48.0f)
                    lineTo(216.0f, 208.0f)
                    lineTo(168.0f, 208.0f)
                    close()
                    moveTo(152.0f, 144.0f)
                    verticalLineToRelative(64.0f)
                    lineTo(104.0f, 208.0f)
                    lineTo(104.0f, 144.0f)
                    close()
                    moveTo(40.0f, 48.0f)
                    lineTo(88.0f, 48.0f)
                    lineTo(88.0f, 208.0f)
                    lineTo(40.0f, 208.0f)
                    close()
                    moveTo(72.0f, 72.0f)
                    lineTo(72.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(56.0f, 72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(72.0f, 120.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(56.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(72.0f, 168.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(56.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(120.0f, 184.0f)
                    lineTo(120.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    close()
                    moveTo(184.0f, 184.0f)
                    lineTo(184.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    close()
                    moveTo(184.0f, 136.0f)
                    lineTo(184.0f, 120.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _city!!
        }
    
    private var _city: ImageVector? = null

    val Calculator: ImageVector
        get() {
            if (_calculator != null) {
                return _calculator!!
            }
            _calculator = Builder(name = "Calculator", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(80.0f, 120.0f)
                    horizontalLineToRelative(96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(184.0f, 64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, -8.0f)
                    lineTo(80.0f, 56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(48.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 80.0f, 120.0f)
                    close()
                    moveTo(88.0f, 72.0f)
                    horizontalLineToRelative(80.0f)
                    verticalLineToRelative(32.0f)
                    lineTo(88.0f, 104.0f)
                    close()
                    moveTo(200.0f, 24.0f)
                    lineTo(56.0f, 24.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 40.0f, 40.0f)
                    lineTo(40.0f, 216.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    lineTo(200.0f, 232.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(216.0f, 40.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 200.0f, 24.0f)
                    close()
                    moveTo(200.0f, 216.0f)
                    lineTo(56.0f, 216.0f)
                    lineTo(56.0f, 40.0f)
                    lineTo(200.0f, 40.0f)
                    close()
                    moveTo(100.0f, 148.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 100.0f, 148.0f)
                    close()
                    moveTo(140.0f, 148.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 140.0f, 148.0f)
                    close()
                    moveTo(180.0f, 148.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 180.0f, 148.0f)
                    close()
                    moveTo(100.0f, 188.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 100.0f, 188.0f)
                    close()
                    moveTo(140.0f, 188.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 140.0f, 188.0f)
                    close()
                    moveTo(180.0f, 188.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, true, -12.0f, -12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, true, 180.0f, 188.0f)
                    close()
                }
            }
            .build()
            return _calculator!!
        }
    
    private var _calculator: ImageVector? = null

    val FileAudio: ImageVector
        get() {
            if (_fileAudio != null) {
                return _fileAudio!!
            }
            _fileAudio = Builder(name = "FileAudio", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(99.06f, 128.61f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.72f, 1.73f)
                    lineTo(68.69f, 152.0f)
                    lineTo(48.0f, 152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    lineTo(68.69f, 208.0f)
                    lineToRelative(21.65f, 21.66f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 104.0f, 224.0f)
                    lineTo(104.0f, 136.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 99.06f, 128.61f)
                    close()
                    moveTo(88.0f, 204.69f)
                    lineTo(77.66f, 194.34f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 72.0f, 192.0f)
                    lineTo(56.0f, 192.0f)
                    lineTo(56.0f, 168.0f)
                    lineTo(72.0f, 168.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 5.66f, -2.34f)
                    lineTo(88.0f, 155.31f)
                    close()
                    moveTo(152.0f, 180.0f)
                    arcToRelative(40.55f, 40.55f, 0.0f, false, true, -20.0f, 34.91f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 124.0f, 201.09f)
                    arcToRelative(24.49f, 24.49f, 0.0f, false, false, 0.0f, -42.18f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 132.0f, 145.09f)
                    arcTo(40.55f, 40.55f, 0.0f, false, true, 152.0f, 180.0f)
                    close()
                    moveTo(213.66f, 82.34f)
                    lineTo(157.66f, 26.34f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 152.0f, 24.0f)
                    lineTo(56.0f, 24.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 40.0f, 40.0f)
                    verticalLineToRelative(80.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 16.0f, 0.0f)
                    lineTo(56.0f, 40.0f)
                    horizontalLineToRelative(88.0f)
                    lineTo(144.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(48.0f)
                    lineTo(200.0f, 216.0f)
                    lineTo(168.0f, 216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 16.0f)
                    horizontalLineToRelative(32.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    lineTo(216.0f, 88.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 213.66f, 82.34f)
                    close()
                    moveTo(160.0f, 51.31f)
                    lineTo(188.69f, 80.0f)
                    lineTo(160.0f, 80.0f)
                    close()
                }
            }
            .build()
            return _fileAudio!!
        }
    
    private var _fileAudio: ImageVector? = null

    val Eye: ImageVector
        get() {
            if (_eye != null) {
                return _eye!!
            }
            _eye = Builder(name = "Eye", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp, viewportWidth
                    = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(247.31f, 124.76f)
                    curveToRelative(-0.35f, -0.79f, -8.82f, -19.58f, -27.65f, -38.41f)
                    curveTo(194.57f, 61.26f, 162.88f, 48.0f, 128.0f, 48.0f)
                    reflectiveCurveTo(61.43f, 61.26f, 36.34f, 86.35f)
                    curveTo(17.51f, 105.18f, 9.0f, 124.0f, 8.69f, 124.76f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 6.5f)
                    curveToRelative(0.35f, 0.79f, 8.82f, 19.57f, 27.65f, 38.4f)
                    curveTo(61.43f, 194.74f, 93.12f, 208.0f, 128.0f, 208.0f)
                    reflectiveCurveToRelative(66.57f, -13.26f, 91.66f, -38.34f)
                    curveToRelative(18.83f, -18.83f, 27.3f, -37.61f, 27.65f, -38.4f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 247.31f, 124.76f)
                    close()
                    moveTo(128.0f, 192.0f)
                    curveToRelative(-30.78f, 0.0f, -57.67f, -11.19f, -79.93f, -33.25f)
                    arcTo(133.47f, 133.47f, 0.0f, false, true, 25.0f, 128.0f)
                    arcTo(133.33f, 133.33f, 0.0f, false, true, 48.07f, 97.25f)
                    curveTo(70.33f, 75.19f, 97.22f, 64.0f, 128.0f, 64.0f)
                    reflectiveCurveToRelative(57.67f, 11.19f, 79.93f, 33.25f)
                    arcTo(133.46f, 133.46f, 0.0f, false, true, 231.05f, 128.0f)
                    curveTo(223.84f, 141.46f, 192.43f, 192.0f, 128.0f, 192.0f)
                    close()
                    moveTo(128.0f, 80.0f)
                    arcToRelative(48.0f, 48.0f, 0.0f, true, false, 48.0f, 48.0f)
                    arcTo(48.05f, 48.05f, 0.0f, false, false, 128.0f, 80.0f)
                    close()
                    moveTo(128.0f, 160.0f)
                    arcToRelative(32.0f, 32.0f, 0.0f, true, true, 32.0f, -32.0f)
                    arcTo(32.0f, 32.0f, 0.0f, false, true, 128.0f, 160.0f)
                    close()
                }
            }
            .build()
            return _eye!!
        }
    
    private var _eye: ImageVector? = null

    val EyeSlash: ImageVector
        get() {
            if (_eyeSlash != null) {
                return _eyeSlash!!
            }
            _eyeSlash = Builder(name = "EyeSlash", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(53.92f, 34.62f)
                    arcTo(8.0f, 8.0f, 0.0f, true, false, 42.08f, 45.38f)
                    lineTo(61.32f, 66.55f)
                    curveTo(25.0f, 88.84f, 9.38f, 123.2f, 8.69f, 124.76f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 0.0f, 6.5f)
                    curveToRelative(0.35f, 0.79f, 8.82f, 19.57f, 27.65f, 38.4f)
                    curveTo(61.43f, 194.74f, 93.12f, 208.0f, 128.0f, 208.0f)
                    arcToRelative(127.11f, 127.11f, 0.0f, false, false, 52.07f, -10.83f)
                    lineToRelative(22.0f, 24.21f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, 11.84f, -10.76f)
                    close()
                    moveTo(101.25f, 110.46f)
                    lineTo(142.92f, 156.31f)
                    arcToRelative(32.0f, 32.0f, 0.0f, false, true, -41.67f, -45.85f)
                    close()
                    moveTo(128.0f, 192.0f)
                    curveToRelative(-30.78f, 0.0f, -57.67f, -11.19f, -79.93f, -33.25f)
                    arcTo(133.16f, 133.16f, 0.0f, false, true, 25.0f, 128.0f)
                    curveToRelative(4.69f, -8.79f, 19.66f, -33.39f, 47.35f, -49.38f)
                    lineToRelative(18.0f, 19.75f)
                    arcToRelative(48.0f, 48.0f, 0.0f, false, false, 63.66f, 70.0f)
                    lineToRelative(14.73f, 16.2f)
                    arcTo(112.0f, 112.0f, 0.0f, false, true, 128.0f, 192.0f)
                    close()
                    moveTo(134.0f, 96.57f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 3.0f, -15.72f)
                    arcToRelative(48.16f, 48.16f, 0.0f, false, true, 38.77f, 42.64f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -7.22f, 8.71f)
                    arcToRelative(6.39f, 6.39f, 0.0f, false, true, -0.75f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -7.26f)
                    arcTo(32.09f, 32.09f, 0.0f, false, false, 134.0f, 96.57f)
                    close()
                    moveTo(247.28f, 131.26f)
                    curveToRelative(-0.42f, 0.94f, -10.55f, 23.37f, -33.36f, 43.8f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, -10.67f, -11.92f)
                    arcTo(132.77f, 132.77f, 0.0f, false, false, 231.05f, 128.0f)
                    arcToRelative(133.15f, 133.15f, 0.0f, false, false, -23.12f, -30.77f)
                    curveTo(185.67f, 75.19f, 158.78f, 64.0f, 128.0f, 64.0f)
                    arcToRelative(118.37f, 118.37f, 0.0f, false, false, -19.36f, 1.57f)
                    arcTo(8.0f, 8.0f, 0.0f, true, true, 106.0f, 49.79f)
                    arcTo(134.0f, 134.0f, 0.0f, false, true, 128.0f, 48.0f)
                    curveToRelative(34.88f, 0.0f, 66.57f, 13.26f, 91.66f, 38.35f)
                    curveToRelative(18.83f, 18.83f, 27.3f, 37.62f, 27.65f, 38.41f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 247.31f, 131.26f)
                    close()
                }
            }
            .build()
            return _eyeSlash!!
        }
    
    private var _eyeSlash: ImageVector? = null

    val DownloadSimple: ImageVector
        get() {
            if (_downloadSimple != null) {
                return _downloadSimple!!
            }
            _downloadSimple = Builder(name = "DownloadSimple", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 144.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    lineTo(40.0f, 216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    lineTo(32.0f, 144.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(56.0f)
                    lineTo(208.0f, 200.0f)
                    lineTo(208.0f, 144.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(122.34f, 149.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.32f, 0.0f)
                    lineToRelative(40.0f, -40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, -11.32f)
                    lineTo(136.0f, 124.69f)
                    lineTo(136.0f, 32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(92.69f)
                    lineTo(93.66f, 98.34f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, 11.32f)
                    close()
                }
            }
            .build()
            return _downloadSimple!!
        }
    
    private var _downloadSimple: ImageVector? = null

    val CheckCircle: ImageVector
        get() {
            if (_checkCircle != null) {
                return _checkCircle!!
            }
            _checkCircle = Builder(name = "CheckCircle", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(173.66f, 98.34f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 11.32f)
                    lineToRelative(-56.0f, 56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 0.0f)
                    lineToRelative(-24.0f, -24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, -11.32f)
                    lineTo(112.0f, 148.69f)
                    lineToRelative(50.34f, -50.35f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 173.66f, 98.34f)
                    close()
                    moveTo(232.0f, 128.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, true, 128.0f, 24.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, true, 232.0f, 128.0f)
                    close()
                    moveTo(216.0f, 128.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, true, false, -88.0f, 88.0f)
                    arcTo(88.1f, 88.1f, 0.0f, false, false, 216.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _checkCircle!!
        }
    
    private var _checkCircle: ImageVector? = null

    val CloudArrowDown: ImageVector
        get() {
            if (_cloudArrowDown != null) {
                return _cloudArrowDown!!
            }
            _cloudArrowDown = Builder(name = "CloudArrowDown", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(248.0f, 128.0f)
                    arcToRelative(87.34f, 87.34f, 0.0f, false, true, -17.6f, 52.81f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, -12.8f, -9.62f)
                    arcTo(71.34f, 71.34f, 0.0f, false, false, 232.0f, 128.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, false, false, -144.0f, 0.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, false, true, 3.29f, -23.88f)
                    curveTo(74.2f, 104.0f, 73.1f, 104.0f, 72.0f, 104.0f)
                    arcToRelative(48.0f, 48.0f, 0.0f, false, false, 0.0f, 96.0f)
                    lineTo(96.0f, 200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 16.0f)
                    lineTo(72.0f, 216.0f)
                    arcTo(64.0f, 64.0f, 0.0f, true, true, 81.29f, 88.68f)
                    arcTo(88.0f, 88.0f, 0.0f, false, true, 248.0f, 128.0f)
                    close()
                    moveTo(178.34f, 170.34f)
                    lineTo(160.0f, 188.69f)
                    lineTo(160.0f, 128.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    verticalLineToRelative(60.69f)
                    lineToRelative(-18.34f, -18.35f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, 11.32f)
                    lineToRelative(32.0f, 32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.32f, 0.0f)
                    lineToRelative(32.0f, -32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -11.32f, -11.32f)
                    close()
                }
            }
            .build()
            return _cloudArrowDown!!
        }
    
    private var _cloudArrowDown: ImageVector? = null

    val WifiSlash: ImageVector
        get() {
            if (_wifiSlash != null) {
                return _wifiSlash!!
            }
            _wifiSlash = Builder(name = "WifiSlash", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(213.92f, 210.62f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, -11.84f, 10.76f)
                    lineToRelative(-52.0f, -57.15f)
                    arcToRelative(60.0f, 60.0f, 0.0f, false, false, -57.41f, 7.24f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, true, -9.42f, -12.93f)
                    arcTo(75.43f, 75.43f, 0.0f, false, true, 128.0f, 144.0f)
                    curveToRelative(1.28f, 0.0f, 2.55f, 0.0f, 3.82f, 0.1f)
                    lineTo(104.9f, 114.49f)
                    arcTo(108.0f, 108.0f, 0.0f, false, false, 61.0f, 135.31f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 49.73f, 134.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 51.0f, 122.77f)
                    arcToRelative(124.27f, 124.27f, 0.0f, false, true, 41.71f, -21.66f)
                    lineTo(69.37f, 75.4f)
                    arcToRelative(155.43f, 155.43f, 0.0f, false, false, -40.29f, 24.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 18.92f, 87.0f)
                    arcTo(171.87f, 171.87f, 0.0f, false, true, 58.0f, 62.86f)
                    lineTo(42.08f, 45.38f)
                    arcTo(8.0f, 8.0f, 0.0f, true, true, 53.92f, 34.62f)
                    close()
                    moveTo(128.0f, 192.0f)
                    arcToRelative(12.0f, 12.0f, 0.0f, true, false, 12.0f, 12.0f)
                    arcTo(12.0f, 12.0f, 0.0f, false, false, 128.0f, 192.0f)
                    close()
                    moveTo(237.08f, 87.0f)
                    arcTo(172.3f, 172.3f, 0.0f, false, false, 106.0f, 49.4f)
                    arcToRelative(8.0f, 8.0f, 0.0f, true, false, 2.0f, 15.87f)
                    arcTo(158.33f, 158.33f, 0.0f, false, true, 128.0f, 64.0f)
                    arcToRelative(156.25f, 156.25f, 0.0f, false, true, 98.92f, 35.37f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 237.08f, 87.0f)
                    close()
                    moveTo(195.0f, 135.31f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 11.24f, -1.3f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -1.3f, -11.24f)
                    arcToRelative(124.25f, 124.25f, 0.0f, false, false, -51.73f, -24.2f)
                    arcTo(8.0f, 8.0f, 0.0f, true, false, 150.0f, 114.24f)
                    arcTo(108.12f, 108.12f, 0.0f, false, true, 195.0f, 135.31f)
                    close()
                }
            }
            .build()
            return _wifiSlash!!
        }
    
    private var _wifiSlash: ImageVector? = null

    val StopCircle: ImageVector
        get() {
            if (_stopCircle != null) {
                return _stopCircle!!
            }
            _stopCircle = Builder(name = "StopCircle", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 232.0f, 128.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, false, 128.0f, 24.0f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, true, true, 88.0f, -88.0f)
                    arcTo(88.1f, 88.1f, 0.0f, false, true, 128.0f, 216.0f)
                    close()
                    moveTo(160.0f, 88.0f)
                    lineTo(96.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    verticalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(64.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(168.0f, 96.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 160.0f, 88.0f)
                    close()
                    moveTo(152.0f, 152.0f)
                    lineTo(104.0f, 152.0f)
                    lineTo(104.0f, 104.0f)
                    horizontalLineToRelative(48.0f)
                    close()
                }
            }
            .build()
            return _stopCircle!!
        }
    
    private var _stopCircle: ImageVector? = null
}

/** Fill weight (selected / active state). */
object PhF {
    val House: ImageVector
        get() {
            if (_house != null) {
                return _house!!
            }
            _house = Builder(name = "House", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 120.0f)
                    verticalLineToRelative(96.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    horizontalLineTo(160.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    verticalLineTo(164.0f)
                    arcToRelative(4.0f, 4.0f, 0.0f, false, false, -4.0f, -4.0f)
                    horizontalLineTo(108.0f)
                    arcToRelative(4.0f, 4.0f, 0.0f, false, false, -4.0f, 4.0f)
                    verticalLineToRelative(52.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, 8.0f)
                    horizontalLineTo(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.0f, -8.0f)
                    verticalLineTo(120.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 4.69f, -11.31f)
                    lineToRelative(80.0f, -80.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 22.62f, 0.0f)
                    lineToRelative(80.0f, 80.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 224.0f, 120.0f)
                    close()
                }
            }
            .build()
            return _house!!
        }
    
    private var _house: ImageVector? = null

    val BookOpenText: ImageVector
        get() {
            if (_bookOpenText != null) {
                return _bookOpenText!!
            }
            _bookOpenText = Builder(name = "BookOpenText", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(232.0f, 48.0f)
                    lineTo(168.0f, 48.0f)
                    arcToRelative(32.0f, 32.0f, 0.0f, false, false, -32.0f, 32.0f)
                    verticalLineToRelative(87.73f)
                    arcToRelative(8.17f, 8.17f, 0.0f, false, true, -7.47f, 8.25f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -8.53f, -8.0f)
                    lineTo(120.0f, 80.0f)
                    arcTo(32.0f, 32.0f, 0.0f, false, false, 88.0f, 48.0f)
                    lineTo(24.0f, 48.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -8.0f, 8.0f)
                    lineTo(16.0f, 200.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    lineTo(96.0f, 208.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, 23.94f)
                    arcToRelative(7.9f, 7.9f, 0.0f, false, false, 5.12f, 7.55f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 136.0f, 232.0f)
                    arcToRelative(24.0f, 24.0f, 0.0f, false, true, 24.0f, -24.0f)
                    horizontalLineToRelative(72.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(240.0f, 56.0f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 232.0f, 48.0f)
                    close()
                    moveTo(208.0f, 168.0f)
                    lineTo(168.27f, 168.0f)
                    arcToRelative(8.17f, 8.17f, 0.0f, false, true, -8.25f, -7.47f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.53f)
                    horizontalLineToRelative(39.73f)
                    arcToRelative(8.17f, 8.17f, 0.0f, false, true, 8.25f, 7.47f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 208.0f, 168.0f)
                    close()
                    moveTo(208.0f, 136.0f)
                    lineTo(168.27f, 136.0f)
                    arcToRelative(8.17f, 8.17f, 0.0f, false, true, -8.25f, -7.47f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 8.0f, -8.53f)
                    horizontalLineToRelative(39.73f)
                    arcToRelative(8.17f, 8.17f, 0.0f, false, true, 8.25f, 7.47f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 208.0f, 136.0f)
                    close()
                    moveTo(208.0f, 104.0f)
                    lineTo(168.27f, 104.0f)
                    arcTo(8.17f, 8.17f, 0.0f, false, true, 160.0f, 96.53f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 168.0f, 88.0f)
                    horizontalLineToRelative(39.73f)
                    arcTo(8.17f, 8.17f, 0.0f, false, true, 216.0f, 95.47f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 208.0f, 104.0f)
                    close()
                }
            }
            .build()
            return _bookOpenText!!
        }
    
    private var _bookOpenText: ImageVector? = null

    val PlusCircle: ImageVector
        get() {
            if (_plusCircle != null) {
                return _plusCircle!!
            }
            _plusCircle = Builder(name = "PlusCircle", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 232.0f, 128.0f)
                    arcTo(104.13f, 104.13f, 0.0f, false, false, 128.0f, 24.0f)
                    close()
                    moveTo(168.0f, 136.0f)
                    lineTo(136.0f, 136.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    lineTo(120.0f, 136.0f)
                    lineTo(88.0f, 136.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, -16.0f)
                    horizontalLineToRelative(32.0f)
                    lineTo(120.0f, 88.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    horizontalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 0.0f, 16.0f)
                    close()
                }
            }
            .build()
            return _plusCircle!!
        }
    
    private var _plusCircle: ImageVector? = null

    val Mosque: ImageVector
        get() {
            if (_mosque != null) {
                return _mosque!!
            }
            _mosque = Builder(name = "Mosque", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(224.0f, 128.0f)
                    arcToRelative(23.84f, 23.84f, 0.0f, false, false, -8.0f, 1.38f)
                    lineTo(216.0f, 128.0f)
                    curveToRelative(0.0f, -41.78f, -31.07f, -62.46f, -53.76f, -77.56f)
                    curveTo(148.16f, 41.06f, 136.0f, 33.0f, 136.0f, 24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, -16.0f, 0.0f)
                    curveToRelative(0.0f, 9.0f, -12.16f, 17.06f, -26.24f, 26.44f)
                    curveTo(71.07f, 65.54f, 40.0f, 86.22f, 40.0f, 128.0f)
                    verticalLineToRelative(1.38f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 8.0f, 152.0f)
                    verticalLineToRelative(56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    lineTo(72.0f, 216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(80.0f, 176.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 32.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(16.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(144.0f, 176.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 32.0f, 0.0f)
                    verticalLineToRelative(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, 8.0f)
                    horizontalLineToRelative(56.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 8.0f, -8.0f)
                    lineTo(248.0f, 152.0f)
                    arcTo(24.0f, 24.0f, 0.0f, false, false, 224.0f, 128.0f)
                    close()
                    moveTo(40.0f, 200.0f)
                    lineTo(24.0f, 200.0f)
                    lineTo(24.0f, 152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                    moveTo(232.0f, 200.0f)
                    lineTo(216.0f, 200.0f)
                    lineTo(216.0f, 152.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _mosque!!
        }
    
    private var _mosque: ImageVector? = null

    val User: ImageVector
        get() {
            if (_user != null) {
                return _user!!
            }
            _user = Builder(name = "User", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(230.93f, 220.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -6.93f, 4.0f)
                    horizontalLineTo(32.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -6.92f, -12.0f)
                    curveToRelative(15.23f, -26.33f, 38.7f, -45.21f, 66.09f, -54.16f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, true, 73.66f, 0.0f)
                    curveToRelative(27.39f, 8.95f, 50.86f, 27.83f, 66.09f, 54.16f)
                    arcTo(8.0f, 8.0f, 0.0f, false, true, 230.93f, 220.0f)
                    close()
                }
            }
            .build()
            return _user!!
        }
    
    private var _user: ImageVector? = null

    val Heart: ImageVector
        get() {
            if (_heart != null) {
                return _heart!!
            }
            _heart = Builder(name = "Heart", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(240.0f, 102.0f)
                    curveToRelative(0.0f, 70.0f, -103.79f, 126.66f, -108.21f, 129.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -7.58f, 0.0f)
                    curveTo(119.79f, 228.66f, 16.0f, 172.0f, 16.0f, 102.0f)
                    arcTo(62.07f, 62.07f, 0.0f, false, true, 78.0f, 40.0f)
                    curveToRelative(20.65f, 0.0f, 38.73f, 8.88f, 50.0f, 23.89f)
                    curveTo(139.27f, 48.88f, 157.35f, 40.0f, 178.0f, 40.0f)
                    arcTo(62.07f, 62.07f, 0.0f, false, true, 240.0f, 102.0f)
                    close()
                }
            }
            .build()
            return _heart!!
        }
    
    private var _heart: ImageVector? = null

    val BookmarkSimple: ImageVector
        get() {
            if (_bookmarkSimple != null) {
                return _bookmarkSimple!!
            }
            _bookmarkSimple = Builder(name = "BookmarkSimple", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(184.0f, 32.0f)
                    horizontalLineTo(72.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 56.0f, 48.0f)
                    verticalLineTo(224.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, false, 12.24f, 6.78f)
                    lineTo(128.0f, 193.43f)
                    lineToRelative(59.77f, 37.35f)
                    arcTo(8.0f, 8.0f, 0.0f, false, false, 200.0f, 224.0f)
                    verticalLineTo(48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 184.0f, 32.0f)
                    close()
                }
            }
            .build()
            return _bookmarkSimple!!
        }
    
    private var _bookmarkSimple: ImageVector? = null

    val Star: ImageVector
        get() {
            if (_star != null) {
                return _star!!
            }
            _star = Builder(name = "Star", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(234.29f, 114.85f)
                    lineToRelative(-45.0f, 38.83f)
                    lineTo(203.0f, 211.75f)
                    arcToRelative(16.4f, 16.4f, 0.0f, false, true, -24.5f, 17.82f)
                    lineTo(128.0f, 198.49f)
                    lineTo(77.47f, 229.57f)
                    arcTo(16.4f, 16.4f, 0.0f, false, true, 53.0f, 211.75f)
                    lineToRelative(13.76f, -58.07f)
                    lineToRelative(-45.0f, -38.83f)
                    arcTo(16.46f, 16.46f, 0.0f, false, true, 31.08f, 86.0f)
                    lineToRelative(59.0f, -4.76f)
                    lineToRelative(22.76f, -55.08f)
                    arcToRelative(16.36f, 16.36f, 0.0f, false, true, 30.27f, 0.0f)
                    lineToRelative(22.75f, 55.08f)
                    lineToRelative(59.0f, 4.76f)
                    arcToRelative(16.46f, 16.46f, 0.0f, false, true, 9.37f, 28.86f)
                    close()
                }
            }
            .build()
            return _star!!
        }
    
    private var _star: ImageVector? = null

    val Play: ImageVector
        get() {
            if (_play != null) {
                return _play!!
            }
            _play = Builder(name = "Play", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(240.0f, 128.0f)
                    arcToRelative(15.74f, 15.74f, 0.0f, false, true, -7.6f, 13.51f)
                    lineTo(88.32f, 229.65f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.2f, 0.3f)
                    arcTo(15.86f, 15.86f, 0.0f, false, true, 64.0f, 216.13f)
                    verticalLineTo(39.87f)
                    arcToRelative(15.86f, 15.86f, 0.0f, false, true, 8.12f, -13.82f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 16.2f, 0.3f)
                    lineTo(232.4f, 114.49f)
                    arcTo(15.74f, 15.74f, 0.0f, false, true, 240.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _play!!
        }
    
    private var _play: ImageVector? = null

    val Pause: ImageVector
        get() {
            if (_pause != null) {
                return _pause!!
            }
            _pause = Builder(name = "Pause", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(216.0f, 48.0f)
                    verticalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, 16.0f)
                    horizontalLineTo(160.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, -16.0f)
                    verticalLineTo(48.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, 16.0f, -16.0f)
                    horizontalLineToRelative(40.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 216.0f, 48.0f)
                    close()
                    moveTo(96.0f, 32.0f)
                    horizontalLineTo(56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 40.0f, 48.0f)
                    verticalLineTo(208.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, 16.0f)
                    horizontalLineTo(96.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, false, 16.0f, -16.0f)
                    verticalLineTo(48.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, false, 96.0f, 32.0f)
                    close()
                }
            }
            .build()
            return _pause!!
        }
    
    private var _pause: ImageVector? = null

    val SkipForward: ImageVector
        get() {
            if (_skipForward != null) {
                return _skipForward!!
            }
            _skipForward = Builder(name = "SkipForward", defaultWidth = 24.0.dp, defaultHeight =
                    24.0.dp, viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 40.0f)
                    verticalLineTo(216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(146.77f)
                    lineTo(72.43f, 221.55f)
                    arcTo(15.95f, 15.95f, 0.0f, false, true, 48.0f, 208.12f)
                    verticalLineTo(47.88f)
                    arcTo(15.95f, 15.95f, 0.0f, false, true, 72.43f, 34.45f)
                    lineTo(192.0f, 109.23f)
                    verticalLineTo(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    close()
                }
            }
            .build()
            return _skipForward!!
        }
    
    private var _skipForward: ImageVector? = null

    val SkipBack: ImageVector
        get() {
            if (_skipBack != null) {
                return _skipBack!!
            }
            _skipBack = Builder(name = "SkipBack", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(208.0f, 47.88f)
                    verticalLineTo(208.12f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -24.43f, 13.43f)
                    lineTo(64.0f, 146.77f)
                    verticalLineTo(216.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -16.0f, 0.0f)
                    verticalLineTo(40.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 16.0f, 0.0f)
                    verticalLineToRelative(69.23f)
                    lineTo(183.57f, 34.45f)
                    arcTo(15.95f, 15.95f, 0.0f, false, true, 208.0f, 47.88f)
                    close()
                }
            }
            .build()
            return _skipBack!!
        }
    
    private var _skipBack: ImageVector? = null

    val Stop: ImageVector
        get() {
            if (_stop != null) {
                return _stop!!
            }
            _stop = Builder(name = "Stop", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(216.0f, 56.0f)
                    verticalLineTo(200.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, 16.0f)
                    horizontalLineTo(56.0f)
                    arcToRelative(16.0f, 16.0f, 0.0f, false, true, -16.0f, -16.0f)
                    verticalLineTo(56.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 56.0f, 40.0f)
                    horizontalLineTo(200.0f)
                    arcTo(16.0f, 16.0f, 0.0f, false, true, 216.0f, 56.0f)
                    close()
                }
            }
            .build()
            return _stop!!
        }
    
    private var _stop: ImageVector? = null

    val SealCheck: ImageVector
        get() {
            if (_sealCheck != null) {
                return _sealCheck!!
            }
            _sealCheck = Builder(name = "SealCheck", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(225.86f, 102.82f)
                    curveToRelative(-3.77f, -3.94f, -7.67f, -8.0f, -9.14f, -11.57f)
                    curveToRelative(-1.36f, -3.27f, -1.44f, -8.69f, -1.52f, -13.94f)
                    curveToRelative(-0.15f, -9.76f, -0.31f, -20.82f, -8.0f, -28.51f)
                    reflectiveCurveToRelative(-18.75f, -7.85f, -28.51f, -8.0f)
                    curveToRelative(-5.25f, -0.08f, -10.67f, -0.16f, -13.94f, -1.52f)
                    curveToRelative(-3.56f, -1.47f, -7.63f, -5.37f, -11.57f, -9.14f)
                    curveTo(146.28f, 23.51f, 138.44f, 16.0f, 128.0f, 16.0f)
                    reflectiveCurveToRelative(-18.27f, 7.51f, -25.18f, 14.14f)
                    curveToRelative(-3.94f, 3.77f, -8.0f, 7.67f, -11.57f, 9.14f)
                    curveTo(88.0f, 40.64f, 82.56f, 40.72f, 77.31f, 40.8f)
                    curveToRelative(-9.76f, 0.15f, -20.82f, 0.31f, -28.51f, 8.0f)
                    reflectiveCurveTo(41.0f, 67.55f, 40.8f, 77.31f)
                    curveToRelative(-0.08f, 5.25f, -0.16f, 10.67f, -1.52f, 13.94f)
                    curveToRelative(-1.47f, 3.56f, -5.37f, 7.63f, -9.14f, 11.57f)
                    curveTo(23.51f, 109.72f, 16.0f, 117.56f, 16.0f, 128.0f)
                    reflectiveCurveToRelative(7.51f, 18.27f, 14.14f, 25.18f)
                    curveToRelative(3.77f, 3.94f, 7.67f, 8.0f, 9.14f, 11.57f)
                    curveToRelative(1.36f, 3.27f, 1.44f, 8.69f, 1.52f, 13.94f)
                    curveToRelative(0.15f, 9.76f, 0.31f, 20.82f, 8.0f, 28.51f)
                    reflectiveCurveToRelative(18.75f, 7.85f, 28.51f, 8.0f)
                    curveToRelative(5.25f, 0.08f, 10.67f, 0.16f, 13.94f, 1.52f)
                    curveToRelative(3.56f, 1.47f, 7.63f, 5.37f, 11.57f, 9.14f)
                    curveTo(109.72f, 232.49f, 117.56f, 240.0f, 128.0f, 240.0f)
                    reflectiveCurveToRelative(18.27f, -7.51f, 25.18f, -14.14f)
                    curveToRelative(3.94f, -3.77f, 8.0f, -7.67f, 11.57f, -9.14f)
                    curveToRelative(3.27f, -1.36f, 8.69f, -1.44f, 13.94f, -1.52f)
                    curveToRelative(9.76f, -0.15f, 20.82f, -0.31f, 28.51f, -8.0f)
                    reflectiveCurveToRelative(7.85f, -18.75f, 8.0f, -28.51f)
                    curveToRelative(0.08f, -5.25f, 0.16f, -10.67f, 1.52f, -13.94f)
                    curveToRelative(1.47f, -3.56f, 5.37f, -7.63f, 9.14f, -11.57f)
                    curveTo(232.49f, 146.28f, 240.0f, 138.44f, 240.0f, 128.0f)
                    reflectiveCurveTo(232.49f, 109.73f, 225.86f, 102.82f)
                    close()
                    moveTo(173.66f, 109.66f)
                    lineTo(117.66f, 165.66f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, -11.32f, 0.0f)
                    lineToRelative(-24.0f, -24.0f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, -11.32f)
                    lineTo(112.0f, 148.69f)
                    lineToRelative(50.34f, -50.35f)
                    arcToRelative(8.0f, 8.0f, 0.0f, false, true, 11.32f, 11.32f)
                    close()
                }
            }
            .build()
            return _sealCheck!!
        }
    
    private var _sealCheck: ImageVector? = null

    val Record: ImageVector
        get() {
            if (_record != null) {
                return _record!!
            }
            _record = Builder(name = "Record", defaultWidth = 24.0.dp, defaultHeight = 24.0.dp,
                    viewportWidth = 256.0f, viewportHeight = 256.0f).apply {
                path(fill = SolidColor(Color(0xFF000000)), stroke = null, strokeLineWidth = 0.0f,
                        strokeLineCap = Butt, strokeLineJoin = Miter, strokeLineMiter = 4.0f,
                        pathFillType = NonZero) {
                    moveTo(128.0f, 24.0f)
                    arcTo(104.0f, 104.0f, 0.0f, true, false, 232.0f, 128.0f)
                    arcTo(104.11f, 104.11f, 0.0f, false, false, 128.0f, 24.0f)
                    close()
                    moveTo(128.0f, 216.0f)
                    arcToRelative(88.0f, 88.0f, 0.0f, true, true, 88.0f, -88.0f)
                    arcTo(88.1f, 88.1f, 0.0f, false, true, 128.0f, 216.0f)
                    close()
                    moveTo(200.0f, 128.0f)
                    arcToRelative(72.0f, 72.0f, 0.0f, true, true, -72.0f, -72.0f)
                    arcTo(72.08f, 72.08f, 0.0f, false, true, 200.0f, 128.0f)
                    close()
                }
            }
            .build()
            return _record!!
        }
    
    private var _record: ImageVector? = null
}
