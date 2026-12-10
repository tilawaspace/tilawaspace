package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Loads [load] when [key] changes, shows a spinner / error with retry, then [content]. [reload] re-runs it. */
class LoadState<T> {
    var data by mutableStateOf<T?>(null)
    var error by mutableStateOf<String?>(null)
    var version by mutableIntStateOf(0)
    fun reload() { version++ }
}

@Composable
fun <T> rememberLoad(key: Any?, load: suspend () -> T): LoadState<T> {
    val st = remember(key) { LoadState<T>() }
    LaunchedEffect(key, st.version) {
        st.error = null
        // Retry once after a short pause (flaky mobile networks); a cancelled load is not an error.
        for (attempt in 0..1) {
            try {
                st.data = load(); st.error = null; return@LaunchedEffect
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Throwable) {
                st.error = e.userMessage()
                if (attempt == 0) kotlinx.coroutines.delay(1200)
            }
        }
    }
    return st
}

@Composable
fun <T> Loaded(st: LoadState<T>, modifier: Modifier = Modifier.fillMaxSize(), content: @Composable (T) -> Unit) {
    val d = st.data
    when {
        d != null -> content(d)
        st.error != null -> Box(modifier) { ErrorState(t(T.loadError), detail = st.error) { st.reload() } }
        else -> Loading(modifier.padding(16.dp), kind = SkeletonKind.Block, count = 3)
    }
}

/** Small rounded label (status, type…). */
@Composable
fun Pill(text: String, color: Color = Tilawa.colors.brand, bg: Color = Tilawa.colors.brandSoft) {
    Box(Modifier.background(bg, RoundedCornerShape(50)).padding(horizontal = 10.dp, vertical = 3.dp)) {
        Text(text, color = color, style = MaterialTheme.typography.labelMedium)
    }
}

/** Read-only or tappable 1–[max] stars. */
@Composable
fun Stars(value: Int, max: Int = 5, size: Dp = 18.dp, onChange: ((Int) -> Unit)? = null) {
    Row {
        for (i in 1..max) {
            Icon(
                if (i <= value) PhF.Star else PhR.Star, null,
                tint = Tilawa.colors.gold,
                modifier = Modifier.size(size).then(if (onChange != null) Modifier.clickable { onChange(i) } else Modifier),
            )
        }
    }
}

/** A tappable row inside a card list. */
@Composable
fun ListRow(onClick: (() -> Unit)?, content: @Composable RowScope.() -> Unit) {
    Row(
        Modifier.fillMaxWidth().then(if (onClick != null) Modifier.clickable { onClick() } else Modifier).padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) { content() }
}

@Composable
fun SectionTitle(text: String) = Text(text, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(vertical = 4.dp))

@Composable
fun Labeled(label: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
        content()
    }
}

/** "نسألكم الدعاء لي ولوالديّ بظهر الغيب 🤲" — a quiet line at the end of the menu, settings and daily tasks. */
@Composable
fun DuaLine(modifier: Modifier = Modifier) = Text(
    t(Str("نسألكم الدعاء لي ولوالديّ بظهر الغيب 🤲", "Please remember me and my parents in your prayers 🤲")),
    modifier.fillMaxWidth().padding(vertical = 14.dp),
    color = Tilawa.colors.gold, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
    fontFamily = quranFont(), fontSize = 17.sp,
)
