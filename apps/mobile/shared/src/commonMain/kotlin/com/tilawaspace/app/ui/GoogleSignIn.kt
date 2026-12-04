package com.tilawaspace.app.ui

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
import com.tilawaspace.app.openUrl
import kotlinx.coroutines.launch

val googleText = Str("المتابعة باستخدام Google", "Continue with Google")
private val orText = Str("أو", "or")
private val completeTitle = Str("أكمل حسابك", "Finish your account")

/** "Continue with Google" — shown only when the app has its Firebase configuration. */
@Composable
fun GoogleButton() {
    if (!GoogleAuth.available) return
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
        OutlinedButton(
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
                            .onFailure { error = it.message }
                        busy = false
                    }
                }
            },
        ) { Text("G  " + t(googleText), fontWeight = FontWeight.SemiBold) }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
    }
}

/** First Google sign-in: choose a username and display name. */
@Composable
fun GoogleCompleteScreen(signupToken: String, name: String, username: String) {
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
        CountryCityFields(country, city, { country = it }, { city = it })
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
                    runCatching { AppState.api.googleComplete(signupToken, user, displayName.trim(), lang, accountType, gender.takeIf { accountType == "PERSONAL" }, country.ifBlank { null }, city.ifBlank { null }) }
                        .onSuccess { AppState.signIn(it); if (it.user.emailVerified) nav.resetToMain() else nav.replace(Screen.VerifyEmail) }
                        .onFailure { error = it.message }
                    busy = false
                }
            },
        ) { Text(t(T.register)) }
    }
}
