#!/bin/bash
# Reproduce "Profile tab keeps loading after sign-in" on an emulator against the live site:
# a throwaway account is registered, used to sign in through the app's own screens, then deleted.
set -x
PKG=com.tilawaspace.app
API=https://tilawaspace.com/api/v1
ID=ci$(date +%s | tail -c 7)$RANDOM
PW="Ci-$(openssl rand -hex 8)"
mkdir -p shots
curl -s -X POST $API/auth/register -H 'content-type: application/json' \
  -d "{\"username\":\"$ID\",\"email\":\"$ID@tilawaspace.com\",\"password\":\"$PW\",\"displayName\":\"CI test\",\"accountType\":\"PERSONAL\"}" -o reg.json -w "REGISTER %{http_code}\n"
head -c 200 reg.json; echo

ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml ui.xml >/dev/null 2>&1; }
tap_text() {
  ui
  local xy; xy=$(python3 - "$1" <<'PY'
import re, sys
want = sys.argv[1]
for m in re.finditer(r'<node [^>]*>', open("ui.xml", encoding="utf-8").read()):
    n = m.group(0)
    t = re.search(r' text="([^"]*)"', n).group(1); d = re.search(r' content-desc="([^"]*)"', n).group(1)
    if want == t or want == d:
        b = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', n).group(1))))
        print((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); break
PY
)
  echo "TAP '$1' -> $xy"
  [ -n "$xy" ] && adb shell input tap $xy
}
shot() { adb exec-out screencap -p > shots/$1.png; echo "SHOT $1"; }

ls -R apk | head -20
APK=$(find apk -name 'tilawaspace.apk' | head -1)
adb install -r "$APK"
adb logcat -c
adb shell "am start -n $PKG/.MainActivity --es open 'en|home'"
sleep 25; shot 01-home
tap_text "Profile"; sleep 6; shot 02-after-profile-tap
tap_text "Email or username"; adb shell input text "$ID"; sleep 1
tap_text "Password"; adb shell input text "$PW"; sleep 1
adb shell input keyevent 111   # hide the keyboard
tap_text "Sign in"; sleep 10; shot 03-after-signin
ui; grep -o 'text="[^"]*"' ui.xml | head -30
# Unverified accounts land on "verify your email": go back to the app.
adb shell input keyevent 4; sleep 4; shot 04-back
tap_text "Profile"; sleep 5; shot 05-profile-5s
sleep 15; shot 06-profile-20s
sleep 25; shot 07-profile-45s
ui; echo "PROFILE UI:"; grep -o 'text="[^"]*"' ui.xml | head -40
echo "=== LOGCAT ==="
adb logcat -d | grep -iE "tilawa|okhttp|ktor|AndroidRuntime|FATAL|Exception" | grep -v "^--" | tail -80

# Clean up: delete the throwaway account.
TOKEN=$(python3 -c "import json;print(json.load(open('reg.json')).get('token',''))")
curl -s -X DELETE $API/users/me -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -d "{\"password\":\"$PW\"}" -w "DELETE %{http_code}\n" -o /dev/null
exit 0
