#!/bin/bash
# Screen recording for the FOREGROUND_SERVICE_MEDIA_PLAYBACK declaration (run inside the emulator job).
set -x
adb install -r "$(find apk -name tilawaspace.apk | head -1)"
adb shell pm grant com.tilawaspace.app android.permission.POST_NOTIFICATIONS || true
adb shell appops set com.tilawaspace.app SCHEDULE_EXACT_ALARM allow || true
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put system screen_off_timeout 600000 || true
# A swipe lock screen, so the lock-screen media controls can be shown.
adb shell locksettings set-disabled false || true
# Let the emulator settle (avoids "Launcher isn't responding" in the recording).
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard || true; sleep 45
adb shell input keyevent KEYCODE_HOME; sleep 10
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|home'"; sleep 12; adb shell am force-stop com.tilawaspace.app; sleep 3
adb shell input keyevent KEYCODE_HOME; sleep 5
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS || true
adb shell screenrecord --bit-rate 2500000 --time-limit 150 /sdcard/demo.mp4 & REC=$!; T0=$(date +%s); : > steps.txt
mark() { echo "$(( $(date +%s) - T0 ))|$1" >> steps.txt; }
mark "1. A surah is opened and its recitation plays|(Quran recitation inside the app)"
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|quranplay-36'"; sleep 12
mark "2. The app goes to the background|The recitation keeps playing (media playback service)"
adb shell input keyevent KEYCODE_HOME; sleep 6
mark "3. Media notification|Play / pause / next controls while it plays"
adb shell cmd statusbar expand-notifications; sleep 9
adb shell cmd statusbar collapse; sleep 1
mark "4. Screen locked|Recitation continues, with lock-screen controls"
adb shell input keyevent KEYCODE_SLEEP; sleep 2; adb shell input keyevent KEYCODE_WAKEUP; sleep 10
adb shell wm dismiss-keyguard || true; sleep 3
mark "5. Paused from the media controls|The service stops playing when the member pauses"
adb shell input keyevent KEYCODE_MEDIA_PAUSE; sleep 4
mark "6. Prayer time: the adhan plays|Foreground service with a Stop button"
adb shell am force-stop com.tilawaspace.app; sleep 2
adb shell "am start -n com.tilawaspace.app/.MainActivity --es open 'en|adhantest'"; sleep 3
adb shell input keyevent KEYCODE_HOME; sleep 9
adb shell dumpsys activity services com.tilawaspace.app/.AdhanService | grep -E "ServiceRecord|isForeground" || echo "ADHAN SERVICE: none"
adb shell cmd statusbar expand-notifications; sleep 10
adb shell cmd statusbar collapse; sleep 1
mark "7. Power button (or Stop) pressed|The adhan stops and its service ends"
adb shell input keyevent KEYCODE_SLEEP; sleep 3; adb shell input keyevent KEYCODE_WAKEUP; sleep 2; adb shell wm dismiss-keyguard || true; sleep 2
adb shell dumpsys activity services com.tilawaspace.app/.AdhanService | grep -E "ServiceRecord" || echo "ADHAN SERVICE: stopped"
adb shell cmd statusbar expand-notifications; sleep 4; adb shell cmd statusbar collapse; sleep 2
mark "end"
adb shell pkill -INT screenrecord || true; sleep 4; wait $REC 2>/dev/null || true
adb pull /sdcard/demo.mp4 demo.mp4
adb logcat -d | grep -iE "TilawaAdhan|AdhanService|ForegroundService" | tail -20 || true
cat steps.txt
