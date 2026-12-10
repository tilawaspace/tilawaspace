package com.tilawaspace.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.Network
import kotlinx.coroutines.delay

private enum class NetBanner { NONE, OFFLINE, BACK }

/** Whether the strip is showing (the screen below then leaves out the status-bar space the strip already takes). */
object NetworkStrip {
    internal val _visible = kotlinx.coroutines.flow.MutableStateFlow(false)
    val visible: kotlinx.coroutines.flow.StateFlow<Boolean> = _visible
}

/**
 * A slim strip under the status bar, like the big social apps: grey "No internet connection" while offline,
 * then green "Back online" for a moment when the connection returns. Short drops (switching Wi-Fi to mobile
 * data) don't flash the strip.
 */
@Composable
fun NetworkBanner(modifier: Modifier = Modifier) {
    val online by Network.online.collectAsState()
    var state by remember { mutableStateOf(NetBanner.NONE) }
    LaunchedEffect(online) {
        if (!online) {
            delay(1_500)
            state = NetBanner.OFFLINE
        } else if (state == NetBanner.OFFLINE) {
            state = NetBanner.BACK
            delay(2_500)
            state = NetBanner.NONE
        }
    }
    val ar = LocalLang.current == "ar"
    // Keep the last colours/text while the strip slides away.
    var shown by remember { mutableStateOf(NetBanner.OFFLINE) }
    if (state != NetBanner.NONE) shown = state
    LaunchedEffect(state) { NetworkStrip._visible.value = state != NetBanner.NONE }
    AnimatedVisibility(
        visible = state != NetBanner.NONE, modifier = modifier,
        enter = expandVertically(tween(260)) + fadeIn(tween(260)),
        exit = shrinkVertically(tween(260)) + fadeOut(tween(260)),
    ) {
        val back = shown == NetBanner.BACK
        // Screen readers announce the change (offline / back online).
        Column(Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }.background(if (back) Color(0xFF15803D) else Color(0xFF3F3F46)).windowInsetsPadding(WindowInsets.statusBars)) {
            Row(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 7.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(if (back) PhF.CheckCircle else PhR.WifiSlash, null, tint = Color.White, modifier = Modifier.size(16.dp))
                Text(
                    if (back) (if (ar) "عاد الاتصال بالإنترنت" else "Back online") else (if (ar) "لا يوجد اتصال بالإنترنت" else "No internet connection"),
                    color = Color.White, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelLarge,
                )
            }
        }
    }
}

/** While the adhan is sounding: a big, clear "Stop" at the top of every screen. */
@Composable
fun AdhanStopBanner(modifier: Modifier = Modifier) {
    val playing by com.tilawaspace.app.PrayerAlarms.adhanPlaying.collectAsState()
    val ar = LocalLang.current == "ar"
    AnimatedVisibility(visible = playing, modifier = modifier, enter = expandVertically() + fadeIn(), exit = shrinkVertically() + fadeOut()) {
        Column(Modifier.fillMaxWidth().background(Color(0xFF0F5F4A)).windowInsetsPadding(WindowInsets.statusBars)) {
            Row(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Icon(PhR.BellRinging, null, tint = Color(0xFFE9C46A), modifier = Modifier.size(22.dp))
                Text(if (ar) "الأذان يُرفع الآن" else "The adhan is playing", color = Color.White, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                androidx.compose.material3.Button(
                    onClick = { com.tilawaspace.app.PrayerAlarms.stopAdhan() },
                    colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color(0xFF0F5F4A)),
                ) { Text(if (ar) "إيقاف الأذان" else "Stop adhan", fontWeight = FontWeight.Bold) }
            }
        }
    }
}
