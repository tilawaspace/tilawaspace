package com.tilawaspace.app.ui

import com.tilawaspace.app.data.userMessage
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.SITE
import com.tilawaspace.app.openUrl
import com.tilawaspace.shared.res.Res
import com.tilawaspace.shared.res.logo
import kotlinx.coroutines.launch
import org.jetbrains.compose.resources.painterResource

@Composable
internal fun AuthLayout(title: String, content: @Composable () -> Unit) {
    ScreenFrame(title = "") { padding ->
      // Forms stay phone-width on tablets and unfolded foldables.
      AdaptiveWidth(maxWidth = 520.dp) {
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Image(painterResource(Res.drawable.logo), contentDescription = null, modifier = Modifier.size(72.dp))
            Text(title, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
            content()
        }
      }
    }
}

@Composable
internal fun Field(value: String, onChange: (String) -> Unit, label: String, password: Boolean = false, keyboard: KeyboardType = KeyboardType.Text) {
    val pw = rememberPasswordVisibility()
    OutlinedTextField(
        value = value, onValueChange = onChange, label = { Text(label) }, singleLine = true,
        visualTransformation = if (password) pw.transformation else androidx.compose.ui.text.input.VisualTransformation.None,
        trailingIcon = if (password) pw.trailing else null,
        keyboardOptions = KeyboardOptions(keyboardType = if (password) KeyboardType.Password else keyboard, imeAction = ImeAction.Next),
        shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
fun LoginScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var login by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    AuthLayout(t(T.login)) {
        Field(login, { login = it }, t(T.loginField), keyboard = KeyboardType.Email)
        Field(password, { password = it }, t(T.password), password = true)
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
        Button(
            onClick = {
                busy = true; error = null
                scope.launch {
                    runCatching { AppState.api.login(login.trim(), password) }
                        .onSuccess { AppState.signIn(it); if (it.user.emailVerified) nav.resetToMain() else nav.replace(Screen.VerifyEmail) }
                        .onFailure { error = it.userMessage() }
                    busy = false
                }
            },
            enabled = login.isNotBlank() && password.isNotEmpty() && !busy,
            modifier = Modifier.fillMaxWidth(),
        ) { Text(t(T.login)) }
        GoogleButton()
        TextButton(onClick = { nav.push(Screen.ForgotPassword) }) { Text(t(T.forgot)) }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(t(T.noAccount), color = Tilawa.colors.muted)
            TextButton(onClick = { nav.replace(Screen.Register) }) { Text(t(T.register)) }
        }
    }
}

@Composable
fun RegisterScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    val lang = LocalLang.current
    var name by remember { mutableStateOf("") }
    var username by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var accountType by remember { mutableStateOf("PERSONAL") }
    var gender by remember { mutableStateOf<String?>(null) }
    var country by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var agree by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    AuthLayout(t(T.register)) {
        AccountTypePicker(accountType) { accountType = it }
        Field(name, { name = it }, t(T.displayName))
        Field(username, { username = it.filter { c -> c.isLetterOrDigit() || c == '_' || c == '.' }.lowercase() }, t(T.username))
        Field(email, { email = it.trim() }, t(T.email), keyboard = KeyboardType.Email)
        Field(password, { password = it }, t(T.password), password = true)
        if (accountType == "PERSONAL") GenderPicker(gender) { gender = it }
        if (AppState.isHuaweiBuild) CountryCityFields(country, city, { country = it }, { city = it })
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Checkbox(checked = agree, onCheckedChange = { agree = it })
            TextButton(onClick = { nav.push(Screen.Legal("terms")) }) { Text(t(T.agree), style = MaterialTheme.typography.bodySmall) }
        }
        error?.let { Text(it, color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall) }
        Button(
            onClick = {
                busy = true; error = null
                scope.launch {
                    runCatching {
                        AppState.api.register(
                            name.trim(), username, email, password, lang, accountType,
                            gender.takeIf { accountType == "PERSONAL" }, country.ifBlank { null }, city.ifBlank { null },
                        )
                    }
                        .onSuccess { AppState.signIn(it); nav.replace(Screen.VerifyEmail) }
                        .onFailure { error = it.userMessage() }
                    busy = false
                }
            },
            enabled = name.isNotBlank() && username.length >= 3 && email.contains("@") && password.length >= 8 && agree && !busy,
            modifier = Modifier.fillMaxWidth(),
        ) { Text(t(T.register)) }
        GoogleButton()
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(t(T.haveAccount), color = Tilawa.colors.muted)
            TextButton(onClick = { nav.replace(Screen.Login) }) { Text(t(T.login)) }
        }
    }
}

@Composable
fun VerifyEmailScreen() {
    val nav = nav()
    val scope = rememberCoroutineScope()
    var code by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var note by remember { mutableStateOf<String?>(null) }
    val codeSent = t(T.codeSent)

    AuthLayout(t(T.verifyTitle)) {
        Text(t(T.verifyText), color = Tilawa.colors.muted, textAlign = TextAlign.Center)
        Field(code, { code = it.filter(Char::isDigit).take(6) }, t(T.code), keyboard = KeyboardType.Number)
        note?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
        Button(
            onClick = {
                busy = true; note = null
                scope.launch {
                    runCatching { AppState.api.verifyEmail(code) }
                        .onSuccess { AppState.refreshMe(); nav.resetToMain() }
                        .onFailure { note = it.userMessage() }
                    busy = false
                }
            },
            enabled = code.length >= 4 && !busy,
            modifier = Modifier.fillMaxWidth(),
        ) { Text(t(T.verify)) }
        TextButton(onClick = { scope.launch { runCatching { AppState.api.resendVerification() }.onSuccess { note = codeSent }.onFailure { note = it.userMessage() } } }) {
            Text(t(T.resend))
        }
    }
}
