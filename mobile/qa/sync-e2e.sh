#!/usr/bin/env bash
# Ponta a ponta: app no emulador, login e API reais de um Supabase local, duas contas fictícias criadas na hora.
set -euo pipefail
out=mobile/qa/evidence-sync
pkg=br.com.pedalnexo
api=http://127.0.0.1:54321
mkdir -p "$out"
trap 'adb logcat -d -t 2000 > "$out/logcat.txt" 2>/dev/null || true; rm -f "$out/current.xml"' EXIT
source "$(dirname "$0")/comum.sh"
sql() { psql "$DB_URL" -qtAc "$1"; }
igual() { if [ "$2" != "$3" ]; then echo "FALHA $1: esperado '$3', veio '$2'" >&2; diagnostico; exit 1; fi; echo "OK $1: $2"; }
diagnostico() {
  sql "select 'FALHA linha: ' || concat_ws(' ', usuario_id, bicicleta_id, distancia_m, duracao_s, jsonb_array_length(trajeto), excluida) from public.pedaladas" >&2
  dump && echo "FALHA tela: $(textos "$out/current.xml")" >&2
  adb exec-out run-as "$pkg" sh -c 'ls files files/rides files/contas/*/rides; cat files/contas/*/sync.json; head -c 400 files/contas/*/rides/*.json' 2>&1 | sed 's/^/FALHA app: /' >&2
  adb logcat -d | grep -E "FATAL|AndroidRuntime" | tail -20 | sed 's/^/FALHA log: /' >&2
  foto falha
}
esperar_sql() { for _ in $(seq 1 20); do [ "$(sql "$2")" = "$3" ] && break; sleep 2; done; igual "$1" "$(sql "$2")" "$3"; }
senha="$(openssl rand -hex 12)"; echo "::add-mask::$senha"
criar() { curl -fsS "$api/auth/v1/admin/users" -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$senha\",\"email_confirm\":true}" | jq -r .id; }
token() { curl -fsS "$api/auth/v1/token?grant_type=password" -H "apikey: $ANON_KEY" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$senha\"}" | jq -r .access_token; }
ver() { curl -fsS "$api/rest/v1/$2" -H "apikey: $ANON_KEY" -H "Authorization: Bearer $1" | jq length; }
a="$(criar ana@exemplo.test)"; b="$(criar bia@exemplo.test)"
bike=c0000000-0000-4000-8000-00000000000c
# Bike cadastrada "pelo site", no formato que o site grava.
sql "insert into public.bicicletas (id, usuario_id, dados, atualizado_em) values ('$bike','$a','{\"id\":\"$bike\",\"nome\":\"BikeDoSite\",\"tipo\":\"MTB\",\"km\":50,\"kmEm\":\"2026-01-01T10:00:00.000Z\",\"serie\":\"\",\"feitas\":{},\"historico\":[],\"em\":\"2026-01-01T10:00:00.000Z\"}','2026-01-01T10:00:00Z')"
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure show_first_crash_dialog 0
adb install -r mobile/app/build/outputs/apk/debug/app-debug.apk
adb shell pm clear "$pkg"
for p in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant "$pkg" "android.permission.$p"; done
entrar() {
  tap_label "$3"
  tap_label E-mail; adb shell input text "$1"; fechar_teclado
  tap_label Senha; adb shell input text "$2"; fechar_teclado
  tap_label Entrar
}
aguardar_tela() { for _ in $(seq 1 15); do dump; if grep -q "$1" "$out/current.xml"; then echo "OK tela: $1"; return 0; fi; sleep 2; done; echo "FALHA: a tela não mostrou '$1'" >&2; textos "$out/current.xml" >&2; foto falha; exit 1; }
abrir
entrar ana@exemplo.test senha-errada Entrar
aguardar_tela 'E-mail ou senha não conferem'
adb shell am force-stop "$pkg"; abrir
entrar ana@exemplo.test "$senha" Entrar
aguardar_tela 'Tudo sincronizado'
capture sync-conta
tap_label Garagem; aguardar_tela BikeDoSite
tap_label Pedal
tap_label 'Iniciar pedal'; sleep 2; conferir active true
# Sem rede ao terminar: fica no aparelho e vai depois.
adb shell cmd connectivity airplane-mode enable
for i in $(seq 1 8); do ponto "$i"; done
read -r largura altura < <(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+' | tr x ' ')
y="$(python3 - "$out/current.xml" <<'PY'
import sys, re, xml.etree.ElementTree as ET
n = next(n for n in ET.parse(sys.argv[1]).iter('node') if n.get('text') == 'Iniciar pedal')
a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[1]+a[3])//2)
PY
)"
adb shell input tap "$((largura / 4))" "$y"; sleep 2
tap_label Finalizar; tap_label 'Salvar pedal'; sleep 5; conferir active false
igual 'sem rede nada chega' "$(sql 'select count(*) from public.pedaladas')" 0
adb shell cmd connectivity airplane-mode disable; sleep 12
tap_label Início; tap_label 'Minha conta'; tap_label 'Sincronizar agora'
esperar_sql 'pedalada de Ana na conta, com a bike do site' "select count(*) from public.pedaladas where usuario_id='$a' and bicicleta_id='$bike' and distancia_m > 80 and jsonb_array_length(trajeto) >= 5" 1
tap_label 'Sincronizar agora'; sleep 5
igual 'repetir não duplica' "$(sql 'select count(*) from public.pedaladas')" 1
ta="$(token ana@exemplo.test)"; tb="$(token bia@exemplo.test)"
igual 'Ana vê a sua pela API' "$(ver "$ta" 'pedaladas?select=id')" 1
igual 'Bia não vê a de Ana pela API' "$(ver "$tb" 'pedaladas?select=id')" 0
igual 'Bia não vê a bike de Ana pela API' "$(ver "$tb" 'bicicletas?select=id')" 0
aguardar_tela 'Tudo sincronizado'
tap_label 'Sair da conta'
entrar_de_novo() { tap_label E-mail; adb shell input text "$1"; fechar_teclado; tap_label Senha; adb shell input text "$2"; fechar_teclado; tap_label Entrar; }
entrar_de_novo bia@exemplo.test "$senha"
aguardar_tela 'Tudo sincronizado'
tap_label Garagem; aguardar_tela 'Adicione sua bicicleta'
capture sync-outra-conta
igual 'nada de Ana foi para Bia' "$(sql "select count(*) from public.pedaladas where usuario_id='$b'")" 0
# Aparelho novo: apaga o app e entra como Ana. Tudo volta da conta.
adb shell pm clear "$pkg"; abrir
entrar ana@exemplo.test "$senha" Entrar
aguardar_tela 'Tudo sincronizado'
tap_label Garagem; aguardar_tela '50,[12] km'
capture sync-aparelho-novo
# Removida no app, some da conta. A pedalada continua.
tap_label BikeDoSite
for _ in 1 2 3; do adb shell input swipe 540 1800 540 500 300; done
tap_label 'Remover bicicleta'; tap_label Remover
esperar_sql 'bike removida da conta' 'select count(*) from public.bicicletas' 0
igual 'pedalada preservada' "$(sql 'select count(*) from public.pedaladas where not excluida')" 1
echo 'Ponta a ponta concluído.'
