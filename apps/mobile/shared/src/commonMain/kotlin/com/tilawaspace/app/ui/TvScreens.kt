package com.tilawaspace.app.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.lazy.items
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
import androidx.compose.runtime.setValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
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
import com.tilawaspace.app.data.children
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
        // Clipped to the shape: the press / focus highlight follows the rounded corners (no grey box).
        .clip(shape)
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
                Text(if (ar) "مجتمع تلاوة" else "TilawaSpace", fontSize = 34.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A))
                Spacer(Modifier.weight(1f))
                me?.let { Text((if (ar) "السلام عليكم، " else "Assalamu alaikum, ") + it.displayName, fontSize = 18.sp, color = Color(0xFF3D2C00)) }
                Spacer(Modifier.width(16.dp))
                // Back to "Who's using?" (another child, or a guest).
                Surface(color = Color.White, shape = CircleShape, modifier = Modifier.tvClickable(CircleShape) { nav.resetToMain() }) {
                    Text(if (ar) "تبديل المستخدم" else "Switch user", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A), modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp))
                }
                Spacer(Modifier.width(16.dp))
                Surface(
                    color = Color.White, shape = CircleShape,
                    modifier = Modifier.tvClickable(CircleShape) { AppState.setLang(if (ar) "en" else "ar") },
                ) { Text(if (ar) "English" else "العربية", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A), modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp)) }
            }
            Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(26.dp)) {
                TvCard(
                    "mushaf", if (ar) "المصحف المعلّم" else "Teaching mushaf",
                    if (ar) "الشيخ يقرأ والأطفال يردّدون خلفه — اختر الشيخ والسورة" else "The sheikh reads, children repeat — pick the sheikh and the surah",
                    Color(0xFF0F5F4A), Modifier.weight(1.4f).focusRequester(first),
                ) { nav.push(Screen.TvTeacher) }
                Column(Modifier.weight(1f).fillMaxSize(), verticalArrangement = Arrangement.spacedBy(26.dp)) {
                    TvCard(
                        "kid", if (ar) "وضع الأطفال" else "Kids mode",
                        if (me == null) (if (ar) "سجّل الدخول لألعاب أطفالك ونجومهم" else "Sign in for your children's games and stars") else (if (ar) "ألعاب القرآن ونجوم طفلك" else "Quran games and your child's stars"),
                        Color(0xFFE8A33A), Modifier.weight(1f),
                    ) { nav.push(if (me == null) Screen.TvSignIn else Screen.Kids) }
                    Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(26.dp)) {
                        TvCard("seerah", if (ar) "مواقيت الصلاة" else "Prayer times", null, Color(0xFF3E8E7E), Modifier.weight(1f)) { nav.push(Screen.Prayer) }
                        TvCard("listen", if (ar) "القرآن الكريم" else "The Quran", null, Color(0xFF5B7FD6), Modifier.weight(1f)) { nav.push(Screen.Surah(1)) }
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
        // Sized for the card it is in (a TV screen is about 960×540 dp): the small cards keep one line each.
        androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize()) {
            val big = maxHeight > 260.dp
            Column(Modifier.fillMaxSize().padding(if (big) 28.dp else 18.dp), verticalArrangement = Arrangement.Center) {
                KidIcon(icon, if (big) 76.dp else 48.dp)
                Spacer(Modifier.height(if (big) 10.dp else 6.dp))
                Text(title, fontSize = if (big) 30.sp else 20.sp, fontWeight = FontWeight.Bold, color = Color.White, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                if (sub != null) {
                    Spacer(Modifier.height(4.dp))
                    Text(sub, fontSize = if (big) 17.sp else 14.sp, color = Color.White.copy(alpha = 0.92f), lineHeight = if (big) 24.sp else 19.sp, maxLines = if (big) 3 else 2, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                }
            }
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

/**
 * Signing in on a TV without typing a password: the TV shows a code, the parent opens tilawaspace.com/tv on
 * their phone (already signed in there) and types it; the TV checks every few seconds and signs in.
 */
@Composable
fun TvSignInScreen() {
    val ar = isAr()
    val nav = LocalNav.current
    var pairing by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf<com.tilawaspace.app.data.TvPairing?>(null) }
    var failed by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(false) }
    var round by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(0) }
    LaunchedEffect(round) {
        failed = false
        val p = runCatching { AppState.api.tvStart() }.getOrNull()
        if (p == null) { failed = true; return@LaunchedEffect }
        pairing = p
        val until = kotlinx.datetime.Clock.System.now().toEpochMilliseconds() + p.expiresIn * 1000L
        while (kotlinx.datetime.Clock.System.now().toEpochMilliseconds() < until) {
            kotlinx.coroutines.delay(p.interval.coerceAtLeast(2) * 1000L)
            val r = runCatching { AppState.api.tvPoll(p.deviceToken) }.getOrNull() ?: continue
            when (r.status) {
                "approved" -> if (r.token != null && r.user != null) {
                    AppState.signIn(com.tilawaspace.app.data.AuthResponse(r.token, r.user))
                    nav.resetToMain() // back to "Who's using?", now with the family
                    return@LaunchedEffect
                }
                "expired" -> break
            }
        }
        round++ // a fresh code
    }
    Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFFFFF6DD), Color(0xFFE6F4EE)))), contentAlignment = Alignment.Center) {
        Row(Modifier.padding(56.dp), horizontalArrangement = Arrangement.spacedBy(56.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                Text(if (ar) "سجّل الدخول من هاتفك" else "Sign in with your phone", fontSize = 34.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A))
                TvStep("1", if (ar) "وجّه كاميرا هاتفك إلى الرمز" else "Point your phone's camera at the code", null)
                TvStep("2", if (ar) "اضغط «تسجيل الدخول على التلفزيون»" else "Tap “Sign in the TV”", null)
                Text(
                    if (ar) "أو افتح tilawaspace.com/tv على هاتفك واكتب الرمز ${pairing?.code ?: ""}" else "Or open tilawaspace.com/tv on your phone and type ${pairing?.code ?: "the code"}",
                    fontSize = 18.sp, color = Color(0xFF8A5A00), lineHeight = 26.sp,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Surface(color = Color.White, shape = CircleShape, modifier = Modifier.tvClickable(CircleShape) { nav.push(Screen.Login) }) {
                        Text(if (ar) "أو بالبريد وكلمة المرور" else "Or with email and password", fontSize = 17.sp, color = Color(0xFF0F5F4A), modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp))
                    }
                    if (failed) Surface(color = TvFocus, shape = CircleShape, modifier = Modifier.tvClickable(CircleShape) { round++ }) {
                        Text(if (ar) "إعادة المحاولة" else "Try again", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = Color.White, modifier = Modifier.padding(horizontal = 22.dp, vertical = 12.dp))
                    }
                }
            }
            Surface(color = Color.White, shape = RoundedCornerShape(32.dp), shadowElevation = 6.dp) {
                Column(Modifier.padding(horizontal = 40.dp, vertical = 28.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    val qr = pairing?.qr
                    Box(Modifier.size(230.dp), contentAlignment = Alignment.Center) {
                        when {
                            qr != null -> QrCode(qr, Modifier.fillMaxSize())
                            failed -> Text("—", fontSize = 40.sp, color = Color(0xFF8A5A00))
                            else -> androidx.compose.material3.CircularProgressIndicator(color = Color(0xFF0F5F4A))
                        }
                    }
                    androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Ltr) {
                        Text(
                            pairing?.code ?: " ",
                            fontSize = 40.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), letterSpacing = 4.sp,
                            fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
                        )
                    }
                    Text(
                        if (failed) (if (ar) "تعذّر الاتصال — تأكد من الإنترنت" else "Couldn't connect — check the internet")
                        else (if (ar) "يتجدّد الرمز وحده كل ١٠ دقائق" else "The code renews itself every 10 minutes"),
                        fontSize = 14.sp, color = if (failed) Color(0xFFC0392B) else Color(0xFF8A5A00),
                    )
                }
            }
        }
    }
}

/** A QR code drawn from its modules (crisp at any size), on white with its quiet zone. */
@Composable
private fun QrCode(rows: List<String>, modifier: Modifier) {
    androidx.compose.foundation.Canvas(modifier.background(Color.White)) {
        val n = rows.size
        val quiet = 2
        val cell = size.minDimension / (n + quiet * 2)
        val ink = Color(0xFF10231C)
        rows.forEachIndexed { y, r ->
            r.forEachIndexed { x, ch ->
                if (ch == '1') drawRect(
                    ink,
                    topLeft = androidx.compose.ui.geometry.Offset((x + quiet) * cell, (y + quiet) * cell),
                    size = androidx.compose.ui.geometry.Size(cell + 0.6f, cell + 0.6f),
                )
            }
        }
    }
}

@Composable
private fun TvStep(n: String, text: String, strong: String?) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Box(Modifier.size(40.dp).background(Color(0xFF0F5F4A), CircleShape), contentAlignment = Alignment.Center) { Text(n, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp) }
        Column {
            Text(text, fontSize = 20.sp, color = Color(0xFF3D2C00))
            if (strong != null) Text(strong, fontSize = 28.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A))
        }
    }
}

/**
 * "Who's using TilawaSpace?" — the TV's first screen, like the big streaming apps: the parent, each child
 * (with the avatar they picked) and a guest for the teaching mushaf. A child goes straight to their kids mode
 * (locked with the parent's PIN, as on the phone); the parent to the TV home. The last choice keeps the focus,
 * so a child just presses OK. Not signed in: guest, or sign in with the QR.
 */
@Composable
fun TvProfilesScreen() {
    val ar = isAr()
    val nav = LocalNav.current
    val me by AppState.me.collectAsState()
    var kids by remember { androidx.compose.runtime.mutableStateOf<List<com.tilawaspace.app.data.Child>?>(null) }
    // Store screenshots ("demo|…" launch): a sample family, as the phone screenshots have.
    val demo = com.tilawaspace.app.data.Demo.on
    LaunchedEffect(me?.id) { kids = if (me == null && !demo) emptyList() else runCatching { AppState.api.children() }.getOrNull() ?: emptyList() }
    val last = remember { AppState.pref("tv.lastProfile") }
    val focusFirst = remember { FocusRequester() }
    var focused by remember { androidx.compose.runtime.mutableStateOf(false) }
    fun pick(id: String, go: () -> Unit) { AppState.setPref("tv.lastProfile", id); go() }

    Box(Modifier.fillMaxSize().background(Brush.linearGradient(listOf(Color(0xFF0F3D31), Color(0xFF0F5F4A)))), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(36.dp)) {
            Text(if (ar) "مَن يستخدم مجتمع تلاوة الآن؟" else "Who's using TilawaSpace?", fontSize = 40.sp, fontWeight = FontWeight.Bold, color = Color.White)
            val list = kids
            if ((me != null || demo) && list == null) {
                androidx.compose.material3.CircularProgressIndicator(color = TvFocus)
            } else {
                // Profiles in one row (scrolls sideways if a family has many children).
                androidx.compose.foundation.lazy.LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(34.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 48.dp, vertical = 16.dp),
                ) {
                    val user = me
                    val parentName = user?.displayName ?: if (demo) (if (ar) "عبدالرحمن" else "Abdulrahman") else null
                    if (parentName != null) item {
                        val req = if (last == "me" || last == null) focusFirst else null
                        TvProfile(parentName, ar, req, { Avatar(parentName, user?.avatarUrl, size = 132.dp) }) {
                            pick("me") { nav.push(Screen.TvHome) }
                        }
                    }
                    items(list ?: emptyList()) { c ->
                        TvProfile(c.name, ar, if (last == c.id) focusFirst else null, { KidAvatar(c.avatar, 132.dp) }) {
                            pick(c.id) { nav.push(Screen.KidsMode(c.id)) }
                        }
                    }
                    item {
                        TvProfile(if (ar) "ضيف" else "Guest", ar, if (parentName == null || last == "guest") focusFirst else null, {
                            Box(Modifier.size(132.dp).background(Color(0xFFE8B23A), CircleShape), contentAlignment = Alignment.Center) { KidIcon("mushaf", 96.dp) }
                        }, sub = if (ar) "المصحف المعلّم والقرآن" else "Teaching mushaf & Quran") { pick("guest") { nav.push(Screen.TvHome) } }
                    }
                    if (parentName == null) item {
                        TvProfile(if (ar) "تسجيل الدخول" else "Sign in", ar, null, {
                            Box(Modifier.size(132.dp).background(Color.White.copy(alpha = 0.14f), CircleShape), contentAlignment = Alignment.Center) { androidx.compose.material3.Icon(PhF.DeviceMobile, null, tint = Color.White, modifier = Modifier.size(64.dp)) }
                        }, sub = if (ar) "بالـ QR من هاتفك" else "With a QR from your phone") { nav.push(Screen.TvSignIn) }
                    }
                }
                LaunchedEffect(list, me?.id) {
                    if (!focused) { kotlinx.coroutines.delay(150); runCatching { focusFirst.requestFocus(); focused = true } }
                }
            }
            if (me != null) Surface(color = Color.White.copy(alpha = 0.12f), shape = CircleShape, modifier = Modifier.tvClickable(CircleShape) { nav.push(Screen.Kids) }) {
                Text(if (ar) "➕ إدارة الأطفال" else "➕ Manage children", fontSize = 17.sp, color = Color.White, modifier = Modifier.padding(horizontal = 22.dp, vertical = 10.dp))
            }
        }
    }
}

@Composable
private fun TvProfile(name: String, ar: Boolean, focus: FocusRequester?, picture: @Composable () -> Unit, sub: String? = null, onClick: () -> Unit) {
    val source = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
    val isFocused by source.collectIsFocusedAsState()
    val s by animateFloatAsState(if (isFocused) 1.12f else 1f)
    Column(
        Modifier.width(170.dp).then(if (focus != null) Modifier.focusRequester(focus) else Modifier)
            .clickable(interactionSource = source, indication = null, onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(
            Modifier.scale(s).border(if (isFocused) 5.dp else 0.dp, if (isFocused) TvFocus else Color.Transparent, CircleShape).padding(6.dp),
            contentAlignment = Alignment.Center,
        ) { picture() }
        Text(name, fontSize = 20.sp, fontWeight = if (isFocused) FontWeight.Bold else FontWeight.Normal, color = if (isFocused) Color.White else Color.White.copy(alpha = 0.75f), maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, textAlign = TextAlign.Center)
        if (sub != null) Text(sub, fontSize = 14.sp, color = Color.White.copy(alpha = 0.6f), textAlign = TextAlign.Center)
    }
}
