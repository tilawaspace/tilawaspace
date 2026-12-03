package com.tilawaspace.app

import com.tilawaspace.app.data.PrayerTimes
import com.tilawaspace.app.data.RECITERS
import com.tilawaspace.app.data.ayahAudio
import com.tilawaspace.app.data.json
import com.tilawaspace.app.ui.arabicDigits
import com.tilawaspace.app.ui.qiblaBearing
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class Phase2Test {
    @Test
    fun qiblaFromCairoAndLondon() {
        assertTrue(abs(qiblaBearing(30.0444, 31.2357) - 136.1) < 1.0)
        assertTrue(abs(qiblaBearing(51.5074, -0.1278) - 119.0) < 1.0)
    }

    @Test
    fun ayahAudioUrlsMatchTheWebsite() {
        val urls = ayahAudio(RECITERS[0], 2, 255)
        assertEquals("https://everyayah.com/data/Alafasy_128kbps/002255.mp3", urls[0])
        assertEquals("https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3", urls[1])
    }

    @Test
    fun arabicNumbers() = assertEquals("١١٤", arabicDigits(114))

    @Test
    fun decodesPrayerTimes() {
        val body = """{"date":"2026-12-03","hijri":{"formatted":"12 جمادى الآخرة 1448","day":12,"month":6,"year":1448},
            "location":{"city":null,"lat":30,"lng":31,"tz":"Africa/Cairo"},"method":"Egyptian","madhab":"shafi",
            "times":{"fajr":{"iso":"2026-12-03T03:05:00.000Z","local":"05:05"},"isha":{"iso":"2026-12-03T16:15:00.000Z","local":"18:15"}},
            "tomorrowFajr":{"iso":"2026-12-04T03:06:00.000Z","local":"05:06"},"qibla":136.1}"""
        val p = json.decodeFromString(PrayerTimes.serializer(), body)
        assertEquals("05:05", p.times["fajr"]?.local)
        assertEquals(136.1, p.qibla)
    }
}
