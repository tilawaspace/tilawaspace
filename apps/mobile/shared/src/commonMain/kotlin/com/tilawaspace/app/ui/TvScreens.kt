package com.tilawaspace.app.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.isTv

/** Gold: the focus colour on TV (seen from the sofa, on light and dark cards). */
val TvFocus = Color(0xFFE8B23A)

/**
 * A clickable that a TV remote can reach: D-pad focus shows a thick gold ring and a slight zoom, OK/Enter
 * clicks. On a phone it is an ordinary clickable (touch never shows the ring).
 */
fun Modifier.tvClickable(shape: Shape = RoundedCornerShape(20.dp), enabled: Boolean = true, zoom: Float = 1.05f, onClick: () -> Unit): Modifier = composed {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val s by animateFloatAsState(if (focused) zoom else 1f)
    this
        .scale(s)
        .border(if (focused) 4.dp else 0.dp, if (focused) TvFocus else Color.Transparent, shape)
        .clickable(interactionSource = source, indication = androidx.compose.foundation.LocalIndication.current, enabled = enabled, onClick = onClick)
}

/** Just the focus ring, for something focusable that handles keys itself (a switch). */
fun Modifier.tvFocusRing(shape: Shape = RoundedCornerShape(20.dp)): Modifier = composed {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    this.border(if (focused) 4.dp else 0.dp, if (focused) TvFocus else Color.Transparent, shape).focusable(interactionSource = source)
}

/**
 * The TV home: a few big cards for what a family watches together — the teaching mushaf first (the main
 * reason to open it on a TV), kids mode, the Quran with a reciter, prayer times — and the language.
 */
@Composable
fun TvHomeScreen() {
    val ar = isAr()
    val nav = LocalNav.current
    val me by AppState.me.collectAsState()
    val first = remember { FocusRequester() }
    LaunchedEffect(Unit) { runCatching { first.requestFocus() } }
    Box(
        Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFFFFF6DD), Color(0xFFE6F4EE)))),
    ) {
        Column(Modifier.fillMaxSize().padding(horizontal = 56.dp, vertical = 36.dp), verticalArrangement = Arrangement.spacedBy(26.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (ar) "تلاوة سبيس" else "TilawaSpace", fontSize = 34.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A))
                Spacer(Modifier.weight(1f))
                me?.let { Text((if (ar) "مرحبًا، " else "Hi, ") + it.displayName, fontSize = 18.sp, color = Color(0xFF3D2C00)) }
                Spacer(Modifier.width(16.dp))
                Surface(
                    color = Color.White, shape = CircleShape,
                    modifier = Modifier.tvClickable(CircleShape) { AppState.setLang(if (ar) "en" else "ar") },
                ) { Text(if (ar) "🌐 English" else "🌐 العربية", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A), modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp)) }
            }
            Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(26.dp)) {
                TvCard(
                    "📖", if (ar) "المصحف المعلّم" else "Teaching mushaf",
                    if (ar) "الشيخ يقرأ والأطفال يردّدون خلفه — اختر الشيخ والسورة" else "The sheikh reads, children repeat — pick the sheikh and the surah",
                    Color(0xFF0F5F4A), Modifier.weight(1.4f).focusRequester(first),
                ) { nav.push(Screen.TvTeacher) }
                Column(Modifier.weight(1f).fillMaxSize(), verticalArrangement = Arrangement.spacedBy(26.dp)) {
                    TvCard(
                        "🎮", if (ar) "وضع الأطفال" else "Kids mode",
                        if (me == null) (if (ar) "سجّل الدخول لألعاب أطفالك ونجومهم" else "Sign in for your children's games and stars") else (if (ar) "ألعاب القرآن ونجوم طفلك" else "Quran games and your child's stars"),
                        Color(0xFFE8A33A), Modifier.weight(1f),
                    ) { nav.push(if (me == null) Screen.Login else Screen.Kids) }
                    Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(26.dp)) {
                        TvCard("🕌", if (ar) "مواقيت الصلاة" else "Prayer times", null, Color(0xFF3E8E7E), Modifier.weight(1f)) { nav.push(Screen.Prayer) }
                        TvCard("🎧", if (ar) "استمع للقرآن" else "Listen to the Quran", null, Color(0xFF5B7FD6), Modifier.weight(1f)) { nav.push(Screen.Surah(1)) }
                    }
                }
            }
            Text(
                if (ar) "استخدم أسهم الريموت للتنقل وزر OK للاختيار" else "Use the remote's arrows to move and OK to choose",
                fontSize = 15.sp, color = Color(0xFF8A5A00), modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center,
            )
        }
    }
}

@Composable
private fun TvCard(icon: String, title: String, sub: String?, color: Color, modifier: Modifier, onClick: () -> Unit) {
    Surface(color = color, shape = RoundedCornerShape(28.dp), shadowElevation = 4.dp, modifier = modifier.fillMaxSize().tvClickable(RoundedCornerShape(28.dp), onClick = onClick)) {
        Column(Modifier.padding(28.dp), verticalArrangement = Arrangement.Center) {
            Text(icon, fontSize = if (sub != null) 56.sp else 40.sp)
            Spacer(Modifier.height(10.dp))
            Text(title, fontSize = if (sub != null) 30.sp else 22.sp, fontWeight = FontWeight.Bold, color = Color.White)
            if (sub != null) { Spacer(Modifier.height(6.dp)); Text(sub, fontSize = 17.sp, color = Color.White.copy(alpha = 0.92f), lineHeight = 24.sp) }
        }
    }
}

/** The teaching mushaf on a TV: the kids' listening corner, full screen, without needing an account. */
@Composable
fun TvTeacherScreen() {
    Box(Modifier.fillMaxSize().background(Color(0xFFFFF6DD))) { KidsListen() }
}

/** True when the app runs on a TV (cached: it never changes while the app runs). */
val onTv: Boolean by lazy { runCatching { isTv() }.getOrDefault(false) }
