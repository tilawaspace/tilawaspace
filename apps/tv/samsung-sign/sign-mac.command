#!/bin/bash
# Signs TilawaSpace for Samsung TV. Double-click after finishing steps 1-3 in README.
cd "$(dirname "$0")"
PROFILE=TilawaSpace
TIZEN="$HOME/tizen-studio/tools/ide/bin/tizen"
[ -x "$TIZEN" ] || { echo "Tizen Studio not found in ~/tizen-studio. Install it first - see README.txt"; read; exit 1; }
rm -f TilawaSpace/TilawaSpace.wgt
"$TIZEN" package -t wgt -s "$PROFILE" -- "$PWD/TilawaSpace"
if [ -f TilawaSpace/TilawaSpace.wgt ]; then
  cp TilawaSpace/TilawaSpace.wgt ./TilawaSpace.wgt
  echo; echo "DONE: $PWD/TilawaSpace.wgt -- upload this file in Seller Office, App Package page."
else
  echo "FAILED - check that the certificate profile is named exactly \"TilawaSpace\" and is set Active."
fi
read -p "Press Enter to close"
