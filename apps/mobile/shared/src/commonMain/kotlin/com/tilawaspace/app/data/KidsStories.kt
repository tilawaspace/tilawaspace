package com.tilawaspace.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/**
 * Stories for children (the prophets, the Prophet's life ﷺ, hadith, manners) — the same file as the website
 * (tilawaspace.com/kids/stories.json), kept on the phone after the first load so they read offline too.
 */
@Serializable
data class StoryPage(val ar: String, val en: String, val scene: String)

@Serializable
data class KidsStory(
    val id: String, val cat: String, val colors: List<String>, val cover: String,
    val titleAr: String, val titleEn: String, val pages: List<StoryPage>,
    val lessonAr: String, val lessonEn: String, val sourceAr: String, val sourceEn: String,
)

@Serializable
data class StoryCategory(val id: String, val ar: String, val en: String, val icon: String)

@Serializable
data class StoriesFile(val version: Int = 1, val categories: List<StoryCategory>, val stories: List<KidsStory>)

object KidsStories {
    private const val FILE = "kids/stories.json"
    private val json = Json { ignoreUnknownKeys = true }
    private var cache: StoriesFile? = null

    /** The stories: fresh from the site when online (and saved), else the saved copy. */
    suspend fun load(): StoriesFile {
        cache?.let { return it }
        val raw = runCatching { AppState.api.siteText(FILE).also { r -> runCatching { com.tilawaspace.app.LocalFiles.write("kids-stories.json", r.encodeToByteArray()) } } }
            .getOrElse { e -> com.tilawaspace.app.LocalFiles.read("kids-stories.json")?.decodeToString() ?: throw e }
        return json.decodeFromString(StoriesFile.serializer(), raw).also { cache = it }
    }

    fun read(childId: String): Set<String> = AppState.pref("kids.storiesRead.$childId")?.split(',')?.filter { it.isNotBlank() }?.toSet() ?: emptySet()
    fun markRead(childId: String, id: String) { AppState.setPref("kids.storiesRead.$childId", (read(childId) + id).joinToString(",")) }
}
