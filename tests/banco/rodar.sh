#!/usr/bin/env bash
# Testa as migrações do repositório em um banco descartável. Uso: PGHOST=... PGUSER=... bash tests/banco/rodar.sh
# Recusa endereço que não seja local, para nunca tocar em produção.
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${PGHOST:-/tmp}" in localhost|127.0.0.1|/*) ;; *) echo "Só banco local. PGHOST=$PGHOST recusado." >&2; exit 1;; esac
unset PGSERVICE PGHOSTADDR DATABASE_URL
banco="pedalnexo_teste_$$"
createdb "$banco"; trap 'dropdb --if-exists "$banco"' EXIT
rodar() { psql -X -q -v ON_ERROR_STOP=1 -d "$banco" "$@"; }
rodar -f tests/banco/base.sql
for m in supabase/migrations/*.sql; do echo "migração: $m"; rodar -1 -f "$m"; done
saida="$(rodar -o /dev/null -f tests/banco/pedaladas.sql 2>&1)" || { echo "$saida"; exit 1; }
echo "$saida" | grep -o 'ok: .*'
total="$(grep -c 'ok: ' <<<"$saida")"
esperado="$(grep -c "^select pg_temp.confere" tests/banco/pedaladas.sql)"
[ "$total" -gt 0 ] && [ "$total" = "$esperado" ] || { echo "Executados $total de $esperado"; exit 1; }
echo "$total verificações aprovadas"
