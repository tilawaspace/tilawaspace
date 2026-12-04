package com.tilawaspace.app.ui

import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight

/** A pushed screen: top bar with back arrow (mirrored in Arabic) and a title. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ScreenFrame(title: String, actions: @Composable () -> Unit = {}, content: @Composable (PaddingValues) -> Unit) {
    val nav = nav()
    Scaffold(
        containerColor = Tilawa.colors.bg,
        topBar = {
            CenterAlignedTopAppBar(
                title = { Text(title, fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    if (nav.canGoBack) IconButton(onClick = { nav.pop() }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = t(T.back)) }
                },
                actions = { actions() },
                colors = TopAppBarDefaults.centerAlignedTopAppBarColors(containerColor = Tilawa.colors.surface),
            )
        },
        content = { padding -> AdaptiveWidth { content(padding) } },
    )
}

/** Widest content column on tablets, foldables and wide split-screen windows (phones are narrower anyway). */
val ContentMaxWidth = 840.dp

/**
 * Keeps content readable on large screens: centred, at most [ContentMaxWidth] wide (bars and backgrounds stay
 * full width). Adapts live when a foldable opens or a split-screen window is resized.
 */
@Composable
fun AdaptiveWidth(maxWidth: androidx.compose.ui.unit.Dp = ContentMaxWidth, content: @Composable () -> Unit) {
    androidx.compose.foundation.layout.Box(Modifier.fillMaxSize(), contentAlignment = androidx.compose.ui.Alignment.TopCenter) {
        androidx.compose.foundation.layout.Box(Modifier.widthIn(max = maxWidth).fillMaxSize()) { content() }
    }
}
