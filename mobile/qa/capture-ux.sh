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
fechar_teclado() { sleep 1; if adb shell dumpsys input_method | grep -q 'mInputShown=true'; then adb shell input keyevent 4; sleep 1; fi; }
# Cerca de 20 m por ponto, com altitude e velocidade (19,4 nós = 36 km/h).
ponto() { adb emu geo fix "$(python3 -c "print(f'{-46.6590 + ($1%7)*0.00004:.6f}')")" "$(python3 -c "print(f'{-23.5845 - $1*0.00018:.6f}')")" "$((600 + $1 * 2))" 8 19.4 >/dev/null; sleep 2; }
# Durante o pedal o relógio muda a cada segundo e o uiautomator não consegue ler a tela: só a imagem.
foto() { adb exec-out screencap -p > "$out/$1.png"; test -s "$out/$1.png"; echo "[$1] imagem"; }
pref() { adb exec-out run-as "$pkg" cat shared_prefs/garage.xml | grep "name=\"$1\"" || true; }
conferir() { pref "$1" | grep -q "$2" || { echo "Esperado $1 = $2, veio: $(pref "$1")" >&2; foto falha; exit 1; }; }
abrir
capture home
tap_label Explorar
capture explore
tap_label 'Buscar serviços'
adb shell input text oficinas
fechar_teclado
capture search
# Garagem: cadastro e bike escolhida no pedal.
tap_label Garagem
capture garagem-vazia
tap_label 'Adicionar bicicleta'
tap_label 'Como você chama a bike'
adb shell input text Teste
fechar_teclado
tap_label 'Quilometragem hoje'
adb shell input text 199.5
fechar_teclado
capture garagem-nova
tap_label 'Salvar bicicleta'
capture garagem-bike
# Sem permissão: a tela explica e o mapa abre mesmo assim.
adb shell pm revoke "$pkg" android.permission.ACCESS_FINE_LOCATION; adb shell pm revoke "$pkg" android.permission.ACCESS_COARSE_LOCATION; sleep 2
abrir; tap_label Pedal; sleep 6
foto pedal-sem-permissao
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION; do adb shell pm grant "$pkg" "android.permission.$p"; done
adb shell am force-stop "$pkg"; abrir; tap_label Pedal
for i in 1 1 1; do ponto "$i"; done
sleep 12
foto pedal-antes
read -r largura altura < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
xy="$(python3 - "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
n = next(n for n in ET.parse(sys.argv[1]).iter('node') if n.get('text') == 'Pedal')
print(re.findall(r'\d+', n.get('bounds'))[1])
PY
)"
echo "Tela ${largura}x${altura}, barra de abas em $xy"
tap_label 'Iniciar pedal'
sleep 2; conferir active true
# Lê a posição dos botões com o pedal pausado, quando o relógio está parado.
botao_y="$(python3 - "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
n = next(n for n in ET.parse(sys.argv[1]).iter('node') if n.get('text') == 'Iniciar pedal')
a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[1]+a[3])//2)
PY
)"
for i in $(seq 1 12); do ponto "$i"; done
sleep 6; foto pedal-gravando
adb shell input tap "$((largura / 4))" "$botao_y"; sleep 2
pref pausedAt | grep -qv 'value="0"' || { echo 'Não pausou' >&2; foto falha; exit 1; }
antes="$(pref rideMeters)"
for i in 13 14 15; do ponto "$i"; done
test "$antes" = "$(pref rideMeters)" || { echo 'Contou distância pausado' >&2; exit 1; }
capture pedal-pausado
# Sem internet: aviso na tela e gravação continua.
adb shell cmd connectivity airplane-mode enable; sleep 4
tap_label Continuar; sleep 2
pref pausedAt | grep -q 'value="0"' || { echo 'Não retomou' >&2; foto falha; exit 1; }
for i in $(seq 16 20); do ponto "$i"; done
foto pedal-sem-internet
adb shell cmd connectivity airplane-mode disable
# Segundo plano com a tela apagada: a distância precisa continuar subindo.
adb shell input keyevent 3; adb shell input keyevent 223
for i in $(seq 21 35); do ponto "$i"; done
adb shell input keyevent 224; adb shell wm dismiss-keyguard; abrir; sleep 8
foto pedal-apos-segundo-plano
adb shell input tap "$((largura / 4))" "$botao_y"; sleep 2
tap_label Finalizar
capture pedal-confirmar
tap_label 'Salvar pedal'; sleep 10
conferir active false
capture pedal-terminado
tap_label Voltar
capture pedal-historico
tap_label Garagem
capture garagem-apos-pedal
grep -qE '200,[0-9] km' "$out/garagem-apos-pedal.xml" || { echo 'A pedalada não somou na bike' >&2; exit 1; }
tap_label Início
capture home-com-garagem
adb exec-out run-as "$pkg" sh -c 'cat files/rides/*.json' > "$out/pedalada-simulada.json"
python3 - "$out/pedalada-simulada.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
print({k: r[k] for k in ('distancia_m', 'duracao_s', 'vel_max_ms')}, 'pontos:', len(r['trajeto']))
# 11 trechos, pausa, 4 trechos sem internet e 15 com a tela apagada, de cerca de 20 m.
assert 480 <= r['distancia_m'] <= 720, 'distância fora do esperado'
assert len(r['trajeto']) >= 24, 'trajeto incompleto'
PY
