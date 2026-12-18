package com.tilawaspace.app.data

import kotlinx.serialization.builtins.ListSerializer

/**
 * Profiles seen lately (the member's own first), kept so a profile opens at once from the phone —
 * header and latest posts — and is then refreshed quietly from the server when something changed.
 * Small and bounded: the last [KEEP] profiles, each with its newest [POSTS] posts, per viewer.
 */
object ProfileCache {
    private const val KEEP = 8
    private const val POSTS = 20
    private val postsSerializer = ListSerializer(Post.serializer())

    private fun viewer() = AppState.me.value?.id ?: "guest"
    private fun key(kind: String, username: String) = "profilecache.v1.${viewer()}.$kind.${username.lowercase()}"
    private fun indexKey() = "profilecache.v1.${viewer()}.index"

    fun profile(username: String): Profile? {
        if (Demo.on) return null
        val raw = AppState.pref(key("p", username)) ?: return null
        return runCatching { json.decodeFromString(Profile.serializer(), raw) }.getOrNull()
    }

    fun posts(username: String): List<Post> {
        if (Demo.on) return emptyList()
        val raw = AppState.pref(key("posts", username)) ?: return emptyList()
        return runCatching { json.decodeFromString(postsSerializer, raw) }.getOrElse { emptyList() }
    }

    fun saveProfile(username: String, p: Profile) {
        if (Demo.on) return
        runCatching { AppState.setPref(key("p", username), json.encodeToString(Profile.serializer(), p)) }
        touch(username)
    }

    fun savePosts(username: String, posts: List<Post>) {
        if (Demo.on) return
        runCatching { AppState.setPref(key("posts", username), json.encodeToString(postsSerializer, posts.take(POSTS))) }
        touch(username)
    }

    /** Most recent first; the oldest beyond [KEEP] are dropped (never the member's own). */
    private fun touch(username: String) {
        val u = username.lowercase()
        val mine = AppState.me.value?.username?.lowercase()
        val list = (listOf(u) + (AppState.pref(indexKey())?.split(",")?.filter { it.isNotBlank() && it != u } ?: emptyList()))
        val keep = list.filter { it == mine }.plus(list.filter { it != mine }).distinct()
        val (kept, dropped) = if (keep.size > KEEP) keep.take(KEEP) to keep.drop(KEEP) else keep to emptyList()
        dropped.forEach { AppState.setPref(key("p", it), null); AppState.setPref(key("posts", it), null) }
        AppState.setPref(indexKey(), kept.joinToString(","))
    }

    /** On sign-out: forget what this account saw. */
    fun clear() {
        AppState.pref(indexKey())?.split(",")?.forEach { AppState.setPref(key("p", it), null); AppState.setPref(key("posts", it), null) }
        AppState.setPref(indexKey(), null)
    }
}
