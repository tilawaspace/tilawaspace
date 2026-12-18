# TilawaSpace on TVs

| Platform | What ships | Store |
|---|---|---|
| Android TV / Google TV (Sony, TCL, Xiaomi, Philips, Chromecast) | the same Android app (AAB) — TV home, "Who's using?", remote focus, QR sign-in | Google Play (add the **Android TV** form factor) |
| Amazon Fire TV | the Android APK (no Google services: QR sign-in) | Amazon Appstore |
| LG (webOS) | `webos/` → `.ipk` — opens `tilawaspace.com/tv-app` | LG Seller Lounge (seller.lgappstv.com) |
| Samsung (Tizen) | `tizen/` → `.wgt` (signed with a Samsung certificate) — opens `tilawaspace.com/tv-app` | Samsung Apps TV Seller Office (seller.samsungapps.com/tv) |

The LG and Samsung apps are thin shells: the TV app itself is the website's `/tv-app` (always up to date, same
accounts and data). The remote drives every page there (`apps/web/src/lib/tv.ts`): arrows move the focus to the
nearest control, OK presses it, Back goes back (leaves the app on the first screen), the media keys play/pause.

## LG — build the .ipk
```
npx @webos-tools/cli ares-package apps/tv/webos -o out     # → com.tilawaspace.tv_1.0.0_all.ipk
```
Test on a TV in Developer Mode (LG "Developer Mode" app) or the webOS TV simulator, then upload the .ipk with the
icons (80×80, 130×130), screenshots (1920×1080) and the description in LG Seller Lounge.

## Samsung — sign the .wgt
Tizen apps must be signed with a **Samsung author + distributor certificate** (made in Tizen Studio's Certificate
Manager with your Samsung account). Then:
```
tizen package -t wgt -s <your-profile> -- apps/tv/tizen    # → TilawaSpace.wgt
```
Test on a TV in Developer Mode or the Tizen TV emulator, then upload in Samsung Seller Office.
