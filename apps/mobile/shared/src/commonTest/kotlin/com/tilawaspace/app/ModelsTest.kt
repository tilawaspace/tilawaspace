package com.tilawaspace.app

import com.tilawaspace.app.data.Page
import com.tilawaspace.app.data.Post
import com.tilawaspace.app.data.SURAHS
import com.tilawaspace.app.data.json
import com.tilawaspace.app.data.mediaUrl
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ModelsTest {
    @Test
    fun readsAFeedPageFromTheApi() {
        val body = """
            {"data":[{"id":"p1","author":{"id":"u1","username":"omar","displayName":"Omar","avatarUrl":null,"accountType":"PERSONAL","isTeacher":false,"isVerified":true,"country":"Egypt","extra":1},
            "type":"RECITATION","content":"سورة الملك","mediaUrl":"/uploads/a.mp3","mediaKind":"AUDIO","surahNumber":67,"ayahFrom":1,"ayahTo":10,
            "visibility":"PUBLIC","evaluationEnabled":true,"likeCount":3,"commentCount":1,"evaluationCount":2,"likedByMe":false,"bookmarkedByMe":true,
            "createdAt":"2026-12-03T10:00:00.000Z","isHidden":false}],"nextCursor":"r:20"}
        """.trimIndent()
        val page = json.decodeFromString(Page.serializer(Post.serializer()), body)
        assertEquals(1, page.data.size)
        assertEquals("r:20", page.nextCursor)
        val p = page.data[0]
        assertEquals(67, p.surahNumber)
        assertTrue(p.author.isVerified)
        assertEquals("https://tilawaspace.com/uploads/a.mp3", mediaUrl(p.mediaUrl))
    }

    @Test
    fun hasAll114Surahs() {
        assertEquals(114, SURAHS.size)
        assertEquals("الفاتحة", SURAHS.first().nameAr)
        assertEquals(6, SURAHS.last().ayahs)
    }
}
