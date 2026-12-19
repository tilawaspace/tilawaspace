package com.tilawaspace.app.ui

import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.text.font.FontWeight
import com.tilawaspace.app.data.AppStore

/** A new version: "Update" / "Later" (or, once Google Play has downloaded it, "Restart"). Not while kids mode is on. */
@Composable
fun AppUpdateDialog() {
    val u by AppStore.update.collectAsState()
    val kids by com.tilawaspace.app.data.KidsLock.active.collectAsState()
    val up = u ?: return
    if (kids != null) return
    val ar = com.tilawaspace.app.data.AppState.lang.collectAsState().value == "ar"
    AlertDialog(
        onDismissRequest = { AppStore.later() },
        title = { Text(if (up.ready) (if (ar) "التحديث جاهز" else "Update ready") else (if (ar) "إصدار جديد من مجتمع تلاوة" else "A new version of TilawaSpace"), fontWeight = FontWeight.Bold) },
        text = {
            Text(
                if (up.ready) (if (ar) "نُزّل الإصدار الجديد. أعد تشغيل التطبيق لإتمام التحديث." else "The new version is downloaded. Restart the app to finish updating.")
                else (if (ar) "يتوفر إصدار جديد" else "Version") + (up.versionName?.let { " $it" } ?: "") +
                    (if (ar) " بتحسينات وميزات جديدة. هل تريد التحديث الآن؟" else " is available with improvements and new features. Update now?"),
            )
        },
        confirmButton = { TextButton(onClick = { AppStore.accept() }) { Text(if (up.ready) (if (ar) "إعادة التشغيل" else "Restart") else (if (ar) "تحديث" else "Update"), fontWeight = FontWeight.Bold) } },
        dismissButton = { TextButton(onClick = { AppStore.later() }) { Text(if (ar) "لاحقًا" else "Later") } },
    )
}
