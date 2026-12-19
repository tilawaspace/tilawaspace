package com.tilawaspace.app.data

import kotlin.random.Random

/**
 * Leaving kids mode without internet. The server checks the parent's PIN; once the PIN has been set or checked on
 * this device, a salted, stretched hash of it (never the PIN itself) is kept per account, so the parent can leave
 * kids mode offline too. Online, the server stays the reference (a PIN changed on another device takes over on the
 * next online check). A few wrong tries offline pause the pad for a moment.
 */
object KidsPin {
    private fun key() = "kids.pinHash.${AppState.me.value?.id ?: "none"}"
    private var wrong = 0
    private var pausedUntil = 0L
    private fun now() = kotlinx.datetime.Clock.System.now().toEpochMilliseconds()

    /** Remember the PIN the server just accepted (or that was just set). */
    fun remember(pin: String) {
        val salt = Random.nextBytes(16).toHex()
        AppState.setPref(key(), "$salt:${hash(salt, pin)}")
        wrong = 0
    }

    /** Seconds to wait after too many wrong offline tries (0 = free to try). */
    fun waitSeconds(): Int = ((pausedUntil - now()).coerceAtLeast(0) / 1000).toInt()

    /** Offline check: true / false, or null when this device has never seen the PIN. */
    fun check(pin: String): Boolean? {
        val saved = AppState.pref(key()) ?: return null
        val salt = saved.substringBefore(":")
        val ok = hash(salt, pin) == saved.substringAfter(":")
        if (ok) wrong = 0 else if (++wrong >= 5) { pausedUntil = now() + 30_000; wrong = 0 }
        return ok
    }

    private fun hash(salt: String, pin: String): String {
        var h = sha256("$salt|$pin".encodeToByteArray())
        repeat(5000) { h = sha256(h + salt.encodeToByteArray()) }
        return h.toHex()
    }

    private fun ByteArray.toHex() = joinToString("") { (it.toInt() and 0xff).toString(16).padStart(2, '0') }

    private val K = intArrayOf(
        0x428a2f98, 0x71374491, -0x4a3f0431, -0x164a245b, 0x3956c25b, 0x59f111f1, -0x6dc07d5c, -0x54e3a12b,
        -0x27f85568, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, -0x7f214e02, -0x6423f959, -0x3e640e8c,
        -0x1b64963f, -0x1041b87a, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        -0x67c1aeae, -0x57ce3993, -0x4ffcd838, -0x40a68039, -0x391ff40d, -0x2a586eb9, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, -0x7e3d36d2, -0x6d8dd37b,
        -0x5d40175f, -0x57e599b5, -0x3db47490, -0x3893ae5d, -0x2e6d17e7, -0x2966f9dc, -0xbf1ca7b, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, -0x7b3787ec, -0x7338fdf8, -0x6f410006, -0x5baf9315, -0x41065c09, -0x398e870e,
    )

    /** SHA-256 (small, dependency-free; only used for the local PIN check). */
    internal fun sha256(msg: ByteArray): ByteArray {
        val h = intArrayOf(0x6a09e667, -0x4498517b, 0x3c6ef372, -0x5ab00ac6, 0x510e527f, -0x64fa9774, 0x1f83d9ab, 0x5be0cd19)
        val bitLen = msg.size.toLong() * 8
        val padLen = ((msg.size + 9 + 63) / 64) * 64
        val p = ByteArray(padLen)
        msg.copyInto(p); p[msg.size] = 0x80.toByte()
        for (i in 0 until 8) p[padLen - 1 - i] = (bitLen ushr (8 * i)).toByte()
        val w = IntArray(64)
        for (chunk in 0 until padLen / 64) {
            for (i in 0 until 16) {
                val o = chunk * 64 + i * 4
                w[i] = ((p[o].toInt() and 0xff) shl 24) or ((p[o + 1].toInt() and 0xff) shl 16) or ((p[o + 2].toInt() and 0xff) shl 8) or (p[o + 3].toInt() and 0xff)
            }
            for (i in 16 until 64) {
                val s0 = w[i - 15].rotateRight(7) xor w[i - 15].rotateRight(18) xor (w[i - 15] ushr 3)
                val s1 = w[i - 2].rotateRight(17) xor w[i - 2].rotateRight(19) xor (w[i - 2] ushr 10)
                w[i] = w[i - 16] + s0 + w[i - 7] + s1
            }
            var a = h[0]; var b = h[1]; var c = h[2]; var d = h[3]; var e = h[4]; var f = h[5]; var g = h[6]; var hh = h[7]
            for (i in 0 until 64) {
                val t1 = hh + (e.rotateRight(6) xor e.rotateRight(11) xor e.rotateRight(25)) + ((e and f) xor (e.inv() and g)) + K[i] + w[i]
                val t2 = (a.rotateRight(2) xor a.rotateRight(13) xor a.rotateRight(22)) + ((a and b) xor (a and c) xor (b and c))
                hh = g; g = f; f = e; e = d + t1; d = c; c = b; b = a; a = t1 + t2
            }
            h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh
        }
        val out = ByteArray(32)
        for (i in 0 until 8) for (j in 0 until 4) out[i * 4 + j] = (h[i] ushr (24 - 8 * j)).toByte()
        return out
    }
}
