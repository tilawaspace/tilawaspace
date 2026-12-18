#!/bin/bash
# The app on an Android TV emulator, driven only with the remote (D-pad + OK + media keys).
set -x
PKG=com.tilawaspace.app
mkdir -p shots
APK=$(find apk -name 'tilawaspace.apk' | head -1); adb install -r "$APK"
key() { adb shell input keyevent "$1"; sleep "${2:-1.2}"; }
shot() { adb exec-out screencap -p > "shots/$1.png"; }
# Shown in the TV launcher (leanback)?
adb shell cmd package query-activities -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER | grep -i tilawa
adb shell "am start -n $PKG/.MainActivity"
sleep 25
shot 01-tv-home
# OK on the focused card: the teaching mushaf
key DPAD_CENTER 6; shot 02-teacher-voices
# Down to a voice, choose it, then down to the surahs
key DPAD_DOWN; key DPAD_DOWN; shot 03-voice-focused
key DPAD_CENTER
for i in 1 2 3 4 5 6; do key DPAD_DOWN 0.6; done
shot 04-surah-focused
key DPAD_CENTER 6; shot 05-surah-player
# The remote's play/pause key starts the recitation, then pauses it
key MEDIA_PLAY_PAUSE 10; shot 06-playing
key MEDIA_PLAY_PAUSE 2; shot 07-paused
# D-pad to the play button
key DPAD_DOWN; key DPAD_DOWN; shot 08-focus
key BACK 3; key BACK 3; shot 09-back-home
# Kids mode card (not signed in -> sign in with a code from the phone)
key DPAD_RIGHT; key DPAD_CENTER 8; shot 10-kids-signin
key BACK 3
# Arabic: up to the language button
key DPAD_UP; key DPAD_CENTER 4; shot 11-home-ar
key DPAD_DOWN; key DPAD_CENTER 6; shot 12-teacher-ar
adb logcat -d | grep -E "FATAL|AndroidRuntime" | head -20
exit 0
