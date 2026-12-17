#!/bin/bash
# Screenshots of the app's tasbih screen (counter + the 7-day stats) for review.
set -x
PKG=com.tilawaspace.app
mkdir -p shots
APK=$(find apk -name 'tilawaspace.apk' | head -1); adb install -r "$APK"
ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml ui.xml >/dev/null 2>&1; }
center_of() {
  ui
  python3 - "$1" <<'PY'
import re, sys
want = sys.argv[1]
for m in re.finditer(r'<node [^>]*>', open("ui.xml", encoding="utf-8").read()):
    n = m.group(0)
    if re.search(r' text="([^"]*)"', n).group(1) == want:
        b = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', n).group(1))))
        print((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); break
PY
}
adb shell "am start -n $PKG/.MainActivity --es open 'ar|tasbih'"
sleep 25
adb exec-out screencap -p > shots/01-tasbih.png
XY=$(center_of "٠"); echo "RING $XY"
[ -z "$XY" ] && XY="540 1250"
for i in $(seq 1 18); do adb shell input tap $XY; sleep 0.3; done
sleep 2; adb exec-out screencap -p > shots/02-counted.png
adb shell input swipe 540 1900 540 600 600; sleep 2
adb exec-out screencap -p > shots/03-stats.png
adb shell input swipe 540 1900 540 900 600; sleep 2
adb exec-out screencap -p > shots/04-stats-more.png
exit 0
