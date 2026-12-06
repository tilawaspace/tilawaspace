package com.tilawaspace.app

actual fun deviceLanguage(): String =
    if ((java.util.Locale.getDefault().language ?: "").lowercase().startsWith("ar")) "ar" else "en"
