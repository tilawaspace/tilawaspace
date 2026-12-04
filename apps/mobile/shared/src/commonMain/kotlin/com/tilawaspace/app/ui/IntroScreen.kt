package com.tilawaspace.app.ui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.PlatformBackHandler
import com.tilawaspace.shared.res.Res
import com.tilawaspace.shared.res.logo
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.painterResource
import kotlin.math.absoluteValue

private object TI {
    val skip = Str("تخطي", "Skip")
    val next = Str("التالي", "Next")
    val start = Str("ابدأ الآن", "Get started")
    val agreeA = Str("أوافق على ", "I agree to the ")
    val terms = Str("شروط الاستخدام", "Terms of use")
    val and = Str(" و", " and ")
    val privacy = Str("سياسة الخصوصية", "Privacy policy")
    val agreeHint = Str("اضغط على الشروط أو السياسة لقراءتها", "Tap the terms or the policy to read them")
}

private class IntroPage(val icon: ImageVector?, val orbit: List<ImageVector>, val title: Str, val body: Str, val chips: List<Str>)

private val PAGES = listOf(
    IntroPage(
        null, listOf(PhR.BookOpenText, PhR.Microphone, PhR.Mosque, PhR.ChalkboardTeacher),
        Str("أهلًا بك في مجتمع تلاوة", "Welcome to TilawaSpace"),
        Str("مجتمع أهل القرآن: شارك تلاوتك، وتعلّم على يد معلمين موثّقين، واجعل القرآن رفيقك كل يوم.",
            "The Quran community: share your recitation, learn from verified teachers and keep the Quran with you every day."),
        listOf(Str("مجاني", "Free"), Str("عربي وإنجليزي", "Arabic & English"), Str("آمن وموثوق", "Safe & trusted")),
    ),
    IntroPage(
        PhR.Microphone, listOf(PhR.Waveform, PhR.Star, PhR.ChatCircle, PhR.Heart),
        Str("شارك تلاوتك", "Share your recitation"),
        Str("سجّل أو ارفع تلاوتك بالصوت أو الفيديو، واحصل على ملاحظات بنّاءة وتقييم لتجويدك من معلمين ومراجعين موثّقين.",
            "Record or upload your recitation as audio or video and get constructive feedback and tajweed reviews from verified teachers."),
        listOf(Str("مراجعة التلاوة", "Recitation review"), Str("تقييمات", "Ratings"), Str("تعليقات", "Comments")),
    ),
    IntroPage(
        PhR.BookOpenText, listOf(PhR.Mosque, PhR.Compass, PhR.Sun, PhR.Coins),
        Str("المصحف ورفيق العبادة", "Quran & daily worship"),
        Str("مصحف كامل بأصوات كبار القرّاء يعمل في الخلفية، ومواقيت الصلاة مع الأذان، واتجاه القبلة، والأذكار، وحاسبة الزكاة.",
            "The full Quran with renowned reciters (plays in the background), prayer times with adhan, Qibla, remembrances and a zakat calculator."),
        listOf(Str("الأذان", "Adhan"), Str("القبلة", "Qibla"), Str("الأذكار", "Azkar"), Str("الزكاة", "Zakat")),
    ),
    IntroPage(
        PhR.GraduationCap, listOf(PhR.ChalkboardTeacher, PhR.Baby, PhR.Certificate, PhR.Buildings),
        Str("تعلّم وعلّم", "Learn and teach"),
        Str("ابحث عن معلم أو حلقة، وتابع حفظك وشهاداتك، مع مساحة آمنة للأطفال وأدوات متكاملة للمعلمين والمراكز.",
            "Find a teacher or a circle, follow your memorization and certificates, with a safe space for kids and full tools for teachers and centers."),
        listOf(Str("المعلمون", "Teachers"), Str("الأطفال", "Kids"), Str("الشهادات", "Certificates")),
    ),
)

private val Deep = Color(0xFF0B3F31)

/** First-launch introduction: what TilawaSpace offers, then accepting the terms to continue. */
@Composable
fun IntroScreen(onDone: () -> Unit) {
    val c = Tilawa.colors
    val ar = isAr()
    val pager = rememberPagerState { PAGES.size }
    val scope = rememberCoroutineScope()
    var agreed by remember { mutableStateOf(false) }
    // Terms / privacy open inside the app, over the intro.
    var doc by remember { mutableStateOf<String?>(null) }
    doc?.let { kind ->
        PlatformBackHandler(enabled = true) { doc = null }
        Column(Modifier.fillMaxSize().background(c.bg).windowInsetsPadding(WindowInsets.statusBars)) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                androidx.compose.material3.IconButton(onClick = { doc = null }) { Icon(PhR.X, t(Str("إغلاق", "Close"))) }
                Text(legalDoc(kind).title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            Box(Modifier.weight(1f).windowInsetsPadding(WindowInsets.navigationBars)) { LegalDocView(kind) }
        }
        return
    }
    val last = pager.currentPage == PAGES.lastIndex

    Column(Modifier.fillMaxSize().background(c.bg)) {
        // ---- Hero (green, with the page's illustration)
        Box(
            Modifier.fillMaxWidth().weight(1f)
                .clip(RoundedCornerShape(bottomStart = 36.dp, bottomEnd = 36.dp))
                .background(Brush.verticalGradient(listOf(c.brand, Deep))),
        ) {
            // Soft decorative rings
            Box(Modifier.size(320.dp).offset(x = (-120).dp, y = (-110).dp).border(1.dp, Color.White.copy(alpha = 0.08f), CircleShape))
            Box(Modifier.size(220.dp).align(Alignment.BottomEnd).offset(x = 90.dp, y = 60.dp).border(1.dp, Color.White.copy(alpha = 0.08f), CircleShape))
            Box(Modifier.size(140.dp).align(Alignment.TopEnd).offset(x = 40.dp, y = 70.dp).clip(CircleShape).background(c.gold.copy(alpha = 0.10f)))

            Column(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.statusBars)) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    // Language switch
                    Row(Modifier.clip(RoundedCornerShape(50)).background(Color.White.copy(alpha = 0.12f)).padding(3.dp)) {
                        listOf("ar" to "ع", "en" to "EN").forEach { (code, label) ->
                            val on = (code == "ar") == ar
                            Text(
                                label,
                                Modifier.clip(RoundedCornerShape(50)).background(if (on) Color.White else Color.Transparent)
                                    .clickable { AppState.setLang(code) }.padding(horizontal = 12.dp, vertical = 4.dp),
                                color = if (on) c.brand else Color.White, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium,
                            )
                        }
                    }
                    Spacer(Modifier.weight(1f))
                    if (!last) Text(
                        t(TI.skip), Modifier.clip(RoundedCornerShape(50)).clickable { scope.launch { pager.animateScrollToPage(PAGES.lastIndex) } }
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        color = Color.White.copy(alpha = 0.85f), fontWeight = FontWeight.SemiBold,
                    )
                }
                HorizontalPager(pager, Modifier.fillMaxWidth().weight(1f)) { i ->
                    val off = ((pager.currentPage - i) + pager.currentPageOffsetFraction).absoluteValue.coerceIn(0f, 1f)
                    Box(
                        Modifier.fillMaxSize().graphicsLayer { alpha = 1f - off * 0.6f; scaleX = 1f - off * 0.15f; scaleY = 1f - off * 0.15f },
                        contentAlignment = Alignment.Center,
                    ) {
                        // The art is drawn for ~320dp: scale it to the space (small phones, tablets, unfolded foldables).
                        androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            val k = (minOf(maxWidth.value, maxHeight.value) / 320f).coerceIn(0.75f, 1.7f)
                            Box(Modifier.graphicsLayer { scaleX = k; scaleY = k }) { IntroArt(i, ar) }
                        }
                    }
                }
            }
        }

        // ---- Text + actions
        Column(
            // Phone-width text and buttons on tablets / unfolded foldables.
            Modifier.align(Alignment.CenterHorizontally).widthIn(max = 560.dp).fillMaxWidth().windowInsetsPadding(WindowInsets.navigationBars).padding(horizontal = 24.dp).padding(top = 22.dp, bottom = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            val p = PAGES[pager.currentPage]
            Text(t(p.title), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = c.text, textAlign = TextAlign.Center)
            Spacer(Modifier.height(10.dp))
            Text(t(p.body), style = MaterialTheme.typography.bodyMedium, color = c.muted, textAlign = TextAlign.Center, lineHeight = 24.sp, minLines = 3)
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                p.chips.forEach { s ->
                    Text(
                        t(s), Modifier.clip(RoundedCornerShape(50)).background(c.brandSoft).padding(horizontal = 10.dp, vertical = 4.dp),
                        color = c.brand, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold,
                    )
                }
            }
            Spacer(Modifier.height(18.dp))
            // Page dots
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                repeat(PAGES.size) { i ->
                    val on = i == pager.currentPage
                    val w by animateDpAsState(if (on) 22.dp else 8.dp)
                    val col by animateColorAsState(if (on) c.brand else c.border)
                    Box(Modifier.height(8.dp).width(w).clip(RoundedCornerShape(50)).background(col).clickable { scope.launch { pager.animateScrollToPage(i) } })
                }
            }
            Spacer(Modifier.height(16.dp))
            if (last) {
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(c.surface)
                        .border(1.dp, if (agreed) c.brand else c.border, RoundedCornerShape(14.dp))
                        .clickable { agreed = !agreed }.padding(end = 12.dp, start = 4.dp, top = 4.dp, bottom = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Checkbox(agreed, { agreed = it }, colors = CheckboxDefaults.colors(checkedColor = c.brand, uncheckedColor = c.muted))
                    Column(Modifier.weight(1f)) {
                        val link = SpanStyle(color = c.brand, fontWeight = FontWeight.Bold)
                        Text(
                            buildAnnotatedString {
                                append(t(TI.agreeA)); withStyle(link) { append(t(TI.terms)) }; append(t(TI.and)); withStyle(link) { append(t(TI.privacy)) }
                            },
                            style = MaterialTheme.typography.bodyMedium, color = c.text,
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.padding(top = 2.dp)) {
                            Text(t(TI.terms), Modifier.clickable { doc = "terms" }, color = c.brand, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                            Text(t(TI.privacy), Modifier.clickable { doc = "privacy" }, color = c.brand, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
            }
            Button(
                onClick = { if (last) onDone() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
                enabled = !last || agreed,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(50),
                colors = ButtonDefaults.buttonColors(containerColor = c.brand, contentColor = Color.White),
            ) {
                Text(t(if (last) TI.start else TI.next), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                if (!last) {
                    Spacer(Modifier.width(8.dp))
                    Icon(androidx.compose.material.icons.Icons.AutoMirrored.Filled.ArrowForward, null, Modifier.size(18.dp))
                }
            }
        }
    }
}

/** A large icon (or the logo) in a glowing circle, with smaller feature icons around it. */
@Composable
private fun Illustration(p: IntroPage) {
    val c = Tilawa.colors
    Box(Modifier.size(270.dp), contentAlignment = Alignment.Center) {
        Box(Modifier.size(250.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.05f)))
        Box(Modifier.size(190.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.07f)).border(1.dp, Color.White.copy(alpha = 0.12f), CircleShape))
        Box(
            Modifier.size(128.dp).clip(CircleShape).background(if (p.icon == null) Color.White else c.gold.copy(alpha = 0.95f)),
            contentAlignment = Alignment.Center,
        ) {
            if (p.icon == null) Image(painterResource(Res.drawable.logo), null, Modifier.size(96.dp).clip(CircleShape))
            else Icon(p.icon, null, Modifier.size(62.dp), tint = Deep)
        }
        // Orbiting feature badges (top, right, bottom, left)
        val spots = listOf(0.dp to (-112).dp, 112.dp to 0.dp, 0.dp to 112.dp, (-112).dp to 0.dp)
        p.orbit.take(4).forEachIndexed { i, ic ->
            val (x, y) = spots[i]
            Box(
                Modifier.offset(x = x, y = y).size(46.dp).clip(CircleShape).background(Color.White)
                    .border(3.dp, c.brand.copy(alpha = 0.25f), CircleShape),
                contentAlignment = Alignment.Center,
            ) { Icon(ic, null, Modifier.size(22.dp), tint = c.brand) }
        }
    }
}
