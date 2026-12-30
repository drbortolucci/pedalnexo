#!/usr/bin/env bash
set -euo pipefail
out=mobile/qa/evidence
mkdir -p "$out"
apk=mobile/app/build/outputs/apk/debug/app-debug.apk
git rev-parse HEAD > "$out/commit.txt"
sha256sum "$apk" > "$out/apk.sha256"
adb install -r "$apk"
adb shell pm clear br.com.pedalnexo
adb shell am start -W -n br.com.pedalnexo/.MainActivity
capture() {
  sleep 2
  adb shell uiautomator dump /sdcard/ux.xml >/dev/null
  adb pull /sdcard/ux.xml "$out/$1.xml" >/dev/null
  adb exec-out screencap -p > "$out/$1.png"
  test -s "$out/$1.png"
}
tap_label() {
  local label="$1"
  adb shell uiautomator dump /sdcard/ux.xml >/dev/null
  adb pull /sdcard/ux.xml "$out/current.xml" >/dev/null
  read -r x y < <(python3 - "$label" "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
for node in ET.parse(sys.argv[2]).iter('node'):
    if sys.argv[1] in (node.get('text'), node.get('content-desc')):
        a,b,c,d = map(int,re.findall(r'\d+',node.get('bounds','')))
        if c>a and d>b:
            print((a+c)//2,(b+d)//2)
            break
else:
    raise SystemExit('Missing UI label: '+sys.argv[1])
PY
)
  adb shell input tap "$x" "$y"
}
capture home
tap_label Explorar
capture explore
tap_label 'Buscar serviços'
adb shell input text oficinas
adb shell input keyevent 4
capture search
tap_label Pedal
capture gps
tap_label Garagem
capture garage
rm -f "$out/current.xml"
