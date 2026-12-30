#!/usr/bin/env bash
# Captura telas reais e percorre um pedal com GPS SIMULADO no emulador. Não substitui teste em aparelho.
set -euo pipefail
out=mobile/qa/evidence
pkg=br.com.pedalnexo
mkdir -p "$out"
apk=mobile/app/build/outputs/apk/debug/app-debug.apk
git rev-parse HEAD > "$out/commit.txt"
sha256sum "$apk" > "$out/apk.sha256"
trap 'adb logcat -d -t 3000 > "$out/logcat.txt" 2>/dev/null || true; rm -f "$out/current.xml"' EXIT
# O launcher do emulador trava no primeiro boot e o aviso dele cobria o app.
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure show_first_crash_dialog 0
adb install -r "$apk"
adb shell pm clear "$pkg"
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant "$pkg" "android.permission.$p"; done
textos() { python3 -c "import sys,xml.etree.ElementTree as E; print(' | '.join(n.get('text') for n in E.parse(sys.argv[1]).iter('node') if n.get('text')))" "$1"; }
abrir() { adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; }
dump() {
  for _ in $(seq 1 15); do
    if adb shell uiautomator dump /sdcard/ux.xml >/dev/null 2>&1 && adb pull /sdcard/ux.xml "$out/current.xml" >/dev/null 2>&1 \
      && grep -q "package=\"$pkg\"" "$out/current.xml"; then return 0; fi
    # Travamento do launcher do emulador é dispensado. Do próprio app, reprova.
    if grep -q "PedalNexo isn't responding" "$out/current.xml" 2>/dev/null; then break; fi
    local espera
    espera="$(python3 - "$out/current.xml" <<'PY' 2>/dev/null || true
import sys, re, xml.etree.ElementTree as ET
nos = list(ET.parse(sys.argv[1]).iter('node'))
if any("isn't responding" in n.get('text', '') for n in nos):
    a,b,c,d = map(int, re.findall(r'\d+', next(n for n in nos if n.get('text') == 'Wait').get('bounds')))
    print((a+c)//2, (b+d)//2)
PY
)"
    if [ -n "$espera" ]; then echo "Aviso do sistema dispensado: $(textos "$out/current.xml")"; adb shell input tap $espera; sleep 2; fi
    abrir; sleep 3
  done
  echo "O app não ficou em primeiro plano. Diagnóstico:" >&2
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' >&2 || true
  adb shell uiautomator dump /sdcard/ux.xml >&2 || true
  textos "$out/current.xml" >&2 || true
  adb logcat -d -b crash -t 60 >&2 || true
  adb logcat -d | grep -E 'ANR in|br.com.pedalnexo' | tail -30 >&2 || true
  adb exec-out screencap -p > "$out/falha.png"; return 1
}
capture() { sleep 2; dump; cp "$out/current.xml" "$out/$1.xml"; adb exec-out screencap -p > "$out/$1.png"; test -s "$out/$1.png"; echo "[$1] $(textos "$out/$1.xml")"; }
tap_label() {
  dump
  local xy
  xy="$(python3 - "$1" "$out/current.xml" <<'PY'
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
)"
  adb shell input tap $xy
  sleep 1
}
ponto() { adb emu geo fix -45.9000 "$(python3 -c "print(f'{-23.3000 - $1*0.00018:.6f}')")" 600 8 >/dev/null; sleep 2; }
abrir
capture home
tap_label Explorar
capture explore
tap_label 'Buscar serviços'
adb shell input text oficinas
adb shell input keyevent 111
capture search
tap_label Pedal
capture gps
tap_label 'Iniciar pedal com GPS'
for i in $(seq 1 10); do ponto "$i"; done
capture gps-gravando
# Segundo plano com a tela apagada: a distância precisa continuar subindo.
adb shell input keyevent 3; adb shell input keyevent 223
for i in $(seq 11 25); do ponto "$i"; done
adb shell input keyevent 224; adb shell wm dismiss-keyguard; abrir
tap_label 'Finalizar pedal'
capture gps-historico
tap_label Garagem
capture garage
adb exec-out run-as "$pkg" sh -c 'cat files/rides/*.json' > "$out/pedalada-simulada.json"
python3 - "$out/pedalada-simulada.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
print({k: r[k] for k in ('distancia_m', 'duracao_s', 'vel_max_ms')}, 'pontos:', len(r['trajeto']))
# 24 trechos de cerca de 20 m. Abaixo de 300 m, o segundo plano perdeu pontos.
assert 300 <= r['distancia_m'] <= 600, 'distância fora do esperado'
assert len(r['trajeto']) >= 15, 'trajeto incompleto'
PY
