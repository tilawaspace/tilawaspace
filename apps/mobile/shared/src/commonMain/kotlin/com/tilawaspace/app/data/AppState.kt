package com.tilawaspace.app.data

import com.russhwolf.settings.Settings
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString

/**
 * App-wide state: the signed-in member (remembered on the device so the app opens signed in,
 * then confirmed with the server), language and theme.
 */
object AppState {
    private val settings: Settings = Settings()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    var isHuaweiBuild = false

    val api = Api { settings.getStringOrNull(KEY_TOKEN) }

    private val _me = MutableStateFlow(settings.getStringOrNull(KEY_ME)?.let { runCatching { json.decodeFromString<Me>(it) }.getOrNull() })
    val me: StateFlow<Me?> = _me

    // First run: the phone's language (Arabic phones → Arabic, anything else → English); then the member's choice.
    private val _lang = MutableStateFlow(settings.getStringOrNull(KEY_LANG) ?: com.tilawaspace.app.deviceLanguage())
    val lang: StateFlow<String> = _lang

    /** "system" | "light" | "dark" */
    private val _theme = MutableStateFlow(settings.getString(KEY_THEME, "system"))
    val theme: StateFlow<String> = _theme

    val signedIn get() = settings.getStringOrNull(KEY_TOKEN) != null

    /** The session token (null when signed out). */
    fun token(): String? = settings.getStringOrNull(KEY_TOKEN)

    init {
        if (signedIn) refreshMe()
    }

    fun refreshMe() = scope.launch {
        try {
            setMe(api.me())
        } catch (e: ApiException) {
            if (e.status == 401 || e.code == "ACCOUNT_SUSPENDED") signOut()
        } catch (_: Exception) { /* offline: keep the remembered member */ }
    }

    fun signIn(auth: AuthResponse) {
        settings.putString(KEY_TOKEN, auth.token)
        setMe(auth.user)
        // Keep the language the app is in (signing in must not switch it); the account follows it instead,
        // so notifications and emails arrive in the same language.
        if (auth.user.locale != _lang.value) {
            val want = _lang.value
            scope.launch {
                runCatching { api.updateMe(kotlinx.serialization.json.buildJsonObject { put("locale", kotlinx.serialization.json.JsonPrimitive(want)) }) }
                refreshMe()
            }
        }
        Realtime.start()   // reconnect with the member's token
        Push.register()    // this phone receives the member's notifications
    }

    /** A new session token (after a password change the server signs out the other devices). */
    fun replaceToken(token: String) { settings.putString(KEY_TOKEN, token) }

    fun setMe(me: Me) {
        _me.value = me
        settings.putString(KEY_ME, json.encodeToString(me))
    }

    fun signOut() {
        // Stop pushing this member's notifications to this phone (uses the token before it's removed).
        token()?.let { Push.unregister(it) }
        runCatching { com.tilawaspace.app.GoogleAuth.signOut() }
        FeedCache.clear(_me.value?.id)
        ProfileCache.clear()
        settings.remove(KEY_TOKEN)
        settings.remove(KEY_ME)
        _me.value = null
        Realtime.start()
    }

    // Small preferences (prayer place, reciter, last read…)
    fun pref(key: String): String? = settings.getStringOrNull("pref.$key")
    fun setPref(key: String, value: String?) { if (value == null) settings.remove("pref.$key") else settings.putString("pref.$key", value) }

    fun setLang(lang: String) {
        val changed = _lang.value != lang
        _lang.value = lang; settings.putString(KEY_LANG, lang)
        // The home-screen widgets follow the app's language right away.
        if (changed) com.tilawaspace.app.switchWidgetsLanguage(lang)
    }
    fun setTheme(theme: String) { _theme.value = theme; settings.putString(KEY_THEME, theme) }

    private const val KEY_TOKEN = "token"
    private const val KEY_ME = "me"
    private const val KEY_LANG = "lang"
    private const val KEY_THEME = "theme"
}
