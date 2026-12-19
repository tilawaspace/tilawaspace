package com.tilawaspace.app.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/**
 * Stories for children (the prophets, the Prophet's life ﷺ, hadith, manners) — the same file as the website
 * (tilawaspace.com/kids/stories.json), kept on the phone after the first load so they read offline too.
 */
@Serializable
data class StoryPage(val ar: String, val en: String, val img: String = "")

@Serializable
data class StoryQuestion(val ar: String, val en: String)

@Serializable
data class KidsStory(
    val id: String, val cat: String, val colors: List<String>, val cover: String, val coverEn: String = "",
    val titleAr: String, val titleEn: String, val pages: List<StoryPage>,
    val lessonAr: String, val lessonEn: String, val sourceAr: String, val sourceEn: String,
    val questions: List<StoryQuestion> = emptyList(),
)

/** A story picture's full address (the file paths are on the website). */
fun storyImage(path: String): String = if (path.startsWith("http")) path else SITE + path

@Serializable
data class StoryCategory(val id: String, val ar: String, val en: String, val icon: String)

@Serializable
data class StoriesFile(val version: Int = 1, val categories: List<StoryCategory>, val stories: List<KidsStory>)

object KidsStories {
    private const val FILE = "kids/books.json"
    // v2: illustrated books (the saved copy of v1 is replaced on the next load).
    private val json = Json { ignoreUnknownKeys = true }
    private var cache: StoriesFile? = null

    /** The stories: fresh from the site when online (and saved), else the saved copy. */
    suspend fun load(): StoriesFile {
        cache?.let { return it }
        val raw = runCatching { AppState.api.siteText(FILE).also { r -> runCatching { com.tilawaspace.app.LocalFiles.write("kids-stories-v2.json", r.encodeToByteArray()) } } }
            .getOrElse { e -> com.tilawaspace.app.LocalFiles.read("kids-stories-v2.json")?.decodeToString() ?: throw e }
        return json.decodeFromString(StoriesFile.serializer(), raw).also { cache = it }
    }

    fun read(childId: String): Set<String> = AppState.pref("kids.storiesRead.$childId")?.split(',')?.filter { it.isNotBlank() }?.toSet() ?: emptySet()
    fun markRead(childId: String, id: String) { AppState.setPref("kids.storiesRead.$childId", (read(childId) + id).joinToString(",")) }
}
