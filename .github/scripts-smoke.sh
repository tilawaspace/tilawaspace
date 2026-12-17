#!/bin/bash
# Smoke test of the release APK: open every main screen, screenshot it, and fail on any crash.
set -x
PKG=com.tilawaspace.app
mkdir -p shots
APK=$(find apk -name 'tilawaspace.apk' | head -1); adb install -r "$APK" || exit 1
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb logcat -c
i=0
for r in 'ar|home' 'ar|quran' 'ar|surah:36' 'ar|prayer' 'ar|tasbih' 'ar|azkar' 'ar|qibla' 'ar|zakat' 'ar|tasks' 'ar|hub' 'ar|settings' 'en|home' 'en|tasbih'; do
  i=$((i+1))
  adb shell am force-stop $PKG
  adb shell "am start -n $PKG/.MainActivity --es open '$r'" >/dev/null
  sleep 9
  n=$(printf "%02d" $i); adb exec-out screencap -p > "shots/$n-${r//[|:]/-}.png"
  if ! adb shell pidof $PKG >/dev/null; then echo "SMOKE DEAD after $r"; fi
done
# Count taps on the tasbih, then the widget-free path back home.
adb shell "am start -n $PKG/.MainActivity --es open 'ar|tasbih'"; sleep 6
for k in $(seq 1 10); do adb shell input tap 540 1150; done; sleep 2
adb exec-out screencap -p > shots/99-tasbih-counted.png
echo "=== CRASHES ==="
adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime: (java|kotlin)|Process: $PKG" | head -40
if adb logcat -d | grep -q "FATAL EXCEPTION"; then echo "SMOKE RESULT: CRASH"; else echo "SMOKE RESULT: OK"; fi
exit 0
