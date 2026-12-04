package com.tilawaspace.app

import com.tilawaspace.app.data.MediaInfo
import com.tilawaspace.app.data.sharedAudio
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import platform.MediaPlayer.MPMediaItemPropertyAlbumTitle
import platform.MediaPlayer.MPMediaItemPropertyArtist
import platform.MediaPlayer.MPMediaItemPropertyTitle
import platform.MediaPlayer.MPNowPlayingInfoCenter
import platform.MediaPlayer.MPNowPlayingInfoPropertyPlaybackRate
import platform.MediaPlayer.MPRemoteCommandCenter
import platform.MediaPlayer.MPRemoteCommandHandlerStatusSuccess
import platform.UIKit.UIApplication
import platform.UIKit.beginReceivingRemoteControlEvents

/** Lock screen / Control Center: shows the surah, ayah and reciter, with play/pause and next/previous. */
internal object IosNowPlaying {
    private var ready = false

    fun setup() {
        if (ready) return
        ready = true
        UIApplication.sharedApplication.beginReceivingRemoteControlEvents()
        val cc = MPRemoteCommandCenter.sharedCommandCenter()
        cc.playCommand.addTargetWithHandler { MediaInfo.play(); MPRemoteCommandHandlerStatusSuccess }
        cc.pauseCommand.addTargetWithHandler { MediaInfo.pause(); MPRemoteCommandHandlerStatusSuccess }
        cc.togglePlayPauseCommand.addTargetWithHandler { MediaInfo.toggle(); MPRemoteCommandHandlerStatusSuccess }
        cc.nextTrackCommand.addTargetWithHandler { MediaInfo.next(); MPRemoteCommandHandlerStatusSuccess }
        cc.previousTrackCommand.addTargetWithHandler { MediaInfo.previous(); MPRemoteCommandHandlerStatusSuccess }
        MainScope().launch {
            combine(MediaInfo.info, sharedAudio.playingUrl) { info, url -> info to (url != null) }.collect { (info, playing) ->
                val center = MPNowPlayingInfoCenter.defaultCenter()
                if (info == null) { center.nowPlayingInfo = null; return@collect }
                cc.nextTrackCommand.enabled = info.quran
                cc.previousTrackCommand.enabled = info.quran
                center.nowPlayingInfo = mapOf<Any?, Any?>(
                    MPMediaItemPropertyTitle to info.title,
                    MPMediaItemPropertyArtist to info.subtitle,
                    MPMediaItemPropertyAlbumTitle to (if (com.tilawaspace.app.data.AppState.lang.value == "ar") "مجتمع تلاوة" else "TilawaSpace"),
                    MPNowPlayingInfoPropertyPlaybackRate to (if (playing) 1.0 else 0.0),
                )
            }
        }
    }
}
