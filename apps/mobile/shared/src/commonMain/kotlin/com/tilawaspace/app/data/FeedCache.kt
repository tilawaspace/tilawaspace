package com.tilawaspace.app.data

import kotlinx.serialization.builtins.ListSerializer

/**
 * The latest few posts of the home feed, kept so the app opens straight onto them (also offline),
 * then swaps in fresh posts when the network answers — like big social apps do.
 * Deliberately small: only the newest [MAX] posts per feed, stored as text (tens of KB) and replaced
 * on every successful refresh. Images come from the image loader's own size-capped disk cache.
 */
object FeedCache {
    const val MAX = 20
    private fun key(scope: String, userId: String?) = "feedcache.v1.$scope.${userId ?: "guest"}"
    private val serializer = ListSerializer(Post.serializer())

    fun load(scope: String, userId: String?): List<Post> {
        if (Demo.on) return emptyList()
        val raw = AppState.pref(key(scope, userId)) ?: return emptyList()
        return runCatching { json.decodeFromString(serializer, raw) }.getOrElse { AppState.setPref(key(scope, userId), null); emptyList() }
    }

    fun save(scope: String, userId: String?, posts: List<Post>) {
        if (Demo.on) return
        runCatching { AppState.setPref(key(scope, userId), json.encodeToString(serializer, posts.take(MAX))) }
    }

    /** On sign-out: drop that account's saved feeds. */
    fun clear(userId: String?) {
        for (scope in listOf("all", "following")) AppState.setPref(key(scope, userId), null)
    }
}
