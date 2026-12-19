package com.tilawaspace.app.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.tilawaspace.shared.res.*
import org.jetbrains.compose.resources.DrawableResource
import org.jetbrains.compose.resources.painterResource

/**
 * Kids-mode icons — the same set as the website (apps/web/src/pages/kids/kidIcons.ts, rendered to PNG by
 * apps/mobile/scripts/kid-icons.mts): bright rounded badges instead of emoji.
 */
private fun kidIconRes(name: String): DrawableResource = when (name) {
    "mushaf" -> Res.drawable.kic_mushaf
    "stories" -> Res.drawable.kic_stories
    "games" -> Res.drawable.kic_games
    "kid" -> Res.drawable.kic_kid
    "SURAH_ORDER" -> Res.drawable.kic_g_surah_order
    "AYAH_COUNT" -> Res.drawable.kic_g_ayah_count
    "NEXT_SURAH" -> Res.drawable.kic_g_next_surah
    "MEMORY_MATCH" -> Res.drawable.kic_g_memory_match
    "LETTERS" -> Res.drawable.kic_g_letters
    "COUNTING" -> Res.drawable.kic_g_counting
    "PATTERNS" -> Res.drawable.kic_g_patterns
    "ODD_ONE_OUT" -> Res.drawable.kic_g_odd_one_out
    "SEQUENCE" -> Res.drawable.kic_g_sequence
    "MANNERS" -> Res.drawable.kic_g_manners
    "learn" -> Res.drawable.kic_learn
    "prophets" -> Res.drawable.kic_prophets
    "seerah" -> Res.drawable.kic_seerah
    "hadith" -> Res.drawable.kic_hadith
    "manners" -> Res.drawable.kic_manners
    "mic" -> Res.drawable.kic_mic
    "repeat" -> Res.drawable.kic_repeat
    "sprout" -> Res.drawable.kic_sprout
    "listen" -> Res.drawable.kic_listen
    else -> Res.drawable.kic_star
}

@Composable
fun KidIcon(name: String, size: Dp = 48.dp, modifier: Modifier = Modifier) {
    Image(painterResource(kidIconRes(name)), contentDescription = null, modifier = modifier.size(size))
}
