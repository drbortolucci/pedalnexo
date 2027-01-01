# Funções das verificações no emulador. Quem usa define $out e $pkg.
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
# Procura o texto por até 5 leituras: em servidor lento a tela demora a aparecer.
tap_label() {
  local xy
  for _ in 1 2 3 4 5; do
    dump
    xy="$(python3 - "$1" "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
for node in ET.parse(sys.argv[2]).iter('node'):
    if sys.argv[1] in (node.get('text'), node.get('content-desc')):
        a,b,c,d = map(int,re.findall(r'\d+',node.get('bounds','')))
        if c>a and d>b:
            print((a+c)//2,(b+d)//2)
            break
PY
)"
    if [ -n "$xy" ]; then adb shell input tap $xy; sleep 1; return 0; fi
    sleep 2
  done
  echo "Missing UI label: $1. Na tela: $(textos "$out/current.xml")" >&2
  foto falha; return 1
}
fechar_teclado() { sleep 1; if adb shell dumpsys input_method | grep -q 'mInputShown=true'; then adb shell input keyevent 4; sleep 1; fi; }
# Cerca de 20 m por ponto, com altitude e velocidade (19,4 nós = 36 km/h).
ponto() { adb emu geo fix "$(python3 -c "print(f'{-46.6590 + ($1%7)*0.00004:.6f}')")" "$(python3 -c "print(f'{-23.5845 - $1*0.00018:.6f}')")" "$((600 + $1 * 2))" 8 19.4 >/dev/null; sleep 2; }
# Durante o pedal o relógio muda a cada segundo e o uiautomator não consegue ler a tela: só a imagem.
foto() { adb exec-out screencap -p > "$out/$1.png"; test -s "$out/$1.png"; echo "[$1] imagem"; }
pref() { adb exec-out run-as "$pkg" cat shared_prefs/garage.xml | grep "name=\"$1\"" || true; }
conferir() { pref "$1" | grep -q "$2" || { echo "Esperado $1 = $2, veio: $(pref "$1")" >&2; foto falha; exit 1; }; }
# Centro da fileira de botões do pedal: o de pausar e o de iniciar ocupam o mesmo lugar.
tocar_centro() { adb shell input tap "$((largura / 2))" "$botao_y"; sleep 2; }
altura_botao() { python3 - "$out/current.xml" "$1" <<'PY'
import sys, re, xml.etree.ElementTree as ET
n = next(n for n in ET.parse(sys.argv[1]).iter('node') if n.get('text') == sys.argv[2])
a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[1]+a[3])//2)
PY
}
# A contagem de 3 segundos muda a tela o tempo todo: espera por ela, sem ler a tela.
iniciar_pedal() {
  tap_label 'Iniciar pedal'
  botao_y="$(altura_botao 'Iniciar pedal')"
  read -r largura altura < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
  sleep 4; conferir active true
}
# Logo depois de abrir, a tela pode ainda não ter aparecido.
passar_boas_vindas() {
  for _ in $(seq 1 10); do
    dump
    if grep -q 'text="Começar"' "$out/current.xml"; then tap_label Começar; return; fi
    if grep -q 'text="Início"' "$out/current.xml"; then return; fi
    sleep 1
  done
}
