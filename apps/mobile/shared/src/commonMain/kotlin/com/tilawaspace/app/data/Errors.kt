package com.tilawaspace.app.data

import com.tilawaspace.app.Network

/**
 * A clear, translated sentence for any failure shown to the member — never a raw
 * "Unable to resolve host …", class name or "HTTP 502". The server already answers in
 * the app's language (X-Lang header), so its own messages are kept for 4xx answers.
 */
fun Throwable.userMessage(): String {
    val ar = AppState.lang.value != "en"
    fun l(a: String, e: String) = if (ar) a else e
    val server = l("حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.", "Something went wrong on the server. Please try again shortly.")
    val timeout = l("الخادم يستغرق وقتًا أطول من المعتاد. حاول مرة أخرى.", "The server is taking too long. Please try again.")
    val generic = l("حدث خطأ ما. حاول مرة أخرى.", "Something went wrong. Please try again.")
    if (this is ApiException) return when {
        status == 408 || status == 504 -> timeout
        status >= 500 -> server
        message.isNotBlank() && !message.startsWith("HTTP ") -> message
        status == 401 -> l("انتهت جلستك. سجّل الدخول مرة أخرى.", "Your session ended. Please sign in again.")
        status == 403 -> l("ليست لديك صلاحية للقيام بهذا.", "You don't have permission to do this.")
        status == 404 -> l("العنصر غير موجود أو حُذف.", "Not found — it may have been deleted.")
        status == 413 -> l("الملف كبير جدًا.", "The file is too large.")
        status == 429 -> l("محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.", "Too many attempts. Wait a moment and try again.")
        else -> generic
    }
    val name = this::class.simpleName.orEmpty()
    val msg = message.orEmpty()
    val isTimeout = name.contains("Timeout", true) || msg.contains("timeout", true) || msg.contains("timed out", true)
    if (isTimeout) return timeout
    val isNetwork = listOf("UnresolvedAddress", "UnknownHost", "Connect", "Socket", "IOException", "SSL", "EOF", "Channel", "NoRoute", "Darwin", "NSURL")
        .any { name.contains(it, true) } ||
        listOf("resolve host", "failed to connect", "connection", "network", "host", "unreachable", "reset by peer").any { msg.contains(it, true) }
    if (isNetwork) return if (!Network.online.value) l("لا يوجد اتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.", "You're offline. Check your connection and try again.")
        else l("تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.", "Couldn't reach the server. Check your connection and try again.")
    if (name.contains("Serialization", true) || name.contains("JsonDecoding", true))
        return l("تعذّر قراءة رد الخادم. حدّث التطبيق أو حاول لاحقًا.", "Couldn't read the server's answer. Update the app or try later.")
    return generic
}
