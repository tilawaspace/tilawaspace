package com.tilawaspace.app.data

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * Kids mode stays on until a parent leaves it with the PIN: closing the app, a notification or a link
 * all come back to the child's screen. Kept on the phone for the signed-in account only.
 */
object KidsLock {
    private fun key() = "kids.lock.${AppState.me.value?.id ?: "none"}"
    private val _active = MutableStateFlow(AppState.pref(key()))
    /** The child whose kids mode is on, or null. */
    val active: StateFlow<String?> = _active

    /** After sign-in / account change: read this account's lock. */
    fun reload() { _active.value = if (AppState.me.value == null) null else AppState.pref(key()) }

    fun enter(childId: String) { AppState.setPref(key(), childId); _active.value = childId }

    /** Only after the parent's PIN. */
    fun exit() { AppState.setPref(key(), null); _active.value = null }
}
