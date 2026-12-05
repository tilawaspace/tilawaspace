package com.tilawaspace.app

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

actual object Network {
    actual val online: StateFlow<Boolean> = MutableStateFlow(true)
    actual fun start() {}
}
