package com.tilawaspace.app

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network as AndroidNetwork
import android.net.NetworkCapabilities
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

actual object Network {
    private val _online = MutableStateFlow(true)
    actual val online: StateFlow<Boolean> = _online
    private var started = false

    private fun ConnectivityManager.hasInternet(): Boolean {
        val caps = activeNetwork?.let { getNetworkCapabilities(it) } ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }

    actual fun start() {
        if (started || !AndroidPlatform.isReady()) return
        val cm = AndroidPlatform.context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
        started = true
        _online.value = runCatching { cm.hasInternet() }.getOrDefault(true)
        runCatching {
            cm.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
                override fun onCapabilitiesChanged(network: AndroidNetwork, caps: NetworkCapabilities) {
                    _online.value = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                }
                override fun onLost(network: AndroidNetwork) { _online.value = runCatching { cm.hasInternet() }.getOrDefault(false) }
                override fun onUnavailable() { _online.value = false }
            })
        }.onFailure { started = false }
    }
}
