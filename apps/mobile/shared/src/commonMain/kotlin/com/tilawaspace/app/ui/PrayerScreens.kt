package com.tilawaspace.app.ui

import androidx.compose.material3.Button
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.ui.graphics.graphicsLayer
import com.tilawaspace.app.data.Adhan
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.LocationCity
import androidx.compose.material.icons.outlined.MyLocation
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.tilawaspace.app.Compass
import com.tilawaspace.app.PrayerAlarms
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.City
import com.tilawaspace.app.data.Prayer
import com.tilawaspace.app.data.PrayerPlace
import com.tilawaspace.app.data.PrayerTimes
import com.tilawaspace.app.rememberLocationRequest
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.tan
import kotlin.time.Duration.Companion.days

private val Deep = Color(0xFF0F5F4A)
private val Gold = Color(0xFFE9C46A)


/** Qibla bearing from true north (great-circle direction to the Kaaba). */
fun qiblaBearing(lat: Double, lng: Double): Double {
    val k = 21.4225 * PI / 180; val kl = 39.8262 * PI / 180
    val p = lat * PI / 180; val l = lng * PI / 180
    val b = atan2(sin(kl - l), cos(p) * tan(k) - sin(p) * cos(kl - l)) * 180 / PI
    return (b + 360) % 360
}

private fun two(n: Long) = n.toString().padStart(2, '0')

/** Tab: today's prayer times, countdown to the next prayer, adhan alerts and the Qibla. */
@Composable
fun PrayerScreen(contentPadding: PaddingValues) {
    val nav = nav()
    val lang = LocalLang.current
    val ar = lang == "ar"
    val scope = rememberCoroutineScope()
    var place by remember { mutableStateOf(Prayer.place()) }
    var madhab by remember { mutableStateOf(Prayer.madhab) }
    var alerts by remember { mutableStateOf(Prayer.alertsOn) }
    // Saved times show at once (also offline); the server refreshes them quietly in the background.
    var times by remember { mutableStateOf<PrayerTimes?>(place?.let { Prayer.cachedToday(it, lang) }) }
    var error by remember { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    var picker by remember { mutableStateOf(false) }
    var locating by remember { mutableStateOf(false) }
    var note by remember { mutableStateOf<String?>(null) }
    var now by remember { mutableStateOf(Clock.System.now()) }
    val myLocation = t(T.myLocation)
    val locationFailed = t(T.locationFailed)
    val scheduledText = t(T.alertsScheduled)

    LaunchedEffect(Unit) { while (true) { now = Clock.System.now(); delay(1000) } }
    LaunchedEffect(place, madhab, reload) {
        val p = place ?: return@LaunchedEffect
        error = false
        // New place or setting: show its saved times (if any) right away instead of the old place's.
        Prayer.cachedToday(p, lang)?.let { times = it } ?: run { if (reload == 0) times = null }
        runCatching { Prayer.times(p, null, lang) }.onSuccess { times = it }.onFailure { if (times == null) error = true }
        Prayer.scheduleAlerts(lang) // also refreshes the home-screen widget
    }
    val locate = rememberLocationRequest { loc ->
        locating = false
        if (loc == null) note = locationFailed
        else {
            Prayer.setLocation(loc.first, loc.second, myLocation); place = Prayer.place(); note = null
            // Then the place's short name (area, city) instead of just "My location".
            scope.launch { if (Prayer.nameSavedLocation(loc.first, loc.second, lang) != null) { place = Prayer.place(); Prayer.scheduleAlerts(lang) } }
        }
    }
    // A location saved before names were shown: name it now.
    // The name also follows the app's language (Arabic name in Arabic, English in English).
    LaunchedEffect(place?.lat, place?.lng, lang) {
        val p = Prayer.place() ?: return@LaunchedEffect
        if (p.label != place?.label) place = p
        // The widget and the notifications read the plain label: keep it in the app's language.
        if (p.label.isNotBlank() && AppState.pref("prayer.label") != p.label) { AppState.setPref("prayer.label", p.label); Prayer.scheduleAlerts(lang) }
        if (Prayer.labelFor(lang)) { place = Prayer.place(); Prayer.scheduleAlerts(lang) }
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(contentPadding).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        val p = place
        if (p == null) {
            Card {
                Column(Modifier.fillMaxWidth().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("🕌", fontSize = 44.sp)
                    Text(t(T.setPlace), textAlign = TextAlign.Center, style = MaterialTheme.typography.titleMedium)
                    PlaceButtons(onCity = { picker = true }, onLocate = { locating = true; locate() }, locating = locating)
                    note?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center) }
                }
            }
        } else {
            val tm = times
            // Next prayer and countdown.
            val upcoming = tm?.let { day ->
                Prayer.ALERT_NAMES.mapNotNull { n -> day.times[n]?.let { n to it } }
                    .plus(listOfNotNull(day.tomorrowFajr?.let { "fajr" to it }))
                    .firstOrNull { (_, pt) -> runCatching { Instant.parse(pt.iso) }.getOrNull()?.let { it > now } == true }
            }
            // The card wears the sky of the coming prayer (dawn, midday, afternoon, sunset, night).
            PrayerSkyCard(upcoming?.first ?: "dhuhr", Modifier.fillMaxWidth()) {
                Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 16.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            p.label, Modifier.weight(1f), color = Color.White.copy(alpha = 0.95f),
                            style = MaterialTheme.typography.bodyMedium.onSky(), maxLines = 1,
                            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                        )
                        tm?.hijri?.formatted?.takeIf { it.isNotBlank() }?.let {
                            Spacer(Modifier.size(8.dp))
                            // A dark glass chip: the date stays readable on every sky (bright noon, the moon behind it).
                            SkyChip(dark = true) { Text(it, color = Color.White, style = MaterialTheme.typography.labelMedium, maxLines = 1) }
                        }
                    }
                    if (upcoming != null) {
                        val (name, pt) = upcoming
                        val nextAt = Instant.parse(pt.iso)
                        val left = (nextAt - now).inWholeSeconds.coerceAtLeast(0)
                        val idx = Prayer.ALERT_NAMES.indexOf(name)
                        val prevAt = if (idx > 0) {
                            tm.times[Prayer.ALERT_NAMES[idx - 1]]?.iso?.let { runCatching { Instant.parse(it) }.getOrNull() }
                        } else {
                            val todayIsha = tm.times["isha"]?.iso?.let { runCatching { Instant.parse(it) }.getOrNull() }
                            if (todayIsha != null && nextAt > todayIsha) todayIsha else todayIsha?.minus(1.days)
                        }
                        val pct = if (prevAt != null) ((now - prevAt).inWholeSeconds.toFloat() / (nextAt - prevAt).inWholeSeconds.toFloat()).coerceIn(0f, 1f) else 0f
                        Spacer(Modifier.height(8.dp))
                        Text(
                            if (ar) Prayer.nameAr(name) else Prayer.nameEn(name), color = Color.White,
                            style = MaterialTheme.typography.displaySmall.copy(fontSize = 38.sp, fontWeight = FontWeight.Bold).onSky(),
                        )
                        Text(
                            "${t(T.nextPrayer)} · \u2066${pt.local}\u2069", color = Color(0xFFFFF3C4),
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold).onSky(),
                        )
                        Spacer(Modifier.height(22.dp))
                        SkyChip(dark = true) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(t(T.remaining), color = Color.White.copy(alpha = 0.9f), style = MaterialTheme.typography.bodyMedium)
                                Text(
                                    "\u2066${two(left / 3600)}:${two(left % 3600 / 60)}:${two(left % 60)}\u2069",
                                    color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            LinearProgressIndicator(
                                progress = { pct },
                                modifier = Modifier.weight(1f).height(8.dp).clip(RoundedCornerShape(4.dp)),
                                color = Color(0xFFFFF3C4),
                                trackColor = Color.White.copy(alpha = 0.18f),
                            )
                            Text(
                                "${(pct * 100).toInt()}%", color = Color.White.copy(alpha = 0.8f),
                                style = MaterialTheme.typography.labelSmall,
                            )
                        }
                    } else if (error) {
                        Spacer(Modifier.height(14.dp))
                        Text(t(T.loadError), color = Color.White, style = MaterialTheme.typography.bodyMedium.onSky())
                        TextButton(onClick = { reload++ }) { Text(t(T.retry), color = Color(0xFFFFF3C4)) }
                    } else {
                        Spacer(Modifier.height(14.dp))
                        Loading(kind = SkeletonKind.Text, count = 1)
                    }
                }
            }
            if (tm != null) Card {
                Column(Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
                    Prayer.ALL_NAMES.forEachIndexed { i, n ->
                        val pt = tm.times[n] ?: return@forEachIndexed
                        val isNext = upcoming != null && upcoming.first == n && upcoming.second == pt
                        Row(
                            Modifier.fillMaxWidth().background(if (isNext) Tilawa.colors.brandSoft else Color.Transparent).padding(horizontal = 18.dp, vertical = 13.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                if (ar) Prayer.nameAr(n) else Prayer.nameEn(n), Modifier.weight(1f),
                                fontWeight = if (isNext) FontWeight.Bold else FontWeight.Normal,
                                color = if (n == "sunrise") Tilawa.colors.muted else if (isNext) Tilawa.colors.brand else Tilawa.colors.text,
                            )
                            Text(pt.local, fontWeight = FontWeight.SemiBold, color = if (isNext) Tilawa.colors.brand else Tilawa.colors.text)
                        }
                        if (i < Prayer.ALL_NAMES.lastIndex) HorizontalDivider(color = Tilawa.colors.border, modifier = Modifier.padding(horizontal = 18.dp))
                    }
                }
            }
            // Adhan alerts.
            Card {
                Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Icon(PhR.BellRinging, null, tint = Tilawa.colors.brand)
                    Column(Modifier.weight(1f)) {
                        Text(t(T.adhanAlerts), fontWeight = FontWeight.SemiBold)
                        Text(t(T.adhanAlertsHint), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    }
                    AppSwitch(
                        checked = alerts,
                        onCheckedChange = { on ->
                            alerts = on; Prayer.alertsOn = on
                            if (on) PrayerAlarms.requestPermission()
                            scope.launch {
                                val n = Prayer.scheduleAlerts(lang)
                                note = if (on && n > 0) scheduledText else null
                            }
                        },
                    )
                }
            }
            note?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
            if (alerts) PerPrayerAlerts(lang)
            if (alerts) AdhanSoundCard()
            // Asr calculation.
            Card {
                Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(t(T.madhab), fontWeight = FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("shafi" to T.shafi, "hanafi" to T.hanafi).forEach { (v, label) ->
                            FilterChip(selected = madhab == v, onClick = { madhab = v; Prayer.madhab = v }, label = { Text(t(label)) })
                        }
                    }
                }
            }
            // Qibla.
            Surface(
                shape = RoundedCornerShape(18.dp), color = Tilawa.colors.surface,
                modifier = Modifier.fillMaxWidth().border(1.dp, Tilawa.colors.border, RoundedCornerShape(18.dp)).clickable { nav.push(Screen.Qibla) },
            ) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Icon(PhR.Compass, null, tint = Tilawa.colors.gold, modifier = Modifier.size(30.dp))
                    Column(Modifier.weight(1f)) {
                        Text(t(T.qibla), fontWeight = FontWeight.SemiBold)
                        Text("${qiblaBearing(p.lat, p.lng).toInt()}° ${t(T.fromNorth)}", color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    }
                    Text("🕋", fontSize = 26.sp)
                }
            }
            PlaceButtons(onCity = { picker = true }, onLocate = { locating = true; locate() }, locating = locating)
        }
    }

    if (picker) CityPicker(onDismiss = { picker = false }) { c ->
        picker = false
        Prayer.setCity(c, lang); place = Prayer.place(); note = null
    }
}

@Composable
private fun PlaceButtons(onCity: () -> Unit, onLocate: () -> Unit, locating: Boolean) {
    // Stacked full-width buttons so the labels never get cut off.
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(onClick = onLocate, enabled = !locating, modifier = Modifier.fillMaxWidth()) {
            Icon(PhR.Crosshair, null, Modifier.size(18.dp)); Spacer(Modifier.size(8.dp))
            Text(if (locating) t(Str("جارٍ تحديد موقعك…", "Finding your location…")) else t(T.useMyLocation))
        }
        OutlinedButton(onClick = onCity, modifier = Modifier.fillMaxWidth()) {
            Icon(PhR.City, null, Modifier.size(18.dp)); Spacer(Modifier.size(8.dp)); Text(t(T.chooseCity))
        }
    }
}

@Composable
private fun CityPicker(onDismiss: () -> Unit, onPick: (City) -> Unit) {
    val ar = isAr()
    var cities by remember { mutableStateOf<List<City>?>(null) }
    var failed by remember { mutableStateOf(false) }
    var q by remember { mutableStateOf("") }
    LaunchedEffect(Unit) { runCatching { AppState.api.cities() }.onSuccess { cities = it }.onFailure { failed = true } }
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = {},
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
        title = { Text(t(T.chooseCity)) },
        text = {
            Column {
                SearchField(q, { q = it }, t(T.search))
                Spacer(Modifier.height(8.dp))
                val list = cities
                when {
                    list != null -> {
                        val shown = list.filter { q.isBlank() || it.nameAr.contains(q.trim()) || it.nameEn.contains(q.trim(), ignoreCase = true) }
                        LazyColumn(Modifier.heightIn(max = 380.dp)) {
                            items(shown, key = { it.id }) { c ->
                                Text(
                                    if (ar) c.nameAr else c.nameEn,
                                    Modifier.fillMaxWidth().clickable { onPick(c) }.padding(vertical = 12.dp, horizontal = 4.dp),
                                )
                            }
                        }
                    }
                    failed -> Text(t(T.loadError), color = Tilawa.colors.danger)
                    else -> Loading(kind = SkeletonKind.Rows, count = 6)
                }
            }
        },
    )
}

/** Qibla compass: the dial turns with the phone and the Kaaba marker shows the direction. */
@Composable
fun QiblaScreen() {
    val place = remember { Prayer.place() }
    var loc by remember { mutableStateOf(place?.let { it.lat to it.lng }) }
    var failed by remember { mutableStateOf(false) }
    val myLocation = t(T.myLocation)
    // The Qibla is worked out from where the phone is right now (the saved prayer city can be elsewhere when
    // travelling); the saved place is shown at once and kept if the location can't be read.
    val lang = LocalLang.current
    var placeLabel by remember { mutableStateOf(place?.label?.takeIf { it.isNotBlank() }) }
    var naming by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val locate = rememberLocationRequest { l ->
        if (l == null) failed = loc == null else {
            loc = l
            if (place == null) Prayer.setLocation(l.first, l.second, myLocation)
            naming = true
            scope.launch {
                val name = if (place == null) Prayer.nameSavedLocation(l.first, l.second, lang) else Prayer.nameOf(l.first, l.second, lang)
                placeLabel = name ?: placeLabel ?: myLocation
                naming = false
            }
        }
    }
    LaunchedEffect(Unit) { locate() }
    val compass = remember { Compass() }
    val heading by compass.heading.collectAsState()
    val calibrate by compass.needsCalibration.collectAsState()
    DisposableEffect(loc) {
        loc?.let { compass.start(it.first, it.second) }
        onDispose { compass.stop() }
    }

    ScreenFrame(title = t(T.qibla)) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            val l = loc
            if (l == null) {
                if (failed) {
                    Text(t(T.locationFailed), textAlign = TextAlign.Center)
                    OutlinedButton(onClick = { failed = false; locate() }) { Text(t(T.useMyLocation)) }
                } else Loading(kind = SkeletonKind.Block, count = 1)
            } else {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(PhR.MapPin, null, Modifier.size(18.dp), tint = Tilawa.colors.brand)
                    if (naming && placeLabel == null) androidx.compose.material3.CircularProgressIndicator(Modifier.size(14.dp), strokeWidth = 2.dp, color = Tilawa.colors.brand)
                    Text(placeLabel ?: myLocation, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                }
                QiblaDial(l, heading)
                if (calibrate && heading != null) Surface(shape = RoundedCornerShape(14.dp), color = Tilawa.colors.goldSoft, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        if (isAr()) "البوصلة تحتاج معايرة: حرّك الهاتف في الهواء على شكل رقم 8 عدة مرات، وابتعد عن المعادن والمغناطيس وجراب الهاتف المغناطيسي."
                        else "The compass needs calibrating: move the phone in a figure-8 a few times, away from metal, magnets and magnetic cases.",
                        Modifier.padding(12.dp), style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center,
                    )
                }
                OutlinedButton(onClick = { failed = false; locate() }) {
                    Icon(PhR.Crosshair, null, Modifier.size(18.dp)); Spacer(Modifier.size(8.dp)); Text(t(Str("حدد موقعي", "Use my location")))
                }
            }
        }
    }
}

@Composable
private fun QiblaDial(l: Pair<Double, Double>, heading: Double?) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(18.dp)) {
            val qibla = qiblaBearing(l.first, l.second)
            val h = heading
            val diff = h?.let { ((qibla - it + 540) % 360) - 180 }
            val facing = diff != null && abs(diff) < 5
            Text(
                if (facing) t(T.facingQibla) else "${qibla.toInt()}° ${t(T.fromNorth)}",
                fontSize = 22.sp, fontWeight = FontWeight.Bold, color = if (facing) Tilawa.colors.brand else Tilawa.colors.text,
            )
            Box(Modifier.size(300.dp), contentAlignment = Alignment.Center) {
                val ring = Tilawa.colors.border
                val tick = Tilawa.colors.muted
                val brand = if (facing) Color(0xFF16A34A) else Tilawa.colors.brand
                // Dial (turns with the phone so north stays north).
                Box(Modifier.fillMaxSize().rotate(-(h ?: 0.0).toFloat()), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.fillMaxSize()) {
                        val r = size.minDimension / 2
                        drawCircle(ring, r - 2, style = Stroke(4f))
                        for (d in 0 until 360 step 15) {
                            rotate(d.toFloat()) {
                                val long = d % 90 == 0
                                drawLine(tick, Offset(center.x, center.y - r + 8), Offset(center.x, center.y - r + if (long) 30 else 18), strokeWidth = if (long) 5f else 2f)
                            }
                        }
                        // Needle to the Kaaba.
                        rotate(qibla.toFloat()) {
                            val path = Path().apply {
                                moveTo(center.x, center.y - r + 46)
                                lineTo(center.x - 18, center.y)
                                lineTo(center.x + 18, center.y)
                                close()
                            }
                            drawPath(path, brand)
                            drawCircle(brand, 12f, center)
                        }
                    }
                    Text("N", Modifier.align(Alignment.TopCenter).padding(top = 34.dp), color = Color(0xFFDC2626), fontWeight = FontWeight.Bold)
                    Box(Modifier.fillMaxSize().rotate(qibla.toFloat()), contentAlignment = Alignment.TopCenter) {
                        Text("🕋", fontSize = 30.sp, modifier = Modifier.padding(top = 0.dp).rotate(-qibla.toFloat() + (h ?: 0.0).toFloat()))
                    }
                }
                // Fixed mark: where the top of the phone points.
                Box(Modifier.align(Alignment.TopCenter).size(14.dp).background(if (facing) Color(0xFF16A34A) else Tilawa.colors.gold, CircleShape))
            }
            if (h == null) {
                Text(t(T.noCompass), textAlign = TextAlign.Center, color = Tilawa.colors.muted)
                Text("${qibla.toInt()}°", fontSize = 28.sp, fontWeight = FontWeight.Bold)
            } else {
                Text(t(T.qiblaHint), textAlign = TextAlign.Center, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodyMedium)
            }
    }
}


/** Adhan sound: full adhan or a notification only, and the voice (with a preview). */
@Composable
private fun AdhanSoundCard() {
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    val preview = remember { com.tilawaspace.app.AudioPlayer() }
    DisposableEffect(Unit) { onDispose { preview.release() } }
    val playingUrl by preview.playingUrl.collectAsState()
    val downloading by Adhan.downloadingVoice.collectAsState()
    var retry by remember { mutableStateOf(0) }
    var full by remember { mutableStateOf(Adhan.full) }
    var voice by remember { mutableStateOf(Adhan.voice) }
    var failed by remember { mutableStateOf(false) }
    // Keep the chosen recording on the phone so the adhan also plays offline.
    // Choosing a voice saves it on the phone right away (with its Fajr adhan), so it plays offline at prayer time.
    LaunchedEffect(voice, full, retry) { failed = false; Adhan.apply(); if (full) failed = !Adhan.ensureDownloaded(voice) }

    Card {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(if (ar) "صوت الأذان" else "Adhan sound", fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = full, onClick = { full = true; Adhan.full = true }, label = { Text(if (ar) "الأذان كاملًا بالصوت" else "Full adhan") })
                FilterChip(selected = !full, onClick = { full = false; Adhan.full = false; preview.pause() }, label = { Text(if (ar) "إشعار فقط" else "Notification only") })
            }
            if (full) {
                Adhan.voices.forEach { v ->
                    val url = Adhan.previewUrl(v.id)
                    val isPlaying = playingUrl == url
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { voice = v.id; Adhan.voice = v.id }.padding(vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        androidx.compose.material3.RadioButton(selected = voice == v.id, onClick = { voice = v.id; Adhan.voice = v.id })
                        Column(Modifier.weight(1f)) {
                            Text(if (ar) v.ar else v.en, style = MaterialTheme.typography.bodyLarge)
                            when {
                                downloading == v.id -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    androidx.compose.material3.CircularProgressIndicator(Modifier.size(14.dp), strokeWidth = 2.dp, color = c.brand)
                                    Text(if (ar) "جارٍ تحميل الأذان على الجهاز…" else "Downloading to the phone…", color = c.brand, style = MaterialTheme.typography.bodySmall)
                                }
                                failed && voice == v.id -> Text(
                                    if (ar) "تعذّر التحميل · اضغط لإعادة المحاولة" else "Download failed · tap to retry", color = c.danger, style = MaterialTheme.typography.bodySmall,
                                    modifier = Modifier.clickable { retry++ },
                                )
                                Adhan.isDownloaded(v.id) -> Text(if (ar) "محفوظ — يعمل بدون إنترنت" else "Saved — works offline", color = c.muted, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                        // Preview: listen before choosing.
                        PreviewButton(isPlaying, preview) { if (isPlaying) preview.pause() else preview.play(url) }
                    }
                }
                // My own voice (recorded in "My adhan").
                if (Adhan.mineId() != null) {
                    val url = Adhan.previewUrl(Adhan.MINE)
                    Row(
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable { voice = Adhan.MINE; Adhan.voice = Adhan.MINE }.padding(vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        androidx.compose.material3.RadioButton(selected = voice == Adhan.MINE, onClick = { voice = Adhan.MINE; Adhan.voice = Adhan.MINE })
                        Column(Modifier.weight(1f)) {
                            Text(if (ar) "🎙️ أذاني بصوتي" else "🎙️ My own voice", style = MaterialTheme.typography.bodyLarge)
                            if (downloading == Adhan.MINE) Text(if (ar) "جارٍ التحميل على الجهاز…" else "Downloading to the phone…", color = c.brand, style = MaterialTheme.typography.bodySmall)
                        }
                        PreviewButton(playingUrl == url, preview) { if (playingUrl == url) preview.pause() else preview.play(url) }
                    }
                }
                val nav = nav()
                androidx.compose.material3.OutlinedButton(onClick = { preview.pause(); nav.push(Screen.MyAdhan) }, modifier = Modifier.fillMaxWidth()) {
                    Icon(PhR.Microphone, null, Modifier.size(18.dp)); Spacer(Modifier.size(8.dp))
                    Text(if (ar) "سجّل الأذان بصوتك" else "Record the adhan in your voice")
                }
                // Fajr plays the Fajr adhan ("الصلاة خير من النوم") by the same muezzin as the chosen voice.
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Column(Modifier.weight(1f)) {
                        val who = Adhan.voices.firstOrNull { it.id == voice }
                        Text(if (ar) "أذان الفجر" else "Fajr adhan", style = MaterialTheme.typography.bodyLarge)
                        Text(
                            when {
                                who != null -> if (ar) "بصوت ${who.ar} نفسه، بصيغة «الصلاة خير من النوم»" else "In the same voice (${who.en}), with \"As-salatu khayrun min an-nawm\""
                                voice == Adhan.MINE && Adhan.mineFajrId() != null -> if (ar) "بصوتك أنت، من تسجيل الفجر الخاص بك" else "In your own voice, from your Fajr recording"
                                else -> if (ar) "سجّل أذان الفجر بصوتك ليُرفع في الفجر، وإلا يُرفع بصوت ${Adhan.voices.first().ar}" else "Record your Fajr adhan to hear it at Fajr; until then ${Adhan.voices.first().en}'s plays"
                            },
                            color = c.muted, style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    val fUrl = Adhan.previewUrl(Adhan.fajrOf(voice))
                    PreviewButton(playingUrl == fUrl, preview) { if (playingUrl == fUrl) preview.pause() else preview.play(fUrl) }
                }
                Text(
                    if (ar) "يُشغَّل الأذان على مستوى صوت المنبّه، ويمكنك إيقافه من الإشعار." else "The adhan plays at alarm volume; stop it from the notification.",
                    color = c.muted, style = MaterialTheme.typography.bodySmall,
                )
                AdhanReadiness()
            }
        }
    }
}


/**
 * What the phone needs so the adhan sounds on time, with a button for each missing setting, and a real test:
 * the same alarm as prayer time, 10 seconds from now (the screen can be locked meanwhile).
 */
@Composable
private fun AdhanReadiness() {
    val ar = isAr()
    val c = Tilawa.colors
    var exact by remember { mutableStateOf(PrayerAlarms.exactAllowed()) }
    var battery by remember { mutableStateOf(PrayerAlarms.batteryRestricted()) }
    var notifs by remember { mutableStateOf(PrayerAlarms.notificationsEnabled()) }
    // Re-check while this card is on screen (the person comes back from the settings screen).
    LaunchedEffect(Unit) { while (true) { delay(1500); exact = PrayerAlarms.exactAllowed(); battery = PrayerAlarms.batteryRestricted(); notifs = PrayerAlarms.notificationsEnabled() } }
    if (!notifs) Surface(shape = RoundedCornerShape(12.dp), color = c.goldSoft, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(if (ar) "الإشعارات متوقفة للتطبيق" else "Notifications are off for the app", fontWeight = FontWeight.SemiBold)
            Text(
                if (ar) "فعّلها ليظهر إشعار «حان الآن موعد أذان…» مع زر إيقاف الأذان، وتنبيه الشروق." else "Turn them on to see the \"Time for the adhan\" notification with its Stop button, and the sunrise reminder.",
                style = MaterialTheme.typography.bodySmall,
            )
            Button(onClick = { PrayerAlarms.requestPermission(); PrayerAlarms.openNotificationSettings() }) { Text(if (ar) "تفعيل الإشعارات" else "Turn on notifications") }
        }
    }
    if (!exact) Surface(shape = RoundedCornerShape(12.dp), color = c.goldSoft, modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(if (ar) "لازم إذن «المنبهات والتذكيرات»" else "\"Alarms & reminders\" is needed", fontWeight = FontWeight.SemiBold)
            Text(
                if (ar) "بدونه قد يؤخّر الهاتف التنبيه ولا يسمح بتشغيل الأذان كاملًا في وقته. فعّله مرة واحدة." else "Without it the phone may delay the alert and not let the full adhan play on time. Allow it once.",
                style = MaterialTheme.typography.bodySmall,
            )
            Button(onClick = { PrayerAlarms.requestExact() }) { Text(if (ar) "السماح الآن" else "Allow now") }
        }
    }
    if (battery) Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            if (ar) "لو الأذان لم يُرفع أحيانًا: اجعل البطارية «بدون قيود» للتطبيق." else "If the adhan sometimes doesn't sound: set the app's battery to \"Unrestricted\".",
            color = c.muted, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f),
        )
        TextButton(onClick = { PrayerAlarms.openBatterySettings() }) { Text(if (ar) "الإعدادات" else "Settings") }
    }
}

/** Listen button: a spinner while the recording loads, stop while it plays; the play arrow follows the reading direction. */
@Composable
private fun PreviewButton(playing: Boolean, player: com.tilawaspace.app.AudioPlayer, onClick: () -> Unit) {
    val ar = isAr()
    var buffering by remember { mutableStateOf(false) }
    LaunchedEffect(playing) {
        buffering = playing && player.positionMs() <= 0L
        while (playing && buffering) { delay(150); buffering = player.positionMs() <= 0L }
    }
    androidx.compose.material3.IconButton(onClick = onClick) {
        when {
            buffering -> androidx.compose.material3.CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.5.dp, color = Tilawa.colors.brand)
            playing -> Icon(PhF.Stop, if (ar) "إيقاف" else "Stop", tint = Tilawa.colors.brand)
            else -> Icon(PhF.Play, if (ar) "استماع" else "Listen", tint = Tilawa.colors.brand,
                modifier = Modifier.graphicsLayer { scaleX = if (ar) -1f else 1f })
        }
    }
}


/** For each prayer: the full adhan, a notification only, or nothing (sunrise: a notification or nothing). */
@Composable
private fun PerPrayerAlerts(lang: String) {
    val ar = isAr()
    val c = Tilawa.colors
    val scope = rememberCoroutineScope()
    var version by remember { mutableStateOf(0) }
    Card {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(if (ar) "تنبيه كل صلاة" else "Alert for each prayer", fontWeight = FontWeight.SemiBold)
            Text(
                if (ar) "اختر لكل صلاة: الأذان بالصوت، أو إشعار فقط بدون أذان، أو إيقاف." else "For each prayer: the adhan with sound, a notification only (no adhan), or off.",
                color = c.muted, style = MaterialTheme.typography.bodySmall,
            )
            Prayer.ALL_NAMES.forEach { name ->
                val mode = remember(version) { Prayer.alertMode(name) }
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(if (ar) Prayer.nameAr(name) else Prayer.nameEn(name), fontWeight = FontWeight.Medium)
                    val options = if (name == "sunrise") listOf(Prayer.AlertMode.NOTIFY, Prayer.AlertMode.OFF) else Prayer.AlertMode.entries
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        options.forEach { m ->
                            FilterChip(
                                selected = mode == m,
                                onClick = {
                                    Prayer.setAlertMode(name, m); version++
                                    if (m == Prayer.AlertMode.ADHAN && !Adhan.full) Adhan.full = true
                                    scope.launch { Prayer.scheduleAlerts(lang) }
                                },
                                label = {
                                    Text(when (m) {
                                        Prayer.AlertMode.ADHAN -> if (ar) "🔊 أذان" else "🔊 Adhan"
                                        Prayer.AlertMode.NOTIFY -> if (ar) "🔔 إشعار" else "🔔 Notify"
                                        Prayer.AlertMode.OFF -> if (ar) "🔕 إيقاف" else "🔕 Off"
                                    }, style = MaterialTheme.typography.labelMedium)
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}
