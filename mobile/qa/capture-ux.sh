#!/usr/bin/env bash
# Captura telas reais e percorre um pedal com GPS SIMULADO no emulador. Não substitui teste em aparelho.
set -euo pipefail
out=mobile/qa/evidence
pkg=br.com.pedalnexo
mkdir -p "$out"
apk=mobile/app/build/outputs/apk/debug/app-debug.apk
git rev-parse HEAD > "$out/commit.txt"
sha256sum "$apk" > "$out/apk.sha256"
trap 'adb logcat -d | grep -E "FATAL|AndroidRuntime: [^>UCLS]|MapLibre|Mbgl.*(rror|ERROR)" | tail -40 >&2 || true; adb logcat -d -t 3000 > "$out/logcat.txt" 2>/dev/null || true; rm -f "$out/current.xml"' EXIT
# O launcher do emulador trava no primeiro boot e o aviso dele cobria o app.
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure show_first_crash_dialog 0
adb install -r "$apk"
adb shell pm clear "$pkg"
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant "$pkg" "android.permission.$p"; done
source "$(dirname "$0")/comum.sh"
abrir
capture boas-vindas
tap_label Começar
capture home
tap_label 'Seu primeiro pedal de 50 km'
capture materia
tap_label 'Voltar para a revista'
for i in 1 2 3; do adb shell input swipe 540 1700 540 600 300; sleep 1; echo "rolagem $i"; done
capture home-meio
for _ in 1 2 3; do adb shell input swipe 540 1700 540 600 300; sleep 1; done
capture home-fim
tap_label Cartazes
capture cartazes-vazio
tap_label Explorar
capture explore
tap_label Grupos
sleep 4
capture grupos
tap_label Voltar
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
abrir; tap_label Pedalar; sleep 3
capture pedal-sem-permissao
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION; do adb shell pm grant "$pkg" "android.permission.$p"; done
adb shell am force-stop "$pkg"; abrir; tap_label Pedalar
# Um toque já começa a contagem. Voltar cancela e deixa tudo pronto.
foto pedal-contagem
adb shell input keyevent 4; sleep 1
pref active | grep -q 'value="true"' && { echo 'Cancelar a contagem não impediu o início' >&2; exit 1; }
for i in 1 1 1; do ponto "$i"; done
sleep 12
capture pedal-antes
iniciar_pedal
for i in $(seq 1 12); do ponto "$i"; done
sleep 6; foto pedal-gravando
adb shell input tap "$((largura / 9))" "$botao_y"; sleep 2; foto pedal-numeros
adb shell input tap "$((largura / 9))" "$botao_y"; sleep 2
tocar_centro
pref pausedAt | grep -qv 'value="0"' || { echo 'Não pausou' >&2; foto falha; exit 1; }
antes="$(pref rideMeters)"
for i in 13 14 15; do ponto "$i"; done
test "$antes" = "$(pref rideMeters)" || { echo 'Contou distância pausado' >&2; exit 1; }
capture pedal-pausado
tap_label 'Marcar volta'; tap_label 'Música e voz'
capture pedal-volta-e-musica
tap_label 'Fechar som'
# Sem internet: aviso na tela e gravação continua.
adb shell cmd connectivity airplane-mode enable; sleep 4
tap_label Continuar; sleep 2
pref pausedAt | grep -q 'value="0"' || { echo 'Não retomou' >&2; foto falha; exit 1; }
for i in $(seq 16 20); do ponto "$i"; done
foto pedal-sem-internet
adb shell cmd connectivity airplane-mode disable
# Na tela bloqueada o pedal aparece com números e pode ser pausado.
adb shell cmd statusbar expand-notifications; sleep 2; foto notificacao; adb shell cmd statusbar collapse; sleep 1
# Segundo plano com a tela apagada: a distância precisa continuar subindo.
adb shell input keyevent 3; adb shell input keyevent 223
for i in $(seq 21 35); do ponto "$i"; done
adb shell input keyevent 224; adb shell wm dismiss-keyguard; abrir; sleep 8
foto pedal-apos-segundo-plano
tocar_centro
tap_label Finalizar
capture pedal-confirmar
tap_label 'Salvar pedal'; foto pedal-fim-1; sleep 2; foto pedal-fim-2; sleep 6
conferir active false
capture pedal-cartaz
for _ in 1 2; do adb shell input swipe 540 1700 540 600 300; sleep 1; done
sleep 6; foto pedal-detalhe
# O pedal vira percurso, e o próximo disputa com ele.
tap_label 'Repetir este percurso'; capture percurso-nome
tap_label 'Salvar percurso'
tap_label Compartilhar; capture compartilhar-formatos
voltar_do_sistema() { for _ in 1 2 3; do adb shell input keyevent 4; sleep 2; if adb shell dumpsys window | grep mCurrentFocus | grep -q "$pkg"; then return; fi; done; }
tap_label Story; sleep 5; foto compartilhar; voltar_do_sistema
tap_label Vídeo
for _ in $(seq 1 40); do sleep 3; adb shell dumpsys window | grep mCurrentFocus | grep -q "$pkg" || break; done
foto compartilhar-video; voltar_do_sistema
adb exec-out run-as "$pkg" cat cache/cartazes/pedalnexo-1.mp4 > "$out/pedal.mp4"
adb exec-out run-as "$pkg" cat cache/cartazes/pedalnexo-1-story.png > "$out/story.png"
tap_label Fechar
capture cartazes
tap_label 'Percurso 1'; sleep 6; capture percurso
# Segurar finaliza direto, e a barra amarela leva de volta ao pedal.
for i in 1 1 1 1; do ponto "$i"; done
tap_label Pedalar; sleep 5; conferir active true
adb shell input keyevent 4; sleep 2; foto pedal-em-segundo-plano
adb shell input tap "$((largura / 2))" "$botao_y"; sleep 3
for i in $(seq 1 14); do ponto "$i"; done; foto disputa
for i in $(seq 15 35); do ponto "$i"; done; sleep 1; foto disputa-fim
tocar_centro; capture pedal-pausado-2
read -r x y < <(python3 - "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
n = next(n for n in ET.parse(sys.argv[1]).iter('node') if n.get('text') == 'Finalizar')
a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[0]+a[2])//2, (a[1]+a[3])//2)
PY
)
adb shell input swipe "$x" "$y" "$x" "$y" 1600; sleep 5
conferir active false
capture recorde
grep -q 'recorde por' "$out/recorde.xml" || { echo 'A segunda passagem não virou recorde' >&2; exit 1; }
tap_label Fechar
capture cartazes-dois
tap_label Garagem
capture garagem-apos-pedal
grep -qE '200,[0-9] km' "$out/garagem-apos-pedal.xml" || { echo 'A pedalada não somou na bike' >&2; exit 1; }
tap_label Início
capture home-com-garagem
tap_label 'Ver evolução e escolher uma meta'; capture evolucao
tap_label 'Meta da semana em quilômetros'; capture evolucao-meta
tap_label Voltar; capture home-com-meta
# Desafio: cria, convida, recebe o placar de uma amiga e aceita um convite novo.
adb shell am force-stop "$pkg"; abrir; sleep 2
achar() { for _ in 1 2 3 4 5 6 7 8; do dump; if grep -q "text=\"$1\"" "$out/current.xml"; then adb shell input swipe 540 1500 540 1200 400; sleep 1; return; fi; adb shell input swipe 540 1700 540 1000 400; sleep 1; done; }
achar 'Criar desafio'; capture home-desafios
tap_label 'Criar desafio'; capture desafio-criar
tap_label Criar; capture desafio
tap_label 'Convidar amigos'; tap_label 'Seu nome'; adb shell input text Diego; fechar_teclado; capture desafio-nome; tap_label Enviar; sleep 5; foto desafio-convite; voltar_do_sistema
arq="$(adb exec-out run-as "$pkg" ls files/desafios | tr -d '\r' | head -1)"
convite="$(adb exec-out run-as "$pkg" cat "files/desafios/$arq" | python3 -c "import json,sys; print(json.load(sys.stdin)['convite'])")"
ver_convite() { adb shell "am start -W -a android.intent.action.VIEW -d '$1' $pkg" >/dev/null; sleep 2; }
ver_convite "pedalnexo://desafio#${convite#*#}&p=Bia&s=42.5&e=1798800000"
capture desafio-placar; grep -q 'Bia' "$out/desafio-placar.xml" || { echo 'O placar da amiga não entrou' >&2; exit 1; }
inicio="$(date +%Y-%m-%d)"; fim="$(date -d '+20 days' +%Y-%m-%d)"
ver_convite "pedalnexo://desafio#v=1&id=20000000-0000-4000-8000-000000000002&t=dias&m=5&i=$inicio&f=$fim&n=Cinco+dias+de+pedal&c=Bia"
capture desafio-recebido
tap_label 'Aceitar desafio'; capture desafio-aceito
test "$(adb exec-out run-as "$pkg" ls files/desafios | grep -c json)" = 2 || { echo 'O convite aceito não foi salvo' >&2; exit 1; }
# Aparelho pequeno com a maior letra: gravar continua sem rolar.
adb shell wm size 720x1280; adb shell wm density 320; adb shell settings put system font_scale 1.3; sleep 2
adb shell am force-stop "$pkg"; abrir; capture pequeno-home
tap_label Pedalar; sleep 6; conferir active true; foto pequeno-gravando
adb shell input tap 360 1180; sleep 2; capture pequeno-pausado
tap_label Finalizar; tap_label 'Salvar pedal'; sleep 4; conferir active false
adb shell wm size reset; adb shell wm density reset; adb shell settings put system font_scale 1.0; sleep 2
adb exec-out run-as "$pkg" sh -c 'cat $(ls -t files/rides/*.json | tail -1)' > "$out/pedalada-simulada.json"
python3 - "$out/pedalada-simulada.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
print({k: r[k] for k in ('distancia_m', 'duracao_s', 'vel_max_ms')}, 'pontos:', len(r['trajeto']))
# 11 trechos, pausa, 4 trechos sem internet e 15 com a tela apagada, de cerca de 20 m.
assert 480 <= r['distancia_m'] <= 720, 'distância fora do esperado'
assert len(r['trajeto']) >= 24, 'trajeto incompleto'
PY
