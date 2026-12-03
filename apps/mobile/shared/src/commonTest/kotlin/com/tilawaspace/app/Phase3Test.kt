package com.tilawaspace.app

import com.tilawaspace.app.data.ConversationItem
import com.tilawaspace.app.data.Page
import com.tilawaspace.app.data.RecitationRequest
import com.tilawaspace.app.data.TeacherCard
import com.tilawaspace.app.data.body
import com.tilawaspace.app.data.json
import com.tilawaspace.app.data.omitIfNull
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse

class Phase3Test {
    private val u = """{"id":"u1","username":"ali","displayName":"Ali","accountType":"PERSONAL","isTeacher":true,"isVerified":false,"country":"EG"}"""

    @Test
    fun decodesTeachers() {
        val body = """{"data":[{"id":"u1","username":"ali","displayName":"Ali","city":"Cairo","teacherProfile":{"specializations":["HIFZ"],"teachingModes":["ONLINE"],"isFree":true},"rating":{"average":4.8,"count":12}}],"nextCursor":"20"}"""
        val p = json.decodeFromString(Page.serializer(TeacherCard.serializer()), body)
        assertEquals(4.8, p.data[0].rating.average)
        assertEquals("HIFZ", p.data[0].teacherProfile?.specializations?.first())
    }

    @Test
    fun decodesConversations() {
        val body = """{"data":[{"id":"c1","other":$u,"lastMessage":{"id":"m1","senderId":"u1","body":null,"mediaUrl":null,"mediaKind":null,"deleted":true,"createdAt":"2026-12-03T10:00:00.000Z"},"lastMessageAt":"2026-12-03T10:00:00.000Z","unread":2}],"nextCursor":null}"""
        val p = json.decodeFromString(Page.serializer(ConversationItem.serializer()), body)
        assertEquals(2, p.data[0].unread)
        assertEquals(true, p.data[0].lastMessage?.deleted)
    }

    @Test
    fun decodesReviewRequest() {
        val body = """{"id":"r1","status":"COMPLETED","service":"HIFZ_TEST","surahNumber":67,"ayahFrom":1,"ayahTo":10,"member":$u,"reviewer":$u,"overall":9,"mistakes":[{"ayah":3,"type":"TAJWEED"}],"memberRating":null,"surahNameAr":"الملك"}"""
        val r = json.decodeFromString(RecitationRequest.serializer(), body)
        assertEquals(9, r.overall)
        assertEquals(3, r.mistakes[0].ayah)
    }

    @Test
    fun jsonBodyLeavesOutOmittedKeys() {
        val b = body("a" to 1, "b" to omitIfNull(null), "c" to null, "d" to listOf("x"))
        assertFalse("b" in b)
        assertEquals("null", b["c"].toString())
        assertEquals("[\"x\"]", b["d"].toString())
    }
}
