package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.border
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.draw.clip
import com.tilawaspace.shared.res.*
import com.tilawaspace.app.data.unlinkTeacher
import com.tilawaspace.app.data.updateChild
import coil3.compose.AsyncImage
import androidx.compose.ui.layout.ContentScale
import com.tilawaspace.app.data.mediaUrl
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.runtime.collectAsState
import com.tilawaspace.app.data.childOverview
import com.tilawaspace.app.data.QuranPlayer
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.PlatformBackHandler
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Child
import com.tilawaspace.app.data.Rewards
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.addChild
import com.tilawaspace.app.data.child
import com.tilawaspace.app.data.childSurahs
import com.tilawaspace.app.data.children
import com.tilawaspace.app.data.deleteChild
import com.tilawaspace.app.data.guardianInvitations
import com.tilawaspace.app.data.hasPin
import com.tilawaspace.app.data.pinInfo
import com.tilawaspace.app.data.respondGuardian
import com.tilawaspace.app.data.saveGame
import com.tilawaspace.app.data.setChildSurah
import com.tilawaspace.app.data.setPin
import com.tilawaspace.app.data.verifyPin
import com.tilawaspace.app.data.childCertificates
import com.tilawaspace.app.data.issueChildCertificate
import com.tilawaspace.app.data.Certificate
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.material3.LinearProgressIndicator
import kotlinx.coroutines.launch
import kotlin.random.Random

/** Child pictures — the same 18 drawings, in the same order, as the website (pages/kids/KidAvatars.tsx). */
private val KID_AVATARS = listOf("mosque", "kaaba", "aqsa", "mushaf", "moon", "lantern", "minaret", "tasbih", "prayermat", "palm", "dates", "qalam", "star", "flower", "sun", "tree", "rainbow", "rocket")
/** Older picture ids that are no longer offered still display (as on the website). */
private val KID_LEGACY = mapOf("book" to "mushaf", "bird" to "palm", "fish" to "dates", "cat" to "lantern")

private fun kidDrawable(avatar: String?): org.jetbrains.compose.resources.DrawableResource = when (KID_LEGACY[avatar] ?: avatar) {
    "mosque" -> Res.drawable.kid_mosque
    "kaaba" -> Res.drawable.kid_kaaba
    "aqsa" -> Res.drawable.kid_aqsa
    "mushaf" -> Res.drawable.kid_mushaf
    "moon" -> Res.drawable.kid_moon
    "lantern" -> Res.drawable.kid_lantern
    "minaret" -> Res.drawable.kid_minaret
    "tasbih" -> Res.drawable.kid_tasbih
    "prayermat" -> Res.drawable.kid_prayermat
    "palm" -> Res.drawable.kid_palm
    "dates" -> Res.drawable.kid_dates
    "qalam" -> Res.drawable.kid_qalam
    "flower" -> Res.drawable.kid_flower
    "sun" -> Res.drawable.kid_sun
    "tree" -> Res.drawable.kid_tree
    "rainbow" -> Res.drawable.kid_rainbow
    "rocket" -> Res.drawable.kid_rocket
    else -> Res.drawable.kid_star
}

@Composable
fun KidAvatar(avatar: String?, size: androidx.compose.ui.unit.Dp, photoUrl: String? = null) {
    if (photoUrl != null) {
        AsyncImage(mediaUrl(photoUrl), null, contentScale = ContentScale.Crop, modifier = Modifier.size(size).clip(CircleShape))
    } else {
        androidx.compose.foundation.Image(org.jetbrains.compose.resources.painterResource(kidDrawable(avatar)), null, Modifier.size(size).clip(CircleShape))
    }
}

private val KidBg = Color(0xFFFFF8E7)
/** Soft colours for the game cards (one each, in turn). */
private val GAME_TINTS = listOf(Color(0xFFFFE9C2), Color(0xFFD9F2E6), Color(0xFFE3E6FF), Color(0xFFFFDDE4), Color(0xFFDDF0FF), Color(0xFFF1E4FF))

/** A big coloured corner on the kids' home (the teaching mushaf, the stories). */
@Composable
private fun KidsFeatureTile(icon: String, title: String, sub: String, colors: List<Color>, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier.clip(RoundedCornerShape(26.dp)).background(androidx.compose.ui.graphics.Brush.linearGradient(colors))
            .tvClickable(RoundedCornerShape(26.dp), zoom = 1.04f) { onClick() }.padding(14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        KidIcon(icon, 52.dp)
        Spacer(Modifier.height(10.dp))
        Text(title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
        Spacer(Modifier.height(2.dp))
        Text(sub, color = Color.White.copy(alpha = 0.9f), fontSize = 12.sp, maxLines = 2, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
}
private val KidAccent = Color(0xFFF4A261)

@Composable
private fun RewardsRow(r: Rewards) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) { Text("⭐ ${r.totalStars}", fontWeight = FontWeight.Bold, fontSize = 18.sp); Text(t(T3.stars), style = MaterialTheme.typography.labelSmall, color = Tilawa.colors.muted) }
        Column(horizontalAlignment = Alignment.CenterHorizontally) { Text("🔥 ${r.streak}", fontWeight = FontWeight.Bold, fontSize = 18.sp); Text(t(T3.streak), style = MaterialTheme.typography.labelSmall, color = Tilawa.colors.muted) }
        Column(horizontalAlignment = Alignment.CenterHorizontally) { Text("📖 ${r.memorized}", fontWeight = FontWeight.Bold, fontSize = 18.sp); Text(t(T3.memorized), style = MaterialTheme.typography.labelSmall, color = Tilawa.colors.muted) }
    }
}

/** Parent area: children, teacher invitations, add a child. */
@Composable
fun KidsScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val kids = rememberLoad(Unit) { AppState.api.children() }
    val invites = rememberLoad(Unit) { AppState.api.guardianInvitations() }
    var adding by remember { mutableStateOf(false) }
    ScreenFrame(title = t(T3.kids)) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 90.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                invites.data?.takeIf { it.isNotEmpty() }?.let { list ->
                    item { SectionTitle(t(T3.invitations)) }
                    items(list, key = { it.id }) { inv ->
                        Card {
                            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("${inv.teacher.displayName} · ${inv.studentName}", fontWeight = FontWeight.SemiBold)
                                val children = kids.data.orEmpty()
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    children.take(3).forEach { c ->
                                        Button(onClick = { scope.launch { runCatching { AppState.api.respondGuardian(inv.id, true, c.id) }; invites.reload(); kids.reload() } }) { KidAvatar(c.avatar, 22.dp, c.photoUrl); Spacer(Modifier.width(6.dp)); Text(c.name) }
                                    }
                                    OutlinedButton(onClick = { scope.launch { runCatching { AppState.api.respondGuardian(inv.id, false, null) }; invites.reload() } }) { Text(t(T3.decline)) }
                                }
                                if (children.isEmpty()) Text(t(T3.addChild), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
                item { PinCard() }
                val list = kids.data
                when {
                    list == null && kids.error != null -> item { ErrorState(t(T.loadError)) { kids.reload() } }
                    list == null -> item { Loading(kind = SkeletonKind.Block, count = 2) }
                    list.isEmpty() -> item { EmptyState(t(T3.kidsHint)) { Button(onClick = { adding = true }) { Text(t(T3.addChild)) } } }
                    else -> items(list, key = { it.id }) { c ->
                        Card(Modifier.tvClickable(RoundedCornerShape(16.dp), zoom = 1.02f) { nav.push(Screen.Child(c.id)) }) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    KidAvatar(c.avatar, 52.dp, c.photoUrl)
                                    Column(Modifier.weight(1f)) {
                                        Text(c.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                                        c.age?.let { Text("$it", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                                    }
                                }
                                c.rewards?.let { RewardsRow(it) }
                            }
                        }
                    }
                }
            }
            FloatingActionButton(onClick = { adding = true }, containerColor = Tilawa.colors.brand, modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp)) {
                Icon(PhR.Plus, t(T3.addChild), tint = Color.White)
            }
        }
    }
    if (adding) AddChildDialog(onDismiss = { adding = false }) { adding = false; kids.reload() }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AddChildDialog(onDismiss: () -> Unit, initial: Child? = null, onAdded: (Child) -> Unit) {
    val scope = rememberCoroutineScope()
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var year by remember { mutableStateOf(initial?.birthYear?.toString() ?: "") }
    var gender by remember { mutableStateOf(initial?.gender) }
    var avatar by remember { mutableStateOf(initial?.avatar ?: "star") }
    var goal by remember { mutableStateOf(initial?.goal ?: "") }
    var photoUrl by remember { mutableStateOf(initial?.photoUrl) }
    var uploading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val pickPhoto = rememberImageUpload(onUploaded = { photoUrl = it }, onError = { error = it }, onBusy = { uploading = it })
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (initial != null) t(T5.edit) else t(T3.addChild)) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(name, { name = it.take(40) }, label = { Text(t(T3.childName)) }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(year, { year = it.filter(Char::isDigit).take(4) }, label = { Text(t(T3.birthYear)) }, singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(gender == "MALE", { gender = "MALE" }, label = { Text(t(T3.boy)) })
                    FilterChip(gender == "FEMALE", { gender = "FEMALE" }, label = { Text(t(T3.girl)) })
                }
                OutlinedTextField(goal, { goal = it.take(200) }, label = { Text(if (isAr()) "هدف الحفظ (اختياري)" else "Memorization goal (optional)") }, modifier = Modifier.fillMaxWidth())
                // Custom photo upload
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Box(Modifier.size(56.dp).clip(CircleShape).border(2.dp, Tilawa.colors.border, CircleShape).clickable { pickPhoto() }, contentAlignment = Alignment.Center) {
                        if (photoUrl != null) AsyncImage(photoUrl, null, modifier = Modifier.fillMaxSize().clip(CircleShape))
                        else Icon(PhR.Camera, if (isAr()) "صورة" else "Photo", tint = Tilawa.colors.muted)
                    }
                    Column {
                        Text(if (isAr()) "صورة مخصصة" else "Custom photo", style = MaterialTheme.typography.bodyMedium, color = Tilawa.colors.text)
                        if (uploading) Text(if (isAr()) "جارٍ الرفع..." else "Uploading...", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted)
                        else if (photoUrl != null) Text(if (isAr()) "اضغط للتغيير" else "Tap to change", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted)
                    }
                }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    KID_AVATARS.forEach { k ->
                        val on = (KID_LEGACY[avatar] ?: avatar) == k && photoUrl == null
                        Box(
                            Modifier.size(50.dp).clip(CircleShape)
                                .border(if (on) 3.dp else 0.dp, if (on) Tilawa.colors.brand else Color.Transparent, CircleShape)
                                .clickable { avatar = k; photoUrl = null }.padding(if (on) 4.dp else 1.dp),
                            contentAlignment = Alignment.Center,
                        ) { KidAvatar(k, 44.dp) }
                    }
                }
                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
            }
        },
        confirmButton = {
            Button(enabled = name.isNotBlank() && !uploading, onClick = {
                scope.launch {
                    runCatching {
                        if (initial != null) AppState.api.updateChild(initial.id, name.trim(), year.toIntOrNull(), gender, avatar, goal, photoUrl)
                        else AppState.api.addChild(name.trim(), year.toIntOrNull(), gender, avatar).let { c -> if (goal.isNotBlank() || photoUrl != null) AppState.api.updateChild(c.id, c.name, c.birthYear, c.gender, avatar, goal, photoUrl) else c }
                    }.onSuccess(onAdded).onFailure { error = it.userMessage() }
                }
            }) { Text(t(T.save)) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}

/** One child: rewards, badges, memorized-surahs checklist, and the door to kids mode. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChildScreen(id: String) {
    val nav = nav()
    val ar = isAr()
    val scope = rememberCoroutineScope()
    val st = rememberLoad(id) { AppState.api.child(id) }
    val statuses = remember(id) { mutableStateMapOf<Int, String>() }
    LaunchedEffect(id) { runCatching { AppState.api.childSurahs(id) }.onSuccess { l -> statuses.clear(); l.forEach { statuses[it.surahNumber] = it.status } } }
    var showAll by remember { mutableStateOf(false) }
    var pinStep by remember { mutableStateOf<String?>(null) } // "set" | "verify"
    var confirmDelete by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    if (editing) st.data?.child?.let { c -> AddChildDialog(onDismiss = { editing = false }, initial = c) { editing = false; st.reload() } }
    ScreenFrame(
        title = st.data?.child?.name ?: t(T3.kids),
        actions = {
            IconButton(onClick = { editing = true }) { Icon(PhR.PencilSimple, t(T5.edit)) }
            IconButton(onClick = { confirmDelete = true }) { Icon(PhR.Trash, t(T3.delete)) }
        },
    ) { padding ->
        Loaded(st, Modifier.fillMaxSize().padding(padding)) { env ->
            val c = env.child
            LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item {
                    Surface(color = Tilawa.colors.surface, shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            KidAvatar(c.avatar, 72.dp, c.photoUrl)
                            Text(c.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.headlineSmall, color = Tilawa.colors.text)
                            c.goal?.takeIf { it.isNotBlank() }?.let { Text("🎯 $it", color = Tilawa.colors.muted, textAlign = TextAlign.Center) }
                            env.rewards?.let { RewardsRow(it) }
                            Button(
                                onClick = { scope.launch { pinStep = if (runCatching { AppState.api.hasPin() }.getOrDefault(false)) "verify" else "set" } },
                                colors = ButtonDefaults.buttonColors(containerColor = KidAccent), modifier = Modifier.fillMaxWidth(),
                            ) { Row(verticalAlignment = Alignment.CenterVertically) { KidIcon("kid", 28.dp); Spacer(Modifier.width(8.dp)); Text(t(T3.kidsMode), fontSize = 18.sp) } }
                        }
                    }
                }
                env.rewards?.badges?.let { badges ->
                    item {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            badges.forEach { b -> Pill((if (b.earned) "🏅 " else "🔒 ") + label(BADGES, b.id), if (b.earned) Tilawa.colors.gold else Tilawa.colors.muted, if (b.earned) Tilawa.colors.goldSoft else Tilawa.colors.surface2) }
                        }
                    }
                }
                item { ChildCertificates(id, statuses) }
                item { ChildTeachers(id) }
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        SectionTitle(t(T.quran)); Spacer(Modifier.weight(1f))
                        FilterChip(!showAll, { showAll = false }, label = { Text(t(T3.juzAmma)) }); Spacer(Modifier.size(6.dp))
                        FilterChip(showAll, { showAll = true }, label = { Text(t(T3.all)) })
                    }
                }
                val list = if (showAll) SURAHS else SURAHS.filter { it.number >= 78 }.reversed()
                items(list, key = { it.number }) { s ->
                    val status = statuses[s.number]
                    Card {
                        ListRow({
                            // Tap cycles: not started → learning → memorized → not started.
                            val next = when (status) { null -> "LEARNING"; "LEARNING" -> "MEMORIZED"; else -> null }
                            if (next == null) statuses.remove(s.number) else statuses[s.number] = next
                            scope.launch { runCatching { AppState.api.setChildSurah(id, s.number, next) }.onSuccess { st.reload() } }
                        }) {
                            Text(when (status) { "MEMORIZED" -> "✅"; "LEARNING" -> "📝"; else -> "⬜" }, fontSize = 20.sp)
                            Text(if (ar) s.nameAr else s.nameTranslit, Modifier.weight(1f), fontFamily = if (ar) quranFont() else null, fontSize = 18.sp)
                            Text(when (status) { "MEMORIZED" -> t(T3.memorized); "LEARNING" -> t(T3.learning); else -> "" }, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
    }
    pinStep?.let { step ->
        PinDialog(setting = step == "set", onDismiss = { pinStep = null }) { pinStep = null; nav.push(Screen.KidsMode(id)) }
    }
    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text(t(T3.delete)) },
        confirmButton = { TextButton(onClick = { confirmDelete = false; scope.launch { runCatching { AppState.api.deleteChild(id) }.onSuccess { nav.pop() } } }) { Text(t(T3.delete), color = Tilawa.colors.danger) } },
        dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text(t(T.cancel)) } },
    )
}

/** Sets the parent PIN (first time) or checks it (to enter / leave kids mode). The number pad opens at once. */
@Composable
private fun PinDialog(setting: Boolean, exit: Boolean = false, onDismiss: () -> Unit, onOk: () -> Unit) {
    val scope = rememberCoroutineScope()
    var pin by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    fun submit() {
        if (pin.length < 4 || busy) return
        busy = true
        val ar = AppState.lang.value != "en"
        // Without internet the PIN is checked on the device (KidsPin keeps a hash of the PIN once this device has
        // seen it), so a parent can always leave kids mode. Online, the server decides.
        fun offline(): Boolean {
            if (setting) return false
            val wait = com.tilawaspace.app.data.KidsPin.waitSeconds()
            if (wait > 0) { error = if (ar) "انتظر $wait ثانية ثم حاول مرة أخرى." else "Wait $wait seconds and try again."; pin = ""; return true }
            when (com.tilawaspace.app.data.KidsPin.check(pin)) {
                true -> onOk()
                false -> { error = if (ar) "الرقم السري غير صحيح." else "Wrong PIN."; pin = "" }
                null -> { error = if (ar) "اتصل بالإنترنت مرة واحدة ليتعرّف هذا الجهاز على الرقم السري، وبعدها يمكنك الخروج دون إنترنت." else "Connect to the internet once so this device learns the PIN; after that you can leave without internet."; pin = "" }
            }
            return true
        }
        scope.launch {
            if (!com.tilawaspace.app.Network.online.value && offline()) { busy = false; return@launch }
            val entered = pin
            runCatching { if (setting) AppState.api.setPin(entered) else AppState.api.verifyPin(entered) }
                .onSuccess { com.tilawaspace.app.data.KidsPin.remember(entered); onOk() }
                .onFailure { e ->
                    // No answer from the server (no network, timeout, server down): check on the device instead.
                    val noServer = e !is com.tilawaspace.app.data.ApiException || e.status >= 500 || e.status == 408
                    if (!(noServer && offline())) { error = e.userMessage(); pin = "" }
                }
            busy = false
        }
    }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(t(T3.enterPin)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                if (setting) Text(t(T3.setPin), style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                PinBoxes(pin, { pin = it; error = null }, error = error != null, maxLength = if (setting) 4 else 6)
                error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center) }
            }
        },
        confirmButton = { Button(enabled = (if (setting) pin.length == 4 else pin.length >= 4) && !busy, onClick = { submit() }) { Text(if (exit) (if (isAr()) "خروج" else "Exit") else t(T.verify)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}

// ── Kids mode ──

private data class Question(val prompt: String, val options: List<String>, val answer: Int, val big: String? = null)

private fun makeQuestions(game: String, ar: Boolean): List<Question> {
    val rnd = Random.Default
    fun name(n: Int) = SURAHS[n - 1].let { if (ar) it.nameAr else it.nameTranslit }
    // Kids' questions stay in Juz Amma and the first surahs, which children learn first.
    val pool = (listOf(1) + (78..114)).toList()
    return List(8) {
        when (game) {
            "SURAH_ORDER" -> {
                val (a, b) = pool.shuffled(rnd).take(2)
                val opts = listOf(a, b)
                Question(if (ar) "أي سورة تأتي أولًا في المصحف؟" else "Which surah comes first in the mushaf?", opts.map(::name), opts.indexOf(minOf(a, b)))
            }
            "NEXT_SURAH" -> {
                val n = (78..113).random(rnd)
                val wrong = pool.filter { it != n + 1 && it != n }.shuffled(rnd).take(2)
                val opts = (wrong + (n + 1)).shuffled(rnd)
                Question((if (ar) "ما السورة التي بعد سورة " else "Which surah comes after ") + name(n) + "؟", opts.map(::name), opts.indexOf(n + 1))
            }
            "AYAH_COUNT" -> {
                val n = pool.random(rnd)
                val right = SURAHS[n - 1].ayahs
                val opts = (setOf(right) + generateSequence { (right + rnd.nextInt(-6, 7)).coerceAtLeast(3) }.filter { it != right }.distinct().take(2)).toList().shuffled(rnd)
                Question((if (ar) "كم عدد آيات سورة " else "How many ayahs are in ") + name(n) + "؟", opts.map { it.toString() }, opts.indexOf(right))
            }
            else -> { // COUNTING
                val count = rnd.nextInt(2, 10)
                val e = listOf("⭐", "🌙", "🌸", "🍎", "🐟").random(rnd)
                val opts = (setOf(count) + generateSequence { rnd.nextInt(1, 11) }.filter { it != count }.distinct().take(2)).toList().shuffled(rnd)
                Question(if (ar) "كم عددها؟" else "How many?", opts.map { it.toString() }, opts.indexOf(count), big = e.repeat(count))
            }
        }
    }
}

/** Full-screen kids mode: safe games only, leaving needs the parent's PIN. */
@Composable
fun KidsModeScreen(childId: String) {
    val nav = nav()
    val ar = isAr()
    val scope = rememberCoroutineScope()
    var game by remember { mutableStateOf(com.tilawaspace.app.data.Demo.kidsOpen?.substringBefore(":")?.uppercase()) }
    var askExit by remember { mutableStateOf(false) }
    var lastResult by remember { mutableStateOf<String?>(null) }
    PlatformBackHandler(enabled = true) { if (game != null) game = null else askExit = true }
    // Kids mode stays on (closing the app, notifications, links) until the parent's PIN.
    LaunchedEffect(childId) { com.tilawaspace.app.data.KidsLock.enter(childId) }
    val board = rememberLoad(childId to lastResult) { AppState.api.child(childId) }
    Column(Modifier.fillMaxSize().background(KidBg).statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            KidIcon("kid", 34.dp); Spacer(Modifier.width(8.dp)); Text(t(T3.kidsMode), fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Color(0xFF3D2C00), modifier = Modifier.weight(1f))
            TextButton(onClick = { if (game != null) game = null else askExit = true }) { Text(if (game != null) t(T.back) else t(T3.exitKids), color = Color(0xFF8A5A00)) }
        }
        val g = game
        if (g == null) {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                board.data?.let { env ->
                    Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                KidAvatar(env.child.avatar, 34.dp, env.child.photoUrl); Spacer(Modifier.width(8.dp))
                                Text(env.child.name, fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00))
                            }
                            env.rewards?.let { RewardsRow(it) }
                            env.rewards?.badges?.filter { it.earned }?.takeIf { it.isNotEmpty() }?.let { b -> val lang = LocalLang.current; Text("🏅 " + b.joinToString(" · ") { BADGES[it.id]?.get(lang) ?: it.id }, textAlign = TextAlign.Center, color = Color(0xFF8A5A00), style = MaterialTheme.typography.bodySmall) }
                        }
                    }
                }
                lastResult?.let { Text(it, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFF0F5F4A), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth()) }
                // The two big corners: the teaching mushaf and the stories.
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    KidsFeatureTile("mushaf", if (ar) "المصحف المعلّم" else "Teaching mushaf", if (ar) "استمع وردّد خلف الشيخ" else "Listen and repeat",
                        listOf(Color(0xFF1D8A6A), Color(0xFF0B5240)), Modifier.weight(1f)) { game = "LISTEN"; lastResult = null }
                    KidsFeatureTile("stories", if (ar) "قصص وعِبَر" else "Stories", if (ar) "الأنبياء والسيرة والأخلاق" else "Prophets, Seerah, manners",
                        listOf(Color(0xFF9A6AB8), Color(0xFF5B3D96)), Modifier.weight(1f)) { game = "STORIES"; lastResult = null }
                }
                Row(verticalAlignment = Alignment.CenterVertically) { KidIcon("games", 32.dp); Spacer(Modifier.width(8.dp)); Text(if (ar) "ألعاب تعلّم" else "Learning games", fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Color(0xFF3D2C00)) }
                listOf(
                    Triple("SURAH_ORDER", "🔢", T3.gameSurahOrder), Triple("NEXT_SURAH", if (ar) "⬅️" else "➡️", T3.gameNextSurah),
                    Triple("AYAH_COUNT", "📖", T3.gameAyahCount), Triple("MEMORY_MATCH", "🃏", Str("بطاقات الذاكرة", "Memory match")),
                    Triple("COUNTING", "🍎", T3.gameCounting),
                    Triple("LETTERS", "🔤", Str("الحروف", "Letters")), Triple("PATTERNS", "🔁", Str("الأنماط", "Patterns")),
                    Triple("ODD_ONE_OUT", "🧐", Str("المختلف", "Odd one out")), Triple("SEQUENCE", "🔢", Str("تسلسل الأرقام", "Number sequence")),
                    Triple("MANNERS", "🤲", Str("الآداب", "Good manners")),
                ).chunked(2).forEachIndexed { row, pair ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        pair.forEachIndexed { k, (id, e, title) ->
                            val tint = GAME_TINTS[(row * 2 + k) % GAME_TINTS.size]
                            Surface(color = tint, shape = RoundedCornerShape(22.dp), shadowElevation = 2.dp, modifier = Modifier.weight(1f).tvClickable(RoundedCornerShape(22.dp), zoom = 1.04f) { game = id; lastResult = null }) {
                                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    KidIcon(id, 52.dp)
                                    Text(t(title), fontSize = 17.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), maxLines = 2)
                                }
                            }
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
        } else if (g == "STORIES") {
            KidsStoriesCorner(childId)
        } else if (g == "LISTEN") {
            KidsListen()
        } else if (g == "MEMORY_MATCH") {
            MemoryMatch(ar) { score, total ->
                scope.launch {
                    val res = runCatching { AppState.api.saveGame(childId, g, score, total) }.getOrNull()
                    lastResult = "${"⭐".repeat((res?.stars ?: 0).coerceAtLeast(0))}  $score / $total"
                    game = null
                }
            }
        } else {
            GamePlay(g, ar) { score, total ->
                scope.launch {
                    val res = runCatching { AppState.api.saveGame(childId, g, score, total) }.getOrNull()
                    val stars = res?.stars ?: 0
                    if (stars >= 2) com.tilawaspace.app.data.AppStore.goodMoment()
                    lastResult = "${"⭐".repeat(stars.coerceAtLeast(0))}  $score / $total" + (res?.newBadges?.takeIf { it.isNotEmpty() }?.let { "\n🏅 " + it.joinToString { b -> BADGES[b]?.get(if (ar) "ar" else "en") ?: b } } ?: "")
                    game = null
                }
            }
        }
    }
    if (askExit) PinDialog(setting = false, exit = true, onDismiss = { askExit = false }) {
        askExit = false
        com.tilawaspace.app.data.KidsLock.exit()
        if (nav.current is Screen.KidsMode) nav.pop()
    }
}

@Composable
private fun GamePlay(game: String, ar: Boolean, onFinish: (Int, Int) -> Unit) {
    val questions = remember(game) {
        if (game in setOf("LETTERS", "PATTERNS", "ODD_ONE_OUT", "SEQUENCE", "MANNERS")) funQuestions(game, ar).map { (p, o, a) -> Question(p, o, a) }
        else makeQuestions(game, ar)
    }
    var index by remember(game) { mutableIntStateOf(0) }
    var score by remember(game) { mutableIntStateOf(0) }
    var picked by remember(game) { mutableStateOf<Int?>(null) }
    val q = questions[index]
    LaunchedEffect(picked) {
        if (picked != null) {
            kotlinx.coroutines.delay(900)
            if (index == questions.lastIndex) onFinish(score, questions.size) else { index++; picked = null }
        }
    }
    Column(Modifier.fillMaxSize().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(18.dp)) {
        Text("${index + 1} / ${questions.size}   ⭐ $score", color = Color(0xFF8A5A00), fontWeight = FontWeight.Bold)
        q.big?.let { Text(it, fontSize = 36.sp, textAlign = TextAlign.Center, lineHeight = 48.sp) }
        Text(q.prompt, fontSize = 24.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, color = Color(0xFF3D2C00), fontFamily = if (ar) quranFont() else null)
        Spacer(Modifier.height(8.dp))
        q.options.forEachIndexed { i, opt ->
            val color = when {
                picked == null -> Color.White
                i == q.answer -> Color(0xFFB7E4C7)
                i == picked -> Color(0xFFF8C4C4)
                else -> Color.White
            }
            Surface(
                color = color, shape = RoundedCornerShape(20.dp), shadowElevation = 2.dp,
                modifier = Modifier.fillMaxWidth().tvClickable(RoundedCornerShape(20.dp), enabled = picked == null, zoom = 1.03f) { picked = i; if (i == q.answer) score++ },
            ) {
                Text(opt, Modifier.padding(20.dp), fontSize = 24.sp, textAlign = TextAlign.Center, fontFamily = if (ar) quranFont() else null, color = Color(0xFF3D2C00))
            }
        }
        picked?.let { Text(if (it == q.answer) t(T3.wellDone) else t(T3.tryAgain), fontSize = 22.sp, fontWeight = FontWeight.Bold, color = if (it == q.answer) Tilawa.colors.brand else Tilawa.colors.danger) }
    }
}


private data class JuzMilestone(val id: String, val from: Int, val to: Int, val count: Int)
private val JUZ_AMMA_MILESTONES = listOf(
    JuzMilestone("j30_3", 112, 114, 3),
    JuzMilestone("j30_10", 105, 114, 10),
    JuzMilestone("j30", 78, 114, 37),
)
private val PARENT_CERT_TYPES = listOf("MEMORIZATION", "ACHIEVEMENT", "COMMITMENT", "LEVEL_COMPLETION")

private fun certTypeName(type: String, ar: Boolean) = when (type) {
    "MEMORIZATION" -> if (ar) "شهادة حفظ" else "Memorization Certificate"
    "ACHIEVEMENT" -> if (ar) "شهادة إنجاز" else "Certificate of Achievement"
    "COMMITMENT" -> if (ar) "شهادة التزام" else "Certificate of Commitment"
    "LEVEL_COMPLETION" -> if (ar) "شهادة إتمام مستوى" else "Level Completion Certificate"
    else -> type
}

private fun milestoneLabel(m: JuzMilestone, ar: Boolean) = when (m.count) {
    3 -> if (ar) "أول ٣ سور من جزء عمّ" else "First 3 surahs of Juz ʿAmma"
    10 -> if (ar) "أول ١٠ سور من جزء عمّ" else "First 10 surahs of Juz ʿAmma"
    else -> if (ar) "جزء عمّ كاملاً" else "Complete Juz ʿAmma"
}

private fun canIssueCert(type: String, memorizedCount: Int, milestonesReached: Int): Boolean = when (type) {
    "MEMORIZATION" -> milestonesReached > 0
    "LEVEL_COMPLETION" -> milestonesReached > 0
    "ACHIEVEMENT" -> memorizedCount >= 3
    "COMMITMENT" -> memorizedCount >= 1
    else -> false
}

private fun certLockHintMobile(type: String, memorizedCount: Int, ar: Boolean) = when (type) {
    "MEMORIZATION" -> if (ar) "أكمل حفظ أحد مراحل جزء عمّ أولاً" else "Complete a Juz ʿAmma milestone first"
    "LEVEL_COMPLETION" -> if (ar) "أكمل حفظ أحد المراحل أولاً" else "Complete a milestone first"
    "ACHIEVEMENT" -> if (ar) "أكمل حفظ ٣ سور على الأقل ($memorizedCount/٣)" else "Memorize at least 3 surahs ($memorizedCount/3)"
    "COMMITMENT" -> if (ar) "يحتاج تقدم في الحفظ أولاً" else "Needs some memorization progress"
    else -> ""
}

@Composable
private fun ChildCertificates(childId: String, surahStatuses: Map<Int, String>) {
    val ar = isAr()
    val nav = nav()
    val scope = rememberCoroutineScope()
    var certs by remember { mutableStateOf<List<Certificate>>(emptyList()) }
    var showIssue by remember { mutableStateOf(false) }
    var issueType by remember { mutableStateOf("ACHIEVEMENT") }
    var issueTitle by remember { mutableStateOf("") }
    var issueDesc by remember { mutableStateOf("") }
    var issuing by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(childId) { runCatching { AppState.api.childCertificates(childId) }.onSuccess { certs = it } }

    val memorized = surahStatuses.entries.filter { it.value == "MEMORIZED" }.map { it.key }.toSet()
    val memorizedCount = memorized.size
    val milestonesReached = JUZ_AMMA_MILESTONES.count { m -> (m.from..m.to).all { it in memorized } }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SectionTitle(if (ar) "الشهادات" else "Certificates")
        Text(
            if (ar) "مراحل حفظ جزء عمّ" else "Juz ʿAmma Milestones",
            fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Tilawa.colors.text, modifier = Modifier.padding(top = 4.dp),
        )
        JUZ_AMMA_MILESTONES.forEach { m ->
            val doneCount = memorized.count { it in m.from..m.to }
            val reached = doneCount == m.count
            Surface(color = Tilawa.colors.surface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(if (reached) "🔓" else "🔒", fontSize = 18.sp)
                    Column(Modifier.weight(1f)) {
                        Text(milestoneLabel(m, ar), fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = if (reached) Tilawa.colors.text else Tilawa.colors.muted)
                        if (reached) {
                            Text(if (ar) "مكتملة ✓" else "Completed ✓", fontSize = 12.sp, color = Tilawa.colors.brand)
                        } else {
                            Text("$doneCount / ${m.count}", fontSize = 12.sp, color = Tilawa.colors.muted)
                            LinearProgressIndicator(
                                progress = { doneCount.toFloat() / m.count },
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp).height(4.dp),
                                color = Tilawa.colors.brand, trackColor = Tilawa.colors.surface2,
                            )
                        }
                    }
                }
            }
        }
        Text(
            if (ar) "أنواع الشهادات" else "Certificate Types",
            fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Tilawa.colors.text, modifier = Modifier.padding(top = 4.dp),
        )
        PARENT_CERT_TYPES.forEach { type ->
            val unlocked = canIssueCert(type, memorizedCount, milestonesReached)
            Surface(
                color = if (unlocked) Tilawa.colors.surface else Tilawa.colors.surface2,
                shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth(),
                onClick = {
                    if (unlocked) {
                        issueType = type; issueTitle = certTypeName(type, ar); issueDesc = ""; showIssue = true
                    }
                },
            ) {
                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(if (unlocked) "🔓" else "🔒", fontSize = 18.sp)
                    Column(Modifier.weight(1f)) {
                        Text(certTypeName(type, ar), fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = if (unlocked) Tilawa.colors.text else Tilawa.colors.muted)
                        Text(
                            if (unlocked) (if (ar) "متاحة للإصدار" else "Available to issue")
                            else certLockHintMobile(type, memorizedCount, ar),
                            fontSize = 12.sp, color = Tilawa.colors.muted,
                        )
                    }
                    if (unlocked) Text("→", fontSize = 16.sp, color = Tilawa.colors.brand)
                }
            }
        }
        if (certs.isNotEmpty()) {
            Text(
                if (ar) "الشهادات الصادرة" else "Issued Certificates",
                fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Tilawa.colors.text, modifier = Modifier.padding(top = 4.dp),
            )
            certs.forEach { c ->
                Surface(color = Tilawa.colors.surface, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth(),
                    onClick = { nav.push(Screen.CertificateCheck(c.refNumber)) }) {
                    Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("🏅", fontSize = 20.sp)
                        Column(Modifier.weight(1f)) {
                            Text(c.title, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = Tilawa.colors.text)
                            Text(c.refNumber, fontSize = 12.sp, color = Tilawa.colors.muted)
                        }
                    }
                }
            }
        }
    }

    if (showIssue) AlertDialog(
        onDismissRequest = { showIssue = false },
        title = { Text(if (ar) "إصدار شهادة" else "Issue Certificate") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(certTypeName(issueType, ar), fontWeight = FontWeight.Bold, color = Tilawa.colors.brand)
                OutlinedTextField(value = issueTitle, onValueChange = { issueTitle = it }, label = { Text(if (ar) "العنوان" else "Title") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(value = issueDesc, onValueChange = { issueDesc = it }, label = { Text(if (ar) "وصف الإنجاز" else "Description") }, modifier = Modifier.fillMaxWidth().defaultMinSize(minHeight = 80.dp))
                error?.let { Text(it, color = Tilawa.colors.danger, fontSize = 13.sp) }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                if (issueTitle.isBlank() || issueDesc.isBlank()) { error = if (ar) "أكمل جميع الحقول" else "Fill all fields"; return@TextButton }
                issuing = true; error = null
                scope.launch {
                    runCatching { AppState.api.issueChildCertificate(childId, issueType, issueTitle, issueDesc) }
                        .onSuccess { cert -> certs = listOf(cert) + certs; showIssue = false; nav.push(Screen.CertificateCheck(cert.refNumber)) }
                        .onFailure { error = it.userMessage() }
                    issuing = false
                }
            }, enabled = !issuing) { Text(if (ar) "إصدار" else "Issue") }
        },
        dismissButton = { TextButton(onClick = { showIssue = false }) { Text(t(T.cancel)) } },
    )
}

/** Teachers who linked this child, with recent assessments and the monthly report. */
@Composable
private fun ChildTeachers(childId: String) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val st = rememberLoad("ov-$childId") { AppState.api.childOverview(childId) }
    val list = st.data?.enrollments.orEmpty()
    if (list.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        SectionTitle(t(T7.teachersOfChild))
        list.forEach { e ->
            Card {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Avatar(e.teacher?.displayName ?: "", e.teacher?.avatarUrl, size = 36.dp)
                        Column(Modifier.weight(1f)) {
                            Text(e.teacher?.displayName ?: "", fontWeight = FontWeight.SemiBold)
                            e.group?.name?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                        }
                        TextButton(onClick = { nav.push(Screen.Report("kids/$childId", e.id)) }) { Text("📊 " + t(T6.report)) }
                    }
                    e.progress.take(3).forEach { p ->
                        Text("• ${SURAHS.getOrNull(p.surahNumber - 1)?.nameAr ?: p.surahNumber} ${p.ayahFrom ?: ""}–${p.ayahTo ?: ""}", style = MaterialTheme.typography.bodySmall)
                    }
                    e.assessments.firstOrNull()?.comment?.let { Text("“$it”", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.muted) }
                    e.attendanceThisMonth?.rate?.let { Text("${t(T3.attendanceRate)}: $it%", style = MaterialTheme.typography.bodySmall, color = Tilawa.colors.brand) }
                    e.upcomingLessons.take(2).forEach { l -> Text("📅 ${l.title} · ${com.tilawaspace.app.util.localDateTime(l.startsAt)}", style = MaterialTheme.typography.bodySmall) }
                    if (e.certificates.isNotEmpty()) FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        e.certificates.forEach { c -> Box(Modifier.clickable { nav.push(Screen.CertificateCheck(c.refNumber)) }) { Pill("🏅 ${c.title}", Tilawa.colors.gold, Tilawa.colors.goldSoft) } }
                    }
                    TextButton(onClick = { scope.launch { runCatching { AppState.api.unlinkTeacher(childId, e.id) }; st.reload() } }) {
                        Text(if (isAr()) "إيقاف المتابعة مع هذا المعلم" else "Stop following with this teacher", color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

// ── Fun & learning games (no Quran text) ──

private val LETTERS = listOf("أ" to "ألف", "ب" to "باء", "ت" to "تاء", "ث" to "ثاء", "ج" to "جيم", "ح" to "حاء", "خ" to "خاء", "د" to "دال", "ذ" to "ذال", "ر" to "راء", "ز" to "زاي", "س" to "سين", "ش" to "شين", "ص" to "صاد", "ض" to "ضاد", "ط" to "طاء", "ظ" to "ظاء", "ع" to "عين", "غ" to "غين", "ف" to "فاء", "ق" to "قاف", "ك" to "كاف", "ل" to "لام", "م" to "ميم", "ن" to "نون", "ه" to "هاء", "و" to "واو", "ي" to "ياء")

private val ODD_SETS = listOf(
    listOf("🍎", "🍌", "🍇") to "🚗", listOf("🐱", "🐶", "🐰") to "🌳", listOf("☀️", "🌙", "⭐") to "🍕",
    listOf("🚗", "🚌", "🚲") to "🐟", listOf("🌸", "🌻", "🌷") to "⚽", listOf("✏️", "📏", "📚") to "🍦",
)

private val MANNERS = listOf(
    Triple("ماذا نقول قبل الأكل؟", "What do we say before eating?", listOf("بسم الله" to "Bismillah", "شكرًا" to "Thank you", "مع السلامة" to "Goodbye")),
    Triple("ماذا نقول بعد الأكل؟", "What do we say after eating?", listOf("الحمد لله" to "Alhamdulillah", "صباح الخير" to "Good morning", "بسم الله" to "Bismillah")),
    Triple("بماذا نحيّي الناس؟", "How do we greet people?", listOf("السلام عليكم" to "Assalamu alaykum", "تصبح على خير" to "Good night", "عفوًا" to "You're welcome")),
    Triple("ماذا نقول إذا عطسنا؟", "What do we say when we sneeze?", listOf("الحمد لله" to "Alhamdulillah", "بسم الله" to "Bismillah", "آمين" to "Ameen")),
    Triple("ماذا نفعل إذا أخطأنا في حق أحد؟", "What do we do if we wrong someone?", listOf("نعتذر" to "Say sorry", "نضحك" to "Laugh", "نهرب" to "Run away")),
    Triple("بأي يد نأكل؟", "Which hand do we eat with?", listOf("اليمنى" to "The right hand", "اليسرى" to "The left hand", "لا يهم" to "It doesn't matter")),
    Triple("ماذا نقول قبل النوم؟", "What do we say before sleeping?", listOf("باسمك اللهم أموت وأحيا" to "Bismika Allahumma amutu wa ahya", "صباح النور" to "Good morning", "شكرًا" to "Thanks")),
    Triple("كيف نعامل والدينا؟", "How do we treat our parents?", listOf("بالبر والاحترام" to "With kindness and respect", "بالصراخ" to "By shouting", "نتجاهلهم" to "We ignore them")),
)

/** Questions for the fun games (Arabic letters, patterns, odd one out, number sequences, good manners). */
internal fun funQuestions(game: String, ar: Boolean): List<Triple<String, List<String>, Int>> {
    val rnd = Random.Default
    fun <T> withAnswer(right: T, wrong: List<T>): Pair<List<T>, Int> { val opts = (wrong + right).shuffled(rnd); return opts to opts.indexOf(right) }
    return List(8) {
        when (game) {
            "LETTERS" -> {
                val (l, name) = LETTERS.random(rnd)
                val (opts, i) = withAnswer(name, LETTERS.filter { it.second != name }.shuffled(rnd).take(2).map { it.second })
                Triple((if (ar) "ما اسم هذا الحرف؟  " else "What is this letter called?  ") + l, opts, i)
            }
            "PATTERNS" -> {
                val (a, b) = listOf("🔴", "🔵", "🟢", "🟡", "⭐", "🌙").shuffled(rnd).take(2)
                val seq = listOf(a, b, a, b, a)
                val (opts, i) = withAnswer(b, listOf(a, listOf("🟣", "🟠").random(rnd)))
                Triple((if (ar) "ما التالي؟  " else "What comes next?  ") + seq.joinToString(" "), opts, i)
            }
            "ODD_ONE_OUT" -> {
                val (set, odd) = ODD_SETS.random(rnd)
                val opts = (set + odd).shuffled(rnd)
                Triple(if (ar) "أيّها مختلف؟" else "Which one is different?", opts, opts.indexOf(odd))
            }
            "SEQUENCE" -> {
                val start = rnd.nextInt(1, 10); val step = rnd.nextInt(1, 4)
                val seq = List(4) { start + it * step }
                val right = start + 4 * step
                val (opts, i) = withAnswer(right.toString(), listOf((right + step).toString(), (right - 1).toString()))
                Triple((if (ar) "ما الرقم التالي؟  " else "Next number?  ") + seq.joinToString(" ، "), opts, i)
            }
            else -> { // MANNERS
                val (qa, qe, answers) = MANNERS.random(rnd)
                val opts = answers.shuffled(rnd)
                Triple(if (ar) qa else qe, opts.map { if (ar) it.first else it.second }, opts.indexOf(answers[0]))
            }
        }
    }
}

/**
 * The teaching mushaf (المصحف المعلّم): pick a surah, the sheikh reads and the child repeats. Repeat each ayah,
 * the whole range, or from ayah X to Y, with an optional pause for the child's turn. Its own player: leaving
 * this corner (or kids mode) stops it, and it never plays in the main app.
 */
@Composable
internal fun KidsListen() {
    val ar = isAr()
    var surah by remember { mutableStateOf(com.tilawaspace.app.data.Demo.kidsOpen?.takeIf { it.startsWith("listen:") }?.substringAfter(":")?.toIntOrNull()?.also { com.tilawaspace.app.data.Demo.kidsOpen = null }) }
    androidx.compose.runtime.DisposableEffect(Unit) { onDispose { com.tilawaspace.app.data.KidsQuran.stop() } }
    PlatformBackHandler(enabled = surah != null) { com.tilawaspace.app.data.KidsQuran.stop(); surah = null }
    val sel = surah
    if (sel == null) {
        var voice by remember { mutableStateOf(com.tilawaspace.app.data.KidsQuran.voice) }
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) { KidIcon("mushaf", 40.dp); Spacer(Modifier.width(10.dp)); Text(if (ar) "المصحف المعلّم" else "The teaching mushaf", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00)) }
                        Text(if (ar) "اختر الشيخ ثم السورة، واستمع وردّد خلفه" else "Pick the sheikh, then a surah — listen and repeat after him", color = Color(0xFF8A5A00))
                        com.tilawaspace.app.data.KidsQuran.VOICES.forEach { v ->
                            val on = v.id == voice.id
                            Surface(
                                color = if (on) Color(0xFFFFF1C9) else Color(0xFFFFFBF0), shape = RoundedCornerShape(16.dp),
                                border = androidx.compose.foundation.BorderStroke(2.dp, if (on) Color(0xFFE8B23A) else Color(0x22000000)),
                                modifier = Modifier.fillMaxWidth().tvClickable(RoundedCornerShape(16.dp), zoom = 1.02f) { voice = v; com.tilawaspace.app.data.KidsQuran.voice = v },
                            ) {
                                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Box(
                                        Modifier.size(22.dp).clip(CircleShape)
                                            .background(if (on) Color(0xFF1F8A74) else Color.Transparent)
                                            .border(2.dp, if (on) Color(0xFF1F8A74) else Color(0xFFCCCCCC), CircleShape),
                                        contentAlignment = Alignment.Center,
                                    ) { if (on) Text("✓", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold, lineHeight = 14.sp) }
                                    Column {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(if (ar) v.ar else v.en, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                                            if (v.id == "minshawi_kids") Text(
                                                if (ar) "⭐ موصى به" else "⭐ Recommended", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color.White,
                                                modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0xFF0F5F4A)).padding(horizontal = 6.dp, vertical = 1.dp),
                                            )
                                        }
                                        Text(if (ar) v.hintAr else v.hintEn, fontSize = 13.sp, color = Color(0xFF8A5A00))
                                    }
                                }
                            }
                        }
                    }
                }
            }
            items((listOf(1) + (114 downTo 67)).map { SURAHS[it - 1] }) { s ->
                Surface(color = Color.White, shape = RoundedCornerShape(20.dp), shadowElevation = 1.dp, modifier = Modifier.fillMaxWidth().tvClickable(RoundedCornerShape(20.dp), zoom = 1.02f) { surah = s.number }) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        androidx.compose.material3.Icon(PhF.Play, null, tint = Color(0xFFE8B23A), modifier = Modifier.size(26.dp))
                        Text(if (ar) "سورة ${s.nameAr}" else s.nameTranslit, fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), fontFamily = if (ar) quranFont() else null, modifier = Modifier.weight(1f))
                        Text(if (ar) "${arabicDigits(s.ayahs)} آيات" else "${s.ayahs} ayahs", color = Color(0xFF8A5A00), fontSize = 14.sp)
                    }
                }
            }
        }
    } else KidsTeacher(sel) { com.tilawaspace.app.data.KidsQuran.stop(); surah = null }
}

/** One surah in the teaching mushaf: the ayah being read, play/pause, and the repetition settings. */
@Composable
private fun KidsTeacher(n: Int, onBack: () -> Unit) {
    val ar = isAr()
    val info = SURAHS[n - 1]
    val st by com.tilawaspace.app.data.KidsQuran.state.collectAsState()
    var from by remember { mutableIntStateOf(1) }
    var to by remember { mutableIntStateOf(info.ayahs) }
    val voiceId = com.tilawaspace.app.data.KidsQuran.voiceFor(com.tilawaspace.app.data.KidsQuran.voice, n).id
    val minRepeat = if (voiceId == "muaiqly_teach") 3 else 1
    var ayahRepeat by remember(minRepeat) { mutableIntStateOf(minRepeat) }
    var rangeRepeat by remember { mutableIntStateOf(1) }
    val showPauseToggle = voiceId != "husary_muallim"
    var pause by remember { mutableStateOf(false) }
    var text by remember { mutableStateOf<List<String>>(emptyList()) }
    LaunchedEffect(n) { text = runCatching { com.tilawaspace.app.data.QuranText.get(n).ayahs }.getOrDefault(emptyList()) }
    fun plan() = com.tilawaspace.app.data.KidsQuran.Plan(n, from, to, ayahRepeat, rangeRepeat, pause)
    val playing = st?.playing == true
    // The screen stays on while the sheikh reads (a TV or a phone left on the table).
    if (playing) com.tilawaspace.app.KeepScreenOn()
    // The remote's play key starts this surah when nothing plays yet.
    val startNow by androidx.compose.runtime.rememberUpdatedState { com.tilawaspace.app.data.KidsQuran.start(plan()) }
    androidx.compose.runtime.DisposableEffect(Unit) {
        com.tilawaspace.app.data.RemoteKeys.startHere = { startNow() }
        onDispose { com.tilawaspace.app.data.RemoteKeys.startHere = null }
    }
    // A change while it plays restarts from the current ayah with the new settings.
    fun changed() { st?.takeIf { it.playing }?.let { s -> com.tilawaspace.app.data.KidsQuran.start(plan(), s.ayah.coerceIn(from, to)) } }
    val brown = Color(0xFF3D2C00); val gold = Color(0xFF8A5A00)
    androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxSize()) {
    val wide = maxWidth >= 800.dp
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(if (wide) 28.dp else 16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = onBack) { Text(if (ar) "→ السور" else "← Surahs", color = gold) }
            Spacer(Modifier.weight(1f))
            Text(if (ar) "سورة ${info.nameAr}" else info.nameTranslit, fontSize = 24.sp, fontWeight = FontWeight.Bold, color = brown, fontFamily = if (ar) quranFont() else null)
        }
        // A small hint: who reads it (the chosen sheikh, or Al-Husary where he didn't record this surah).
        run {
            val chosen = com.tilawaspace.app.data.KidsQuran.voice
            val v = com.tilawaspace.app.data.KidsQuran.voiceFor(chosen, n)
            Text(
                (if (ar) v.ar else v.en) + if (v.id != chosen.id) (if (ar) " · هذه السورة غير مسجّلة بصوت ${chosen.ar}" else " · not recorded by ${chosen.en}") else "",
                color = gold, fontSize = 13.sp, modifier = Modifier.fillMaxWidth().padding(top = 0.dp), textAlign = TextAlign.Center,
            )
        }
        // A TV or a tablet: the ayah on one side, the settings on the other (no scrolling on a big screen).
        val wideReader: @Composable (Modifier) -> Unit = { m ->
            Box(m) {
                // The ayah being read, big and clear.
                Surface(color = Color.White, shape = RoundedCornerShape(28.dp), shadowElevation = 2.dp, modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        // The teaching circle: the sheikh glows while he reads; with the voices that have children, they
                        // repeat in the second half of each recording, so the children glow then (and in the pause to repeat).
                        val withKids = com.tilawaspace.app.data.KidsQuran.voiceFor(com.tilawaspace.app.data.KidsQuran.voice, n).id.let { it == "minshawi_kids" || it == "azazi_kids" }
                        var kidsHalf by remember { mutableStateOf(false) }
                        LaunchedEffect(playing, st?.ayah, st?.ayahRound, withKids) {
                            kidsHalf = false
                            if (playing && withKids) while (true) { // the basmala too: the children repeat it as well
                                kidsHalf = com.tilawaspace.app.data.KidsQuran.progress() > 0.5f
                                kotlinx.coroutines.delay(120)
                            }
                        }
                        Halaqa(
                            when {
                                st?.yourTurn == true -> HalaqaMode.Kids
                                playing -> if (kidsHalf) HalaqaMode.Kids else HalaqaMode.Sheikh
                                else -> HalaqaMode.Idle
                            },
                            Modifier.widthIn(max = 1000.dp),
                        )
                        val a = st?.ayah ?: from
                        val line = if (st?.ayah == 0) "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" else text.getOrNull(a - 1) ?: ""
                        Text(line, fontFamily = quranFont(), fontSize = if (wide) 40.sp else 28.sp, lineHeight = if (wide) 72.sp else 52.sp, textAlign = TextAlign.Center, color = brown, modifier = Modifier.fillMaxWidth())
                        st?.let { s ->
                            Text(
                                when {
                                    s.failed -> if (ar) "تعذّر تشغيل الصوت — تأكد من الإنترنت" else "Couldn't play — check the internet"
                                    s.yourTurn -> if (ar) "دورك! ردّد الآية" else "Your turn! Repeat the ayah"
                                    s.ayah == 0 -> if (ar) "البسملة" else "Bismillah"
                                    else -> (if (ar) "الآية ${arabicDigits(s.ayah)} من ${arabicDigits(s.plan.to)}" else "Ayah ${s.ayah} of ${s.plan.to}") +
                                        (if (s.plan.ayahRepeat > 1) (if (ar) " · المرة ${arabicDigits(s.ayahRound)} من ${arabicDigits(s.plan.ayahRepeat)}" else " · time ${s.ayahRound} of ${s.plan.ayahRepeat}") else "") +
                                        (if (s.plan.rangeRepeat != 1) (if (ar) " · الجولة ${arabicDigits(s.rangeRound)}" else " · round ${s.rangeRound}") else "")
                                },
                                color = if (s.yourTurn) Color(0xFF1F8A74) else gold, fontWeight = FontWeight.Bold, fontSize = if (s.yourTurn) 20.sp else 15.sp, textAlign = TextAlign.Center,
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                shape = androidx.compose.foundation.shape.CircleShape, color = Color(0xFFE8B23A), shadowElevation = 3.dp,
                                modifier = Modifier.size(84.dp).tvClickable(androidx.compose.foundation.shape.CircleShape, zoom = 1.1f) {
                                    when {
                                        playing -> com.tilawaspace.app.data.KidsQuran.pause()
                                        st != null && st?.failed != true && (st?.ayah ?: 0) in from..to -> com.tilawaspace.app.data.KidsQuran.resume()
                                        else -> com.tilawaspace.app.data.KidsQuran.start(plan())
                                    }
                                },
                            ) { Box(contentAlignment = Alignment.Center) { androidx.compose.material3.Icon(if (playing) PhF.Pause else PhF.Play, null, tint = Color.White, modifier = Modifier.size(40.dp)) } }
                            if (st != null) Surface(shape = androidx.compose.foundation.shape.CircleShape, color = Color.White, shadowElevation = 2.dp, modifier = Modifier.size(56.dp).tvClickable(androidx.compose.foundation.shape.CircleShape, zoom = 1.1f) { com.tilawaspace.app.data.KidsQuran.stop() }) {
                                Box(contentAlignment = Alignment.Center) { androidx.compose.material3.Icon(PhF.Stop, null, tint = Color(0xFF8A5A00), modifier = Modifier.size(24.dp)) }
                            }
                        }
                    }
                }
            }
        }
        val wideSettings: @Composable (Modifier) -> Unit = { m ->
            Box(m) {
                // Repetition settings.
                Surface(color = Color.White, shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) { KidIcon("repeat", 30.dp); Spacer(Modifier.width(8.dp)); Text(if (ar) "التكرار" else "Repeat", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = brown) }
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            KidStepper(if (ar) "من آية" else "From ayah", from, 1, to, ar, Modifier.weight(1f)) { from = it; changed() }
                            KidStepper(if (ar) "إلى آية" else "To ayah", to, from, info.ayahs, ar, Modifier.weight(1f)) { to = it; changed() }
                        }
                        KidChoices(if (ar) "تكرار كل آية" else "Repeat each ayah", listOf(minRepeat, minRepeat.coerceAtLeast(2), 3, 5, 6).distinct().sorted(), ayahRepeat, ar) { ayahRepeat = it.coerceAtLeast(minRepeat); changed() }
                        KidChoices(if (ar) "تكرار المقطع كله" else "Repeat the whole part", listOf(1, 2, 3, 0), rangeRepeat, ar) { rangeRepeat = it; changed() }
                        if (showPauseToggle) Row(Modifier.fillMaxWidth().tvClickable(RoundedCornerShape(16.dp), zoom = 1.02f) { pause = !pause; com.tilawaspace.app.data.KidsQuran.setPause(pause) }.padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(if (ar) "🎤 مهلة للترديد" else "🎤 Time to repeat", fontWeight = FontWeight.Bold, color = brown)
                                Text(if (ar) "سكوت بعد كل آية بطولها ليردّدها الطفل" else "A pause after each ayah, as long as it, for the child to repeat", fontSize = 13.sp, color = gold)
                            }
                            // The whole row switches it (one stop for a TV remote, a big target for a child's finger).
                            androidx.compose.material3.Switch(
                                checked = pause, onCheckedChange = null,
                                // Kids mode keeps its own light palette in dark mode too, so the switch has fixed, clear colours.
                                colors = androidx.compose.material3.SwitchDefaults.colors(
                                    checkedThumbColor = Color.White, checkedTrackColor = Color(0xFF1F8A74), checkedBorderColor = Color(0xFF1F8A74),
                                    uncheckedThumbColor = Color.White, uncheckedTrackColor = Color(0xFFCCCCCC), uncheckedBorderColor = Color(0xFFB0B0B0),
                                ),
                            )
                        }
                    }
                }
            }
        }
        if (wide) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(18.dp), verticalAlignment = Alignment.Top) {
            wideReader(Modifier.weight(1.25f))
            wideSettings(Modifier.weight(1f))
        } else {
            wideReader(Modifier.fillMaxWidth())
            wideSettings(Modifier.fillMaxWidth())
        }
    }
    }
}

@Composable
private fun KidStepper(label: String, value: Int, min: Int, max: Int, ar: Boolean, modifier: Modifier, onChange: (Int) -> Unit) {
    Column(modifier.clip(RoundedCornerShape(16.dp)).background(Color(0xFFFFF7E0)).padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, fontSize = 13.sp, color = Color(0xFF8A5A00))
        Row(verticalAlignment = Alignment.CenterVertically) {
            // Big round targets, reachable with a TV remote too.
            Box(Modifier.size(44.dp).tvClickable(androidx.compose.foundation.shape.CircleShape, enabled = value > min, zoom = 1.15f) { if (value > min) onChange(value - 1) }, contentAlignment = Alignment.Center) {
                Text("−", fontSize = 22.sp, color = if (value > min) Color(0xFF0F5F4A) else Color(0x33000000))
            }
            Text(if (ar) arabicDigits(value) else "$value", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), modifier = Modifier.padding(horizontal = 14.dp))
            Box(Modifier.size(44.dp).tvClickable(androidx.compose.foundation.shape.CircleShape, enabled = value < max, zoom = 1.15f) { if (value < max) onChange(value + 1) }, contentAlignment = Alignment.Center) {
                Text("+", fontSize = 22.sp, color = if (value < max) Color(0xFF0F5F4A) else Color(0x33000000))
            }
        }
    }
}

@Composable
private fun KidChoices(label: String, options: List<Int>, value: Int, ar: Boolean, onPick: (Int) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            options.forEach { o ->
                val on = o == value
                Surface(
                    color = if (on) Color(0xFFE8B23A) else Color(0xFFFFF7E0), shape = RoundedCornerShape(50),
                    modifier = Modifier.tvClickable(RoundedCornerShape(50)) { onPick(o) },
                ) {
                    Text(
                        if (o == 0) "∞" else if (ar) "${arabicDigits(o)}×" else "×$o",
                        Modifier.padding(horizontal = 16.dp, vertical = 8.dp), fontWeight = FontWeight.Bold, fontSize = 17.sp,
                        color = if (on) Color.White else Color(0xFF8A5A00),
                    )
                }
            }
        }
    }
}


/**
 * Kids-mode PIN: set it, or change it. Changing needs proof it's the parent: the current PIN — or, if it's
 * forgotten, the account password (accounts with a password) or signing in again with Google (Google accounts).
 */
@Composable
private fun PinCard() {
    val ar = isAr()
    val scope = rememberCoroutineScope()
    val st = rememberLoad("pin") { AppState.api.pinInfo() }
    var open by remember { mutableStateOf(false) }
    Card(Modifier.clickable { open = true }) {
        ListRow(null) {
            Text("🔒", fontSize = 22.sp)
            Column(Modifier.weight(1f)) {
                Text(if (ar) "الرقم السري لوضع الأطفال" else "Kids-mode PIN", fontWeight = FontWeight.SemiBold)
                Text(if (st.data?.hasPin == true) (if (ar) "مفعّل — اضغط للتغيير" else "Set — tap to change") else (if (ar) "غير مفعّل — اضغط للإعداد" else "Not set — tap to set"), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
    if (open) {
        val info = st.data
        val change = info?.hasPin == true
        // Steps: "proof" (current PIN, or a fallback) → "new" (the new PIN).
        var step by remember { mutableStateOf(if (change) "proof" else "new") }
        var forgot by remember { mutableStateOf(false) }
        var viaGoogle by remember { mutableStateOf(false) }
        var current by remember { mutableStateOf("") }
        var password by remember { mutableStateOf("") }
        var googleToken by remember { mutableStateOf<String?>(null) }
        var pin by remember { mutableStateOf("") }
        var error by remember { mutableStateOf<String?>(null) }
        var busy by remember { mutableStateOf(false) }
        AlertDialog(
            onDismissRequest = { open = false },
            title = { Text(if (step == "new") (if (change) (if (ar) "الرقم السري الجديد" else "New PIN") else t(T3.enterPin)) else (if (ar) "تأكيد أنك وليّ الأمر" else "Confirm it's you")) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    when {
                        step == "new" -> {
                            Text(t(T3.setPin), style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                            PinBoxes(pin, { pin = it; error = null }, error = error != null)
                        }
                        !forgot -> {
                            Text(if (ar) "أدخل الرقم السري الحالي" else "Enter the current PIN", style = MaterialTheme.typography.bodySmall)
                            PinBoxes(current, { current = it; error = null }, error = error != null, maxLength = 6)
                            TextButton(onClick = { forgot = true; error = null }) { Text(if (ar) "نسيت الرقم السري؟" else "Forgot the PIN?") }
                        }
                        info?.passwordSet == true && !viaGoogle -> {
                            Text(if (ar) "أدخل كلمة مرور حسابك" else "Enter your account password", style = MaterialTheme.typography.bodySmall)
                            val pw = rememberPasswordVisibility()
                            val focus = remember { androidx.compose.ui.focus.FocusRequester() }
                            LaunchedEffect(Unit) { kotlinx.coroutines.delay(150); runCatching { focus.requestFocus() } }
                            OutlinedTextField(password, { password = it; error = null }, label = { Text(t(T.password)) }, singleLine = true, visualTransformation = pw.transformation, trailingIcon = pw.trailing, modifier = Modifier.fillMaxWidth().focusRequester(focus))
                            if (info.google) TextButton(onClick = { password = ""; viaGoogle = true }) { Text(if (ar) "أو تأكيد بحساب Google" else "Or confirm with Google") }
                        }
                        else -> {
                            Text(if (ar) "حسابك مسجّل بـGoogle: أكّد بتسجيل الدخول بنفس الحساب" else "Your account uses Google: confirm by signing in with the same account", style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
                            if (googleToken != null) Text(if (ar) "✓ تم التأكيد" else "✓ Confirmed", color = Tilawa.colors.brand, fontWeight = FontWeight.Bold)
                        }
                    }
                    error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center) }
                }
            },
            confirmButton = {
                when {
                    step == "new" -> Button(enabled = pin.length == 4 && !busy, onClick = {
                        busy = true
                        scope.launch {
                            runCatching {
                                AppState.api.setPin(pin, password = password.ifEmpty { null }, currentPin = current.ifEmpty { null }, googleIdToken = googleToken)
                            }.onSuccess { com.tilawaspace.app.data.KidsPin.remember(pin); open = false; st.reload() }.onFailure { e ->
                                // The proof was wrong: start over from it.
                                error = e.userMessage(); pin = ""; if (change) { step = "proof"; current = "" }
                            }
                            busy = false
                        }
                    }) { Text(t(T.save)) }
                    !forgot -> Button(enabled = current.length >= 4 && !busy, onClick = {
                        busy = true
                        // Check the current PIN before asking for the new one.
                        scope.launch {
                            runCatching { AppState.api.verifyPin(current) }.onSuccess { com.tilawaspace.app.data.KidsPin.remember(current); step = "new"; error = null }.onFailure { error = it.userMessage(); current = "" }
                            busy = false
                        }
                    }) { Text(if (ar) "التالي" else "Next") }
                    info?.passwordSet == true && !viaGoogle -> Button(enabled = password.isNotEmpty(), onClick = { step = "new"; error = null }) { Text(if (ar) "التالي" else "Next") }
                    else -> Button(enabled = !busy && com.tilawaspace.app.GoogleAuth.available, onClick = {
                        com.tilawaspace.app.GoogleAuth.signIn { token, err ->
                            if (token != null) { googleToken = token; step = "new"; error = null } else if (err != null) error = err
                        }
                    }) { Text(if (ar) "تأكيد بحساب Google" else "Confirm with Google") }
                }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text(t(T.cancel)) } },
        )
    }
}

/** Memory game: match each surah with its number in the mushaf. */
@Composable
private fun MemoryMatch(ar: Boolean, onFinish: (Int, Int) -> Unit) {
    data class CardItem(val key: Int, val label: String)
    val cards = remember {
        val picks = (listOf(1) + (78..114)).shuffled().take(4)
        picks.flatMap { n -> listOf(CardItem(n, SURAHS[n - 1].let { if (ar) it.nameAr else it.nameTranslit }), CardItem(n, if (ar) arabicDigits(n) else "$n")) }.shuffled()
    }
    val open = remember { androidx.compose.runtime.mutableStateListOf<Int>() }
    val matched = remember { androidx.compose.runtime.mutableStateListOf<Int>() }
    var mistakes by remember { mutableIntStateOf(0) }
    LaunchedEffect(open.size) {
        if (open.size == 2) {
            val (a, b) = open[0] to open[1]
            kotlinx.coroutines.delay(700)
            if (cards[a].key == cards[b].key) matched.addAll(listOf(a, b)) else mistakes++
            open.clear()
            if (matched.size == cards.size) onFinish((8 - mistakes).coerceIn(0, 8), 8)
        }
    }
    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(if (ar) "طابِق كل سورة برقمها في المصحف" else "Match each surah with its number", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), textAlign = TextAlign.Center)
        cards.indices.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                row.forEach { i ->
                    val shown = i in open || i in matched
                    Surface(
                        color = when { i in matched -> Color(0xFFB7E4C7); shown -> Color.White; else -> KidAccent },
                        shape = RoundedCornerShape(18.dp), shadowElevation = 2.dp,
                        modifier = Modifier.weight(1f).height(72.dp).tvClickable(RoundedCornerShape(14.dp), enabled = !shown && open.size < 2, zoom = 1.08f) { open.add(i) },
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(if (shown) cards[i].label else "❓", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color(0xFF3D2C00), fontFamily = if (ar && shown) quranFont() else null, textAlign = TextAlign.Center)
                        }
                    }
                }
            }
        }
    }
}

/**
 * A PIN entry made for PINs: six boxes (left to right in every language), a dot per digit, the number pad opens
 * at once, and an eye to show the digits. The hidden text field takes the input; tapping the boxes refocuses it.
 */
@Composable
internal fun PinBoxes(value: String, onChange: (String) -> Unit, autoFocus: Boolean = true, error: Boolean = false, length: Int = 4, maxLength: Int = length) {
    val c = Tilawa.colors
    val focus = remember { androidx.compose.ui.focus.FocusRequester() }
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    var show by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { if (autoFocus) { kotlinx.coroutines.delay(150); runCatching { focus.requestFocus() }; keyboard?.show() } }
    androidx.compose.runtime.CompositionLocalProvider(androidx.compose.ui.platform.LocalLayoutDirection provides androidx.compose.ui.unit.LayoutDirection.Ltr) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Box(contentAlignment = Alignment.Center) {
                androidx.compose.foundation.text.BasicTextField(
                    value, { v -> onChange(v.filter(Char::isDigit).take(maxLength)) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    modifier = Modifier.size(1.dp).focusRequester(focus),
                    textStyle = androidx.compose.ui.text.TextStyle(color = Color.Transparent),
                    cursorBrush = androidx.compose.ui.graphics.SolidColor(Color.Transparent),
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.clickable(interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }, indication = null) {
                        runCatching { focus.requestFocus() }; keyboard?.show()
                    },
                ) {
                    // PINs are 4 digits; older 5–6 digit PINs can still be typed (a box appears per extra digit).
                    val boxes = value.length.coerceIn(length, maxLength)
                    repeat(boxes) { i ->
                        val filled = i < value.length
                        val current = i == value.length.coerceAtMost(boxes - 1) && value.length < boxes
                        Box(
                            Modifier.size(width = if (boxes <= 4) 54.dp else 42.dp, height = if (boxes <= 4) 60.dp else 52.dp).clip(RoundedCornerShape(12.dp))
                                .background(if (filled) c.brandSoft else c.surface2)
                                .border(
                                    if (current || error) 2.dp else 1.dp,
                                    when { error -> c.danger; current -> c.brand; filled -> c.brand.copy(alpha = 0.4f); else -> c.border },
                                    RoundedCornerShape(12.dp),
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            if (filled) {
                                if (show) Text(value[i].toString(), fontSize = 22.sp, fontWeight = FontWeight.Bold, color = c.text)
                                else Box(Modifier.size(12.dp).clip(androidx.compose.foundation.shape.CircleShape).background(c.text))
                            }
                        }
                    }
                }
            }
            TextButton(onClick = { show = !show }) {
                androidx.compose.material3.Icon(if (show) PhR.EyeSlash else PhR.Eye, contentDescription = null, tint = c.muted, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(if (show) (if (isAr()) "إخفاء الأرقام" else "Hide digits") else (if (isAr()) "إظهار الأرقام" else "Show digits"), color = c.muted, fontSize = 13.sp)
            }
        }
    }
}
