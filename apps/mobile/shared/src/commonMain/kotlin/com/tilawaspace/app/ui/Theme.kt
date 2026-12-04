package com.tilawaspace.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.tilawaspace.shared.res.Res
import com.tilawaspace.shared.res.amiri_400
import com.tilawaspace.shared.res.amiri_700
import com.tilawaspace.shared.res.plex_arabic_400
import com.tilawaspace.shared.res.plex_arabic_600
import com.tilawaspace.shared.res.plex_arabic_700
import org.jetbrains.compose.resources.Font

/** Same palette as the website (styles.css). */
@Immutable
data class Brand(
    val brand: Color, val brandSoft: Color, val gold: Color, val goldSoft: Color,
    val bg: Color, val surface: Color, val surface2: Color, val text: Color, val muted: Color,
    val border: Color, val danger: Color, val ok: Color, val like: Color,
    /** Background of the sticky mini players: a very light grey, set apart from the white cards. */
    val player: Color = surface2,
)

private val LightBrand = Brand(
    brand = Color(0xFF0F5F4A), brandSoft = Color(0xFFE8F3EF), gold = Color(0xFFC9A24A), goldSoft = Color(0xFFFAF3E1),
    bg = Color(0xFFF6F4EE), surface = Color.White, surface2 = Color(0xFFFAF9F5), text = Color(0xFF1D2723),
    muted = Color(0xFF66736D), border = Color(0xFFE4E0D5), danger = Color(0xFFB3261E), ok = Color(0xFF1E7B4F), like = Color(0xFFE0245E),
    player = Color(0xFFF0F2EF),
)
private val DarkBrand = Brand(
    brand = Color(0xFF3FAE8A), brandSoft = Color(0xFF1C2E28), gold = Color(0xFFD9B867), goldSoft = Color(0xFF2F2A1A),
    bg = Color(0xFF0F1513), surface = Color(0xFF18221E), surface2 = Color(0xFF1D2824), text = Color(0xFFE6ECE9),
    muted = Color(0xFF93A29B), border = Color(0xFF2A3632), danger = Color(0xFFF2B8B5), ok = Color(0xFF6FD3A0), like = Color(0xFFFF6B8F),
    player = Color(0xFF1F2B27),
)

val LocalBrand = staticCompositionLocalOf { LightBrand }

object Tilawa {
    val colors: Brand @Composable get() = LocalBrand.current
}

@Composable
fun uiFont() = FontFamily(
    Font(Res.font.plex_arabic_400, FontWeight.Normal),
    Font(Res.font.plex_arabic_600, FontWeight.SemiBold),
    Font(Res.font.plex_arabic_700, FontWeight.Bold),
)

@Composable
fun quranFont() = FontFamily(Font(Res.font.amiri_400, FontWeight.Normal), Font(Res.font.amiri_700, FontWeight.Bold))

@Composable
fun TilawaTheme(theme: String, content: @Composable () -> Unit) {
    val dark = when (theme) { "dark" -> true; "light" -> false; else -> isSystemInDarkTheme() }
    val b = if (dark) DarkBrand else LightBrand
    val scheme: ColorScheme = if (dark) darkColorScheme(
        primary = b.brand, onPrimary = Color(0xFF06231B), secondary = b.gold, background = b.bg, onBackground = b.text,
        surface = b.surface, onSurface = b.text, surfaceVariant = b.surface2, onSurfaceVariant = b.muted, outline = b.border,
        outlineVariant = b.border, error = b.danger, primaryContainer = b.brandSoft, onPrimaryContainer = b.text,
        surfaceContainer = b.surface, surfaceContainerHigh = b.surface2, surfaceContainerLow = b.surface,
        // Selected chips, switches and tabs use the brand colours (not Material's default purple).
        secondaryContainer = b.brandSoft, onSecondaryContainer = b.brand, onSecondary = Color(0xFF241B05),
        tertiary = b.gold, tertiaryContainer = b.goldSoft, onTertiaryContainer = b.text,
        surfaceContainerHighest = Color(0xFF2A3632), surfaceContainerLowest = b.bg, surfaceTint = Color.Transparent,
        inversePrimary = b.brand,
    ) else lightColorScheme(
        primary = b.brand, onPrimary = Color.White, secondary = b.gold, background = b.bg, onBackground = b.text,
        surface = b.surface, onSurface = b.text, surfaceVariant = b.surface2, onSurfaceVariant = b.muted, outline = b.border,
        outlineVariant = b.border, error = b.danger, primaryContainer = b.brandSoft, onPrimaryContainer = b.brand,
        surfaceContainer = b.surface, surfaceContainerHigh = b.surface2, surfaceContainerLow = b.surface,
        secondaryContainer = b.brandSoft, onSecondaryContainer = b.brand, onSecondary = Color.White,
        tertiary = b.gold, tertiaryContainer = b.goldSoft, onTertiaryContainer = b.text,
        surfaceContainerHighest = Color(0xFFE9E6DD), surfaceContainerLowest = Color.White, surfaceTint = Color.Transparent,
        inversePrimary = Color(0xFF8FD3BA),
    )
    val f = uiFont()
    val base = Typography()
    val typography = Typography(
        displaySmall = base.displaySmall.copy(fontFamily = f, fontWeight = FontWeight.Bold),
        headlineSmall = base.headlineSmall.copy(fontFamily = f, fontWeight = FontWeight.Bold),
        titleLarge = base.titleLarge.copy(fontFamily = f, fontWeight = FontWeight.Bold),
        titleMedium = base.titleMedium.copy(fontFamily = f, fontWeight = FontWeight.SemiBold),
        titleSmall = base.titleSmall.copy(fontFamily = f, fontWeight = FontWeight.SemiBold),
        bodyLarge = TextStyle(fontFamily = f, fontSize = 16.sp, lineHeight = 27.sp),
        bodyMedium = TextStyle(fontFamily = f, fontSize = 15.sp, lineHeight = 24.sp),
        bodySmall = TextStyle(fontFamily = f, fontSize = 13.sp, lineHeight = 20.sp),
        labelLarge = base.labelLarge.copy(fontFamily = f, fontWeight = FontWeight.SemiBold),
        labelMedium = base.labelMedium.copy(fontFamily = f),
        labelSmall = base.labelSmall.copy(fontFamily = f),
    )
    CompositionLocalProvider(LocalBrand provides b, LocalSwitchColors provides switchColors(b)) {
        MaterialTheme(colorScheme = scheme, typography = typography, content = content)
    }
}


/** Switch colours that read clearly in both states (off = grey thumb on a light track with a visible border). */
@Composable
private fun switchColors(b: Brand) = androidx.compose.material3.SwitchDefaults.colors(
    checkedThumbColor = Color.White, checkedTrackColor = b.brand, checkedBorderColor = b.brand,
    uncheckedThumbColor = b.muted, uncheckedTrackColor = b.surface2, uncheckedBorderColor = b.muted,
)

val LocalSwitchColors = staticCompositionLocalOf<androidx.compose.material3.SwitchColors?> { null }

/** The app's switch (use instead of Material's Switch). */
@Composable
fun AppSwitch(checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: androidx.compose.ui.Modifier = androidx.compose.ui.Modifier) {
    androidx.compose.material3.Switch(checked, onCheckedChange, modifier, colors = LocalSwitchColors.current ?: androidx.compose.material3.SwitchDefaults.colors())
}
