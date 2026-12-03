package com.tilawaspace.app.util

import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime

private fun two(n: Int) = n.toString().padStart(2, '0')

/** "2026-12-04 17:30" in the phone's time zone. */
fun localDateTime(iso: String?): String {
    val i = iso?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return iso?.take(16)?.replace('T', ' ') ?: ""
    val d = i.toLocalDateTime(TimeZone.currentSystemDefault())
    return "${d.year}-${two(d.monthNumber)}-${two(d.dayOfMonth)} ${two(d.hour)}:${two(d.minute)}"
}

/** "17:30" in the phone's time zone. */
fun localTime(iso: String?): String = localDateTime(iso).substringAfter(' ')

/** "2026-12-04". */
fun localDate(iso: String?): String = localDateTime(iso).substringBefore(' ')
