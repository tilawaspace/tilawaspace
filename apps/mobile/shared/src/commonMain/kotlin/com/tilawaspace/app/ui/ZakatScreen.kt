package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Zakat

private val ANIMALS = mapOf(
    "sheep" to Str("شاة", "sheep/goat"),
    "bintMakhad" to Str("بنت مخاض (ناقة أتمّت سنة)", "bint makhad (1-year-old she-camel)"),
    "bintLabun" to Str("بنت لبون (ناقة أتمّت سنتين)", "bint labun (2-year-old she-camel)"),
    "hiqqah" to Str("حِقّة (ناقة أتمّت ثلاث سنين)", "hiqqah (3-year-old she-camel)"),
    "jadhaah" to Str("جَذَعة (ناقة أتمّت أربع سنين)", "jadha'ah (4-year-old she-camel)"),
    "tabi" to Str("تبيع (عجل أتمّ سنة)", "tabi' (1-year-old calf)"),
    "musinnah" to Str("مُسِنّة (بقرة أتمّت سنتين)", "musinnah (2-year-old cow)"),
)

private fun fmt(d: Double): String {
    val r = kotlin.math.round(d * 100) / 100
    return if (r % 1.0 == 0.0) r.toLong().toString() else r.toString()
}

/** Zakat calculator: money & gold, trade, shares, crops, livestock, treasure, zakat al-fitr (same rules as the website). */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ZakatScreen() {
    val ar = isAr()
    fun L(a: String, e: String) = if (ar) a else e
    var tab by remember { mutableIntStateOf(0) }
    // Values typed by the member (prices are remembered on the phone).
    val v = remember { mutableStateMapOf<String, String>().apply {
        AppState.pref("zakat.gold")?.let { put("goldPrice", it) }
        AppState.pref("zakat.silver")?.let { put("silverPrice", it) }
        AppState.pref("zakat.currency")?.let { put("currency", it) }
        put("persons", "1"); put("ratio", "25")
    } }
    var silverBasis by remember { mutableStateOf(false) }
    var irrigation by remember { mutableStateOf("rain") }
    fun n(k: String) = v[k]?.replace(',', '.')?.replace('٫', '.')?.toDoubleOrNull()?.coerceAtLeast(0.0) ?: 0.0
    val cur = v["currency"]?.takeIf { it.isNotBlank() }?.let { " $it" } ?: ""
    val goldPrice = n("goldPrice"); val silverPrice = n("silverPrice")

    @Composable fun Num(key: String, label: String, hint: String? = null) {
        OutlinedTextField(
            v[key] ?: "", { s ->
                v[key] = s.filter { it.isDigit() || it == '.' || it == ',' || it == '٫' }.take(15)
                when (key) { "goldPrice" -> AppState.setPref("zakat.gold", v[key]); "silverPrice" -> AppState.setPref("zakat.silver", v[key]) }
            },
            label = { Text(label) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
            supportingText = hint?.let { { Text(it) } },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        )
    }
    @Composable fun ResultBox(due: Boolean, text: String, sub: String? = null) {
        Surface(shape = RoundedCornerShape(14.dp), color = if (due) Tilawa.colors.brandSoft else Tilawa.colors.surface2, modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                sub?.let { Text(it, color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall) }
                Text(text, fontWeight = FontWeight.Bold, color = if (due) Tilawa.colors.brand else Tilawa.colors.text, style = MaterialTheme.typography.titleMedium)
            }
        }
    }
    @Composable fun Prices() {
        Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            SectionTitle(L("الأسعار اليوم", "Today's prices"))
            Num("goldPrice", L("سعر جرام الذهب عيار 24", "Price of 1 g of 24k gold"))
            Num("silverPrice", L("سعر جرام الفضة", "Price of 1 g of silver"))
            OutlinedTextField(v["currency"] ?: "", { v["currency"] = it.take(10); AppState.setPref("zakat.currency", it.take(10)) }, label = { Text(L("العملة (اختياري)", "Currency (optional)")) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Text(L("نصاب الذهب 85 جرامًا عيار 24، ونصاب الفضة 595 جرامًا.", "Nisab: 85 g of 24k gold or 595 g of silver."), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            if (goldPrice <= 0) Text(L("أدخل سعر جرام الذهب لحساب النصاب.", "Enter the gold price to work out the nisab."), color = Tilawa.colors.danger, style = MaterialTheme.typography.bodySmall)
        } }
    }
    fun moneyText(r: Zakat.Result) = if (r.due) "${L("الزكاة الواجبة", "Zakat due")}: ${fmt(r.zakat)}$cur" else L("لم يبلغ النصاب — لا زكاة.", "Below the nisab — no zakat.")
    fun animals(list: List<Pair<Int, String>>) = if (list.isEmpty()) L("لم تبلغ النصاب", "Below the nisab") else list.joinToString(L(" و ", " and ")) { (c, k) -> "$c × ${ANIMALS[k]?.get(if (ar) "ar" else "en")}" }

    val tabs = listOf(L("المال والذهب", "Money & gold"), L("التجارة", "Trade"), L("الأسهم", "Shares"), L("الزروع", "Crops"), L("الأنعام", "Livestock"), L("الركاز", "Treasure"), L("زكاة الفطر", "Zakat al-Fitr"))
    ScreenFrame(title = L("حاسبة الزكاة", "Zakat calculator")) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding()) {
            ScrollableTabRow(selectedTabIndex = tab, containerColor = Tilawa.colors.surface, edgePadding = 8.dp) {
                tabs.forEachIndexed { i, s -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(s) }) }
            }
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (tab in listOf(0, 1, 2, 5)) Prices()
                when (tab) {
                    0 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("النقود والمدخرات", "Cash and savings"))
                        Num("cash", L("النقود في اليد", "Cash in hand")); Num("bank", L("الأرصدة البنكية والودائع", "Bank balances and deposits"))
                        Num("receivables", L("ديون لك مرجوّة السداد", "Money owed to you")); Num("stocks", L("أسهم وصناديق للمتاجرة", "Shares held for trading"))
                        Num("other", L("أموال أخرى", "Other money"))
                        SectionTitle(L("الذهب والفضة (بالجرام)", "Gold and silver (grams)"))
                        Num("g24", L("ذهب عيار 24", "24k gold")); Num("g21", L("ذهب عيار 21", "21k gold")); Num("g18", L("ذهب عيار 18", "18k gold")); Num("silver", L("فضة", "Silver"))
                        Text(L("حليّ المرأة المعدّ للبس: الجمهور لا يوجبون فيه الزكاة، والحنفية يوجبونها. أدخله إن أردت الأحوط.", "Worn jewellery: most scholars see no zakat on it; the Hanafis say it is due. Include it to be safe."), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        Num("debts", L("ديون عليك حالّة (تُخصم)", "Debts you owe now (deducted)"))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilterChip(!silverBasis, { silverBasis = false }, label = { Text(L("نصاب الذهب", "Gold nisab")) })
                            FilterChip(silverBasis, { silverBasis = true }, label = { Text(L("نصاب الفضة", "Silver nisab")) })
                        }
                        val r = Zakat.money(n("cash"), n("bank"), n("receivables"), n("stocks"), n("other"), n("g24"), n("g21"), n("g18"), n("silver"), n("debts"), goldPrice, silverPrice, silverBasis)
                        ResultBox(r.due, moneyText(r), "${L("صافي المال", "Net")}: ${fmt(r.base)}$cur · ${L("النصاب", "Nisab")}: ${fmt(r.nisab)}$cur")
                    } }
                    1 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("عروض التجارة", "Trade goods"))
                        Num("inv", L("قيمة البضاعة بسعر البيع اليوم", "Stock at today's selling price")); Num("tcash", L("النقد لدى التجارة", "Business cash"))
                        Num("trec", L("ديون مرجوّة على العملاء", "Collectable customer debts")); Num("tliab", L("ديون حالّة على التجارة", "Business debts due"))
                        Text(L("لا زكاة في الأصول الثابتة كالمحل والأجهزة.", "No zakat on fixed assets such as premises and equipment."), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                        val r = Zakat.trade(n("inv"), n("tcash"), n("trec"), n("tliab"), goldPrice)
                        ResultBox(r.due, moneyText(r), "${L("النصاب", "Nisab")}: ${fmt(r.nisab)}$cur")
                    } }
                    2 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("الأسهم والاستثمارات", "Shares and investments"))
                        Num("strade", L("أسهم للمضاربة (القيمة السوقية)", "Trading shares (market value)"))
                        Num("slong", L("أسهم للاستثمار طويل الأجل", "Long-term shares (market value)"))
                        Num("ratio", L("نسبة الأصول الزكوية في الشركة %", "Company's zakatable assets %"), L("من القوائم المالية؛ التقدير الشائع 25%.", "From the financial statements; 25% is a common estimate."))
                        val r = Zakat.shares(n("strade"), n("slong"), n("ratio").coerceAtMost(100.0), goldPrice)
                        ResultBox(r.due, moneyText(r), "${L("الوعاء الزكوي", "Base")}: ${fmt(r.base)}$cur")
                    } }
                    3 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("الزروع والثمار", "Crops and fruits"))
                        Num("kg", L("وزن المحصول بالكيلوجرام", "Harvest weight (kg)"), L("النصاب ≈ 653 كجم، ويُزكّى عند الحصاد.", "Nisab ≈ 653 kg, due at harvest."))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            FilterChip(irrigation == "rain", { irrigation = "rain" }, label = { Text(L("مطر/أنهار 10%", "Rain 10%")) })
                            FilterChip(irrigation == "irrigated", { irrigation = "irrigated" }, label = { Text(L("ري بكلفة 5%", "Paid irrigation 5%")) })
                            FilterChip(irrigation == "mixed", { irrigation = "mixed" }, label = { Text(L("الاثنان 7.5%", "Both 7.5%")) })
                        }
                        val kg = Zakat.crops(n("kg"), irrigation)
                        ResultBox(kg > 0, if (kg > 0) "${L("الزكاة", "Zakat")}: ${fmt(kg)} ${L("كجم", "kg")}" else L("لم يبلغ النصاب", "Below the nisab"))
                    } }
                    4 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("بهيمة الأنعام السائمة", "Grazing livestock"))
                        Num("camels", L("الإبل (النصاب 5)", "Camels (nisab 5)")); Num("cattle", L("البقر والجاموس (النصاب 30)", "Cattle (nisab 30)")); Num("sheep", L("الغنم والماعز (النصاب 40)", "Sheep & goats (nisab 40)"))
                        ResultBox(true, "🐪 ${animals(Zakat.camels(n("camels").toInt()))}\n🐄 ${animals(Zakat.cattle(n("cattle").toInt()))}\n🐑 ${animals(Zakat.sheep(n("sheep").toInt()))}")
                    } }
                    5 -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("الركاز والمعادن", "Treasure and minerals"))
                        Num("rikaz", L("قيمة الركاز (كنز مدفون) — الخُمس", "Buried treasure — one fifth"))
                        Num("minerals", L("قيمة المعادن المستخرجة — 2.5%", "Extracted minerals — 2.5%"))
                        val minNisab = Zakat.GOLD_NISAB_G * goldPrice
                        val minDue = minNisab > 0 && n("minerals") >= minNisab
                        ResultBox(true, "${L("الركاز", "Treasure")}: ${fmt(n("rikaz") * 0.2)}$cur\n${L("المعادن", "Minerals")}: ${if (minDue) fmt(n("minerals") * 0.025) + cur else L("لم تبلغ النصاب", "below the nisab")}")
                    } }
                    else -> Card { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        SectionTitle(L("زكاة الفطر", "Zakat al-Fitr"))
                        Num("persons", L("عدد الأفراد (أنت ومن تعول)", "People (you and dependants)"))
                        Num("saa", L("سعر الصاع (≈ 2.5 كجم) من قوت البلد", "Price of one saa' (≈ 2.5 kg) of staple food"))
                        val p = n("persons").toInt()
                        ResultBox(true, "${L("طعامًا", "Food")}: ${fmt(p * Zakat.FITR_KG)} ${L("كجم", "kg")}" + (if (n("saa") > 0) "\n${L("نقدًا", "Money")}: ${fmt(p * n("saa"))}$cur" else ""))
                        Text(L("تُخرج قبل صلاة العيد، ويجوز تقديمها بيوم أو يومين.", "Give it before the Eid prayer; a day or two earlier is fine."), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
                    } }
                }
                Text(L("الحاسبة للتيسير، وفي المسائل الخاصة استشر أهل العلم. يشترط مرور حول قمري كامل على بلوغ النصاب في زكاة المال.", "This is a helpful estimate; ask a scholar about special cases. Zakat on wealth is due after a full lunar year above the nisab."), color = Tilawa.colors.muted, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}
