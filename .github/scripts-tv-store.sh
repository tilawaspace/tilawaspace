#!/bin/bash
# Google Play Android TV screenshots (1920×1080), Arabic and English, driven with the remote only.
set -x
PKG=com.tilawaspace.app
mkdir -p shots
APK=$(find apk -name 'tilawaspace.apk' | head -1); adb install -r "$APK"
key() { adb shell input keyevent "$1"; sleep "${2:-1.2}"; }
shot() { adb exec-out screencap -p > "shots/$1.png"; }
for L in ar en; do
  # Toward the second profile: left in Arabic (right-to-left), right in English.
  NEXT=$([ "$L" = ar ] && echo DPAD_LEFT || echo DPAD_RIGHT)
  BACKDIR=$([ "$L" = ar ] && echo DPAD_RIGHT || echo DPAD_LEFT)
  adb shell pm clear $PKG; sleep 2
  adb shell "am start -n $PKG/.MainActivity --es open '$L|demo|home'"
  sleep 25
  key $NEXT 1.5; shot "$L-1-who-is-using"
  key $BACKDIR 1; key DPAD_CENTER 5; shot "$L-2-home"
  key DPAD_CENTER 6
  key DPAD_DOWN; key DPAD_DOWN; key DPAD_CENTER 1.5; shot "$L-3-sheikhs"
  for i in 1 2 3 4 5; do key DPAD_DOWN 0.7; done
  key DPAD_CENTER 6
  key MEDIA_PLAY_PAUSE 14; shot "$L-4-teaching"
  key MEDIA_PLAY_PAUSE 1
  # Sign in with a QR (the real screen, the live service)
  adb shell pm clear $PKG; sleep 2
  adb shell "am start -n $PKG/.MainActivity --es open '$L|home'"
  sleep 22
  key $NEXT 1; key DPAD_CENTER 10; shot "$L-5-signin-qr"
done
adb logcat -d | grep -E "FATAL EXCEPTION" -A8 | head -30
exit 0
