package com.tilawaspace.app

import platform.Foundation.NSLocale
import platform.Foundation.preferredLanguages

actual fun deviceLanguage(): String =
    if (((NSLocale.preferredLanguages.firstOrNull() as? String) ?: "").lowercase().startsWith("ar")) "ar" else "en"
