package com.tilawaspace.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.tilawaspace.app.data.AppState
import com.tilawaspace.app.data.SITE
import com.tilawaspace.app.openUrl

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen() {
    val nav = nav()
    val lang by AppState.lang.collectAsState()
    val theme by AppState.theme.collectAsState()
    val me by AppState.me.collectAsState()
    ScreenFrame(title = t(T.settings)) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Card {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(t(T.language), style = MaterialTheme.typography.titleMedium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = lang == "ar", onClick = { AppState.setLang("ar") }, label = { Text("العربية") })
                        FilterChip(selected = lang == "en", onClick = { AppState.setLang("en") }, label = { Text("English") })
                    }
                    Text(t(T.theme), style = MaterialTheme.typography.titleMedium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("system" to T.themeSystem, "light" to T.themeLight, "dark" to T.themeDark).forEach { (v, label) ->
                            FilterChip(selected = theme == v, onClick = { AppState.setTheme(v) }, label = { Text(t(label)) })
                        }
                    }
                }
            }
            Card {
                Column(Modifier.padding(8.dp)) {
                    if (me != null) TextButton(onClick = { openUrl("$SITE/settings") }, modifier = Modifier.fillMaxWidth()) { Text(t(T.accountSettings)) }
                    TextButton(onClick = { openUrl(SITE) }, modifier = Modifier.fillMaxWidth()) { Text(t(T.openWebsite)) }
                    TextButton(onClick = { openUrl("$SITE/privacy") }, modifier = Modifier.fillMaxWidth()) { Text(t(T.privacy)) }
                    TextButton(onClick = { openUrl("$SITE/terms") }, modifier = Modifier.fillMaxWidth()) { Text(t(T.terms)) }
                }
            }
            if (me != null) {
                OutlinedButton(onClick = { AppState.signOut(); nav.resetToMain() }, modifier = Modifier.fillMaxWidth()) { Text(t(T.logout), color = Tilawa.colors.danger) }
            }
        }
    }
}
