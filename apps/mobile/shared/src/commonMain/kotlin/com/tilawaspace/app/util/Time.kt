package com.tilawaspace.app.util

import kotlinx.datetime.Clock
import kotlinx.datetime.Instant

/** "قبل ٥ دقائق" / "5 min ago". */
fun timeAgo(iso: String, lang: String): String {
    val then = runCatching { Instant.parse(iso) }.getOrNull() ?: return ""
    val s = (Clock.System.now() - then).inWholeSeconds.coerceAtLeast(0)
    val ar = lang == "ar"
    return when {
        s < 60 -> if (ar) "الآن" else "now"
        s < 3600 -> (s / 60).let { if (ar) "قبل $it دقيقة" else "$it min ago" }
        s < 86_400 -> (s / 3600).let { if (ar) "قبل $it ساعة" else "${it}h ago" }
        s < 2_592_000 -> (s / 86_400).let { if (ar) "قبل $it يوم" else "${it}d ago" }
        else -> iso.take(10)
    }
}

fun compact(n: Int): String = when {
    n >= 1_000_000 -> "${n / 1_000_000}M"
    n >= 1_000 -> "${n / 1_000}K"
    else -> n.toString()
}
