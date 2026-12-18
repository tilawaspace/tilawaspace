#!/bin/bash
# The app on an Android TV emulator, driven only with the remote (D-pad + OK + media keys).
set -x
PKG=com.tilawaspace.app
mkdir -p shots
APK=$(find apk -name 'tilawaspace.apk' | head -1); adb install -r "$APK"
key() { adb shell input keyevent "$1"; sleep "${2:-1.2}"; }
shot() { adb exec-out screencap -p > "shots/$1.png"; }
adb shell cmd package query-activities -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER | grep -i -m1 tilawa
adb shell "am start -n $PKG/.MainActivity"
sleep 25
shot 01-who-is-using
# Guest (focused) -> the TV home -> the teaching mushaf (focused card)
key DPAD_CENTER 5; shot 02-guest-home
key DPAD_CENTER 6; shot 02b-teacher-voices
key DPAD_DOWN; key DPAD_DOWN; key DPAD_CENTER
for i in 1 2 3 4 5 6; do key DPAD_DOWN 0.6; done
shot 03-surah-focused
key DPAD_CENTER 6; shot 04-surah-player
# The remote's play/pause key starts the recitation, then pauses it
key MEDIA_PLAY_PAUSE 10; shot 05-playing
key MEDIA_PLAY_PAUSE 2; shot 06-paused
key BACK 3; key BACK 3; key BACK 3; shot 07-back-to-profiles
# Sign in with a QR from the phone
key DPAD_RIGHT; key DPAD_CENTER 8; shot 08-signin-qr
adb logcat -d | grep -E "FATAL|AndroidRuntime" | head -20
exit 0
