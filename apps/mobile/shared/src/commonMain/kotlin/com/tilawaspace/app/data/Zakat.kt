package com.tilawaspace.app.data

/** Same rules as the website (apps/web/src/lib/zakat.ts). */
object Zakat {
    const val GOLD_NISAB_G = 85.0
    const val SILVER_NISAB_G = 595.0
    const val CROPS_NISAB_KG = 653.0
    const val FITR_KG = 2.5

    data class Result(val base: Double, val nisab: Double, val due: Boolean, val zakat: Double)

    fun goldPure(g24: Double, g21: Double, g18: Double) = g24 + g21 * 21 / 24 + g18 * 18 / 24

    fun money(cash: Double, bank: Double, receivables: Double, stocks: Double, other: Double, g24: Double, g21: Double, g18: Double,
              silver: Double, debts: Double, goldPrice: Double, silverPrice: Double, silverBasis: Boolean): Result {
        val total = cash + bank + receivables + stocks + other + goldPure(g24, g21, g18) * goldPrice + silver * silverPrice
        val net = (total - debts).coerceAtLeast(0.0)
        val nisab = if (silverBasis) SILVER_NISAB_G * silverPrice else GOLD_NISAB_G * goldPrice
        val due = nisab > 0 && net >= nisab
        return Result(net, nisab, due, if (due) net * 0.025 else 0.0)
    }

    fun trade(inventory: Double, cash: Double, receivables: Double, liabilities: Double, goldPrice: Double): Result {
        val net = (inventory + cash + receivables - liabilities).coerceAtLeast(0.0)
        val nisab = GOLD_NISAB_G * goldPrice
        val due = nisab > 0 && net >= nisab
        return Result(net, nisab, due, if (due) net * 0.025 else 0.0)
    }

    fun shares(trading: Double, longTerm: Double, ratioPercent: Double, goldPrice: Double): Result {
        val base = trading + longTerm * ratioPercent / 100
        val nisab = GOLD_NISAB_G * goldPrice
        val due = nisab > 0 && base >= nisab
        return Result(base, nisab, due, if (due) base * 0.025 else 0.0)
    }

    /** irrigation: "rain" 10% · "irrigated" 5% · "mixed" 7.5%. Returns kg due (0 below the nisab). */
    fun crops(kg: Double, irrigation: String): Double {
        val rate = when (irrigation) { "rain" -> 0.1; "irrigated" -> 0.05; else -> 0.075 }
        return if (kg >= CROPS_NISAB_KG) kg * rate else 0.0
    }

    fun camels(n: Int): List<Pair<Int, String>> = when {
        n < 5 -> emptyList()
        n < 25 -> listOf(n / 5 to "sheep")
        n <= 35 -> listOf(1 to "bintMakhad")
        n <= 45 -> listOf(1 to "bintLabun")
        n <= 60 -> listOf(1 to "hiqqah")
        n <= 75 -> listOf(1 to "jadhaah")
        n <= 90 -> listOf(2 to "bintLabun")
        n <= 120 -> listOf(2 to "hiqqah")
        else -> {
            val m = n - n % 10
            (m / 50 downTo 0).firstNotNullOfOrNull { h -> (m - h * 50).takeIf { it % 40 == 0 }?.let { listOf(it / 40 to "bintLabun", h to "hiqqah").filter { p -> p.first > 0 } } } ?: emptyList()
        }
    }

    fun cattle(n: Int): List<Pair<Int, String>> = when {
        n < 30 -> emptyList()
        n < 40 -> listOf(1 to "tabi")
        n < 60 -> listOf(1 to "musinnah")
        else -> {
            val m = n - n % 10
            (m / 40 downTo 0).firstNotNullOfOrNull { b -> (m - b * 40).takeIf { it % 30 == 0 }?.let { listOf(it / 30 to "tabi", b to "musinnah").filter { p -> p.first > 0 } } } ?: emptyList()
        }
    }

    fun sheep(n: Int): List<Pair<Int, String>> = when {
        n < 40 -> emptyList()
        n <= 120 -> listOf(1 to "sheep")
        n <= 200 -> listOf(2 to "sheep")
        n <= 399 -> listOf(3 to "sheep")
        else -> listOf(n / 100 to "sheep")
    }
}
