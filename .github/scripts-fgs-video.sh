#!/bin/bash
# Screen recording for the FOREGROUND_SERVICE_MEDIA_PLAYBACK declaration (run inside the emulator job).
set -x
adb install -r "$(find apk -name tilawaspace.apk | head -1)"
adb shell pm grant com.tilawaspace.app android.permission.POST_NOTIFICATIONS || true
adb shell appops set com.tilawaspace.app SCHEDULE_EXACT_ALARM allow || true
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put system screen_off_timeout 600000 || true
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|home'"; sleep 6; adb shell am force-stop com.tilawaspace.app; sleep 2
adb shell screenrecord --bit-rate 2500000 --time-limit 120 /sdcard/demo.mp4 & REC=$!; T0=$(date +%s); : > steps.txt
mark() { echo "$(( $(date +%s) - T0 ))|$1" >> steps.txt; }
mark "1. The member opens a surah and taps play (Quran recitation)"
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|quranplay-36'"; sleep 12
mark "2. The app goes to the background: the recitation keeps playing (media playback foreground service)"
adb shell input keyevent KEYCODE_HOME; sleep 6
mark "3. The ongoing media notification with play / pause / next controls"
adb shell cmd statusbar expand-notifications; sleep 9
adb shell cmd statusbar collapse; sleep 1
mark "4. Screen locked: the recitation continues, with lock-screen media controls"
adb shell input keyevent KEYCODE_SLEEP; sleep 2; adb shell input keyevent KEYCODE_WAKEUP; sleep 9
adb shell wm dismiss-keyguard || true; sleep 2
mark "5. The member pauses the recitation from the media controls"
adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 4
mark "6. Prayer time: the adhan plays (foreground service, alarm volume) with a Stop button"
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|adhantest'"; sleep 2
adb shell input keyevent KEYCODE_HOME; sleep 8
adb shell cmd statusbar expand-notifications; sleep 9
adb shell cmd statusbar collapse; sleep 1
mark "7. The member presses the power button (or Stop): the adhan stops and its service ends"
adb shell input keyevent KEYCODE_SLEEP; sleep 3; adb shell input keyevent KEYCODE_WAKEUP; sleep 2; adb shell wm dismiss-keyguard || true; sleep 2
adb shell cmd statusbar expand-notifications; sleep 4; adb shell cmd statusbar collapse; sleep 2
mark "end"
adb shell pkill -INT screenrecord || true; sleep 4; wait $REC 2>/dev/null || true
adb pull /sdcard/demo.mp4 demo.mp4
cat steps.txt
