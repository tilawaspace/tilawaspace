package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.GoogleAuth
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.AuthResponse
import com.tilawaspace.app.data.SITE
import com.tilawaspace.app.data.googleComplete
import com.tilawaspace.app.data.googleLogin
import com.tilawaspace.app.data.appleComplete
import com.tilawaspace.app.data.appleLogin
import com.tilawaspace.app.AppleAuth
import androidx.compose.material3.ButtonDefaults
import androidx.compose.ui.graphics.Color
import com.tilawaspace.app.openUrl
import kotlinx.coroutines.launch
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.size

val googleText = Str("المتابعة باستخدام Google", "Continue with Google")
private val orText = Str("أو", "or")
private val completeTitle = Str("أكمل حسابك", "Finish your account")

/** "Continue with Google" — shown only when the app has its Firebase configuration. */
@Composable
fun GoogleButton() {
    if (!GoogleAuth.available && !AppleAuth.available) return
    val nav = nav()
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            HorizontalDivider(Modifier.weight(1f), color = Tilawa.colors.border)
            Text(t(orText), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            HorizontalDivider(Modifier.weight(1f), color = Tilawa.colors.border)
        }
        if (AppleAuth.available) AppleButton(busy, onBusy = { busy = it }, onError = { error = it })
        if (GoogleAuth.available) OutlinedButton(
            enabled = !busy, modifier = Modifier.fillMaxWidth(),
            onClick = {
                busy = true; error = null
                GoogleAuth.signIn { idToken, err ->
                    if (idToken == null) { busy = false; error = err; return@signIn }
                    scope.launch {
                        runCatching { AppState.api.googleLogin(idToken) }
                            .onSuccess { r ->
                                val token = r.token; val user = r.user
                                when {
                                    token != null && user != null -> { AppState.signIn(AuthResponse(token, user)); nav.resetToMain() }
                                    r.needsProfile && r.signupToken != null -> nav.replace(
                                        Screen.GoogleComplete(r.signupToken, r.profile?.displayName ?: "", r.profile?.username ?: ""),
                                    )
                                }
                            }
                            .onFailure { error = it.userMessage() }
                        busy = false
                    }
                }
            },
        ) {
            androidx.compose.foundation.Image(androidx.compose.ui.graphics.vector.rememberVectorPainter(GoogleLogo), null, Modifier.size(20.dp))
            androidx.compose.foundation.layout.Spacer(Modifier.width(10.dp))
            Text(t(googleText), fontWeight = FontWeight.SemiBold, color = Tilawa.colors.text)
        }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
    }
}

val appleText = Str("تسجيل الدخول باستخدام Apple", "Sign in with Apple")

/** "Sign in with Apple" (iPhone): Apple's style — black, full width, the Apple mark (system font glyph) and the standard title. */
@Composable
private fun AppleButton(busy: Boolean, onBusy: (Boolean) -> Unit, onError: (String?) -> Unit) {
    val nav = nav()
    val scope = rememberCoroutineScope()
    Button(
        enabled = !busy, modifier = Modifier.fillMaxWidth(),
        colors = ButtonDefaults.buttonColors(containerColor = Color.Black, contentColor = Color.White),
        onClick = {
            onBusy(true); onError(null)
            AppleAuth.signIn { cred, err ->
                if (cred == null) { onBusy(false); onError(err); return@signIn }
                scope.launch {
                    runCatching { AppState.api.appleLogin(cred.idToken, cred.authorizationCode, cred.fullName) }
                        .onSuccess { r ->
                            val token = r.token; val user = r.user
                            when {
                                token != null && user != null -> { AppState.signIn(AuthResponse(token, user)); nav.resetToMain() }
                                r.needsProfile && r.signupToken != null -> nav.replace(
                                    Screen.GoogleComplete(r.signupToken, r.profile?.displayName ?: "", r.profile?.username ?: "", provider = "apple"),
                                )
                            }
                        }
                        .onFailure { onError(it.userMessage()) }
                    onBusy(false)
                }
            }
        },
    ) {
        Text("\uF8FF", color = Color.White)
        androidx.compose.foundation.layout.Spacer(Modifier.width(8.dp))
        Text(t(appleText), fontWeight = FontWeight.SemiBold, color = Color.White)
    }
}

/** First Google sign-in: choose a username and display name. */
@Composable
fun GoogleCompleteScreen(signupToken: String, name: String, username: String, provider: String = "google") {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val lang = LocalLang.current
    var displayName by remember { mutableStateOf(name) }
    var user by remember { mutableStateOf(username) }
    var accountType by remember { mutableStateOf("PERSONAL") }
    var gender by remember { mutableStateOf<String?>(null) }
    var country by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var agree by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    AuthLayout(t(completeTitle)) {
        AccountTypePicker(accountType) { accountType = it }
        Field(displayName, { displayName = it }, t(T.displayName))
        Field(user, { user = it.filter { c -> c.isLetterOrDigit() || c == '_' || c == '.' }.lowercase() }, t(T.username))
        if (accountType == "PERSONAL") GenderPicker(gender) { gender = it }
        if (AppState.isHuaweiBuild) CountryCityFields(country, city, { country = it }, { city = it })
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Checkbox(checked = agree, onCheckedChange = { agree = it })
            TextButton(onClick = { nav.push(Screen.Legal("terms")) }) { Text(t(T.agree), style = MaterialTheme.typography.bodySmall) }
        }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp)) }
        Button(
            enabled = displayName.isNotBlank() && user.length >= 3 && agree && !busy, modifier = Modifier.fillMaxWidth(),
            onClick = {
                busy = true; error = null
                scope.launch {
                    runCatching {
                        val g = gender.takeIf { accountType == "PERSONAL" }; val co = country.ifBlank { null }; val ci = city.ifBlank { null }
                        if (provider == "apple") AppState.api.appleComplete(signupToken, user, displayName.trim(), lang, accountType, g, co, ci)
                        else AppState.api.googleComplete(signupToken, user, displayName.trim(), lang, accountType, g, co, ci)
                    }
                        .onSuccess { AppState.signIn(it); if (it.user.emailVerified) nav.resetToMain() else nav.replace(Screen.VerifyEmail) }
                        .onFailure { error = it.userMessage() }
                    busy = false
                }
            },
        ) { Text(t(T.register)) }
    }
}

/** The four-colour Google "G" (official brand mark, as on the website). */
val GoogleLogo: androidx.compose.ui.graphics.vector.ImageVector by lazy {
    fun c(hex: Long) = androidx.compose.ui.graphics.SolidColor(androidx.compose.ui.graphics.Color(hex))
    androidx.compose.ui.graphics.vector.ImageVector.Builder("GoogleG", 24.dp, 24.dp, 48f, 48f).apply {
        addPath(androidx.compose.ui.graphics.vector.addPathNodes("M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"), fill = c(0xFFEA4335))
        addPath(androidx.compose.ui.graphics.vector.addPathNodes("M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"), fill = c(0xFF4285F4))
        addPath(androidx.compose.ui.graphics.vector.addPathNodes("M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"), fill = c(0xFFFBBC05))
        addPath(androidx.compose.ui.graphics.vector.addPathNodes("M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"), fill = c(0xFF34A853))
    }.build()
}
