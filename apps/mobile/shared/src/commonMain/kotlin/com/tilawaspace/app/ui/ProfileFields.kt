package com.tilawaspace.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.Country
import com.tilawaspace.app.data.Geo
import com.tilawaspace.app.data.geoCities
import kotlinx.coroutines.delay

// Profile fields shared by sign-up, Google sign-up and profile editing — same choices as the website.

object TP {
    val accountType = Str("نوع الحساب", "Account type")
    val personal = Str("شخصي", "Personal")
    val personalHint = Str("قارئ أو طالب أو معلم", "Reciter, student or teacher")
    val institution = Str("مركز تحفيظ / مؤسسة", "Center / institution")
    val institutionHint = Str("دار تحفيظ أو مسجد أو مدرسة", "Quran school, mosque or academy")
    val gender = Str("الجنس", "Gender")
    val male = Str("ذكر", "Male")
    val female = Str("أنثى", "Female")
    val country = Str("الدولة/المنطقة", "Country/Region")
    val city = Str("المدينة", "City")
    val search = Str("ابحث…", "Search…")
    val chooseCountryFirst = Str("اختر الدولة/المنطقة أولًا", "Choose the country/region first")
    val none = Str("لا يوجد نتائج", "No results")
}

@Composable
private fun TypeCard(selected: Boolean, icon: ImageVector, title: String, hint: String, modifier: Modifier, onClick: () -> Unit) {
    val c = Tilawa.colors
    val shape = RoundedCornerShape(14.dp)
    Column(
        modifier.clip(shape).background(if (selected) c.brandSoft else c.surface)
            .border(if (selected) 2.dp else 1.dp, if (selected) c.brand else c.border, shape)
            .clickable(onClick = onClick).padding(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Icon(icon, null, Modifier.size(26.dp), tint = if (selected) c.brand else c.muted)
        Text(title, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, color = if (selected) c.brand else c.text, style = MaterialTheme.typography.bodyMedium)
        Text(hint, color = c.muted, textAlign = TextAlign.Center, style = MaterialTheme.typography.labelSmall)
    }
}

/** Personal / institution, as two cards. */
@Composable
fun AccountTypePicker(value: String, onChange: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(t(TP.accountType), color = Tilawa.colors.muted, style = MaterialTheme.typography.labelLarge)
        Row(Modifier.fillMaxWidth().height(androidx.compose.foundation.layout.IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            TypeCard(value == "PERSONAL", PhR.User, t(TP.personal), t(TP.personalHint), Modifier.weight(1f).fillMaxHeight()) { onChange("PERSONAL") }
            TypeCard(value == "INSTITUTION", PhR.Buildings, t(TP.institution), t(TP.institutionHint), Modifier.weight(1f).fillMaxHeight()) { onChange("INSTITUTION") }
        }
    }
}

/** Male / female (optional: tap the selected one again to clear). */
@Composable
fun GenderPicker(value: String?, onChange: (String?) -> Unit) {
    val c = Tilawa.colors
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(t(TP.gender), color = c.muted, style = MaterialTheme.typography.labelLarge)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("MALE" to TP.male, "FEMALE" to TP.female).forEach { (k, label) ->
                val on = value == k
                val shape = RoundedCornerShape(50)
                Text(
                    t(label),
                    Modifier.weight(1f).clip(shape).background(if (on) c.brandSoft else c.surface)
                        .border(if (on) 2.dp else 1.dp, if (on) c.brand else c.border, shape)
                        .clickable { onChange(if (on) null else k) }.padding(vertical = 10.dp),
                    textAlign = TextAlign.Center, fontWeight = if (on) FontWeight.Bold else FontWeight.Normal, color = if (on) c.brand else c.text,
                )
            }
        }
    }
}

/** A read-only field that opens a searchable list. */
@Composable
private fun PickerField(label: String, shown: String, enabled: Boolean = true, onOpen: () -> Unit) {
    Box(Modifier.fillMaxWidth()) {
        OutlinedTextField(
            shown, {}, readOnly = true, singleLine = true, enabled = enabled, label = { Text(label) },
            trailingIcon = { Text("▾", color = Tilawa.colors.muted) },
            shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth(),
        )
        Box(Modifier.matchParentSize().padding(top = 8.dp).clickable(enabled = enabled, onClick = onOpen))
    }
}

@Composable
private fun SearchListDialog(title: String, items: List<Pair<String, String>>, loading: Boolean, query: String, onQuery: (String) -> Unit, onPick: (String) -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SearchField(query, onQuery, t(TP.search))
                Box(Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 380.dp)) {
                    when {
                        loading && items.isEmpty() -> Loading(kind = SkeletonKind.Rows, count = 5)
                        items.isEmpty() -> Text(t(TP.none), color = Tilawa.colors.muted, modifier = Modifier.padding(12.dp))
                        else -> LazyColumn {
                            items(items, key = { it.first }) { (value, label) ->
                                Text(label, Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { onPick(value) }.padding(horizontal = 10.dp, vertical = 12.dp))
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {},
        dismissButton = { TextButton(onClick = onDismiss) { Text(t(T.cancel)) } },
    )
}

/** Country (stored by English name) + city (from the country's list), like the website. */
@Composable
fun CountryCityFields(country: String, city: String, onCountry: (String) -> Unit, onCity: (String) -> Unit) {
    val ar = isAr()
    var countries by remember { mutableStateOf<List<Country>>(emptyList()) }
    LaunchedEffect(Unit) { runCatching { Geo.countries() }.onSuccess { countries = it } }
    val selected = countries.firstOrNull { it.en == country || it.code == country }
    var pickCountry by remember { mutableStateOf(false) }
    var pickCity by remember { mutableStateOf(false) }

    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Box(Modifier.weight(1f)) { PickerField(t(TP.country), selected?.let { if (ar) it.ar else it.en } ?: country) { pickCountry = true } }
        Box(Modifier.weight(1f)) { PickerField(t(TP.city), city, enabled = country.isNotBlank()) { pickCity = true } }
    }

    if (pickCountry) {
        var q by remember { mutableStateOf("") }
        val list = countries.filter { q.isBlank() || it.ar.contains(q.trim()) || it.en.contains(q.trim(), ignoreCase = true) || it.code.equals(q.trim(), true) }
            .map { it.en to (if (ar) it.ar else it.en) }
        SearchListDialog(t(TP.country), list, countries.isEmpty(), q, { q = it }, { onCountry(it); onCity(""); pickCountry = false }, { pickCountry = false })
    }
    if (pickCity && selected != null) {
        var q by remember { mutableStateOf("") }
        var res by remember { mutableStateOf<List<Pair<String, String>>>(emptyList()) }
        var loading by remember { mutableStateOf(true) }
        LaunchedEffect(q) {
            delay(200); loading = true
            runCatching { AppState.api.geoCities(selected.code, q.trim()) }
                .onSuccess { r -> res = r.cities.map { it to (if (ar) r.ar[it] ?: it else it) } }
            loading = false
        }
        SearchListDialog(t(TP.city), res, loading, q, { q = it }, { onCity(it); pickCity = false }, { pickCity = false })
    }
}
