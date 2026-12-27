#!/usr/bin/env bash
# Verifica solo lo que cambió respecto de una rama base. Lo usan el hook pre-push y los comandos de Claude.
#
# Uso: bash scripts/verificar-cambios.sh [rama-base]   (por defecto origin/develop)
#      bash scripts/verificar-cambios.sh --todo        (frontend, backend y scripts)
#
# frontend/ -> lint y typecheck a la vez, después pruebas (VERIFICAR_BUILD=1 suma el build)
# backend/  -> pruebas (también si cambian los tipos del front que compara schema.test.ts)
# scripts/, .githooks/ y deploy/ -> scripts/test/*.test.sh
# Si solo cambió documentación, no corre nada.
#
# Salida: VERIFICAR_SALIDA=resumen (por defecto sin terminal: una línea por paso y las últimas 40 del
# que falla) o completa. El registro queda en <git-common-dir>/folkode/logs/<paso>.log.
# Sello: si termina en verde con el árbol limpio, no se repite sobre ese mismo código.
# FOLKODE_SIN_SELLO=1 fuerza la corrida (lo usa la revisión de PR).
set -uo pipefail

RAIZ="$(git rev-parse --show-toplevel)" || exit 2
cd "$RAIZ" || exit 2
COMUN="$(git rev-parse --path-format=absolute --git-common-dir)"
LOGS="$COMUN/folkode/logs"
SELLOS="$COMUN/folkode/sellos"
mkdir -p "$LOGS" "$SELLOS"

MODO="${VERIFICAR_SALIDA:-}"
[ -n "$MODO" ] || { [ -t 1 ] && MODO=completa || MODO=resumen; }
FALLOS=0

informar() { # informar <nombre> <código> <segundos>
  [ "$MODO" = completa ] && { printf '\n▶ %s\n' "$1"; cat "$LOGS/$1.log"; }
  if [ "$2" -eq 0 ]; then printf '✓ %s (%ss)\n' "$1" "$3"; return 0; fi
  printf '✗ %s (%ss) · registro: %s\n' "$1" "$3" "$LOGS/$1.log"
  [ "$MODO" = resumen ] && tail -n 40 "$LOGS/$1.log" | sed 's/^/    /'
  FALLOS=1
}

ejecutar() { # ejecutar <nombre> <comando...>: deja el registro y "<código> <segundos>"
  local nombre="$1" ini=$SECONDS rc=0
  shift
  "$@" >"$LOGS/$nombre.log" 2>&1 || rc=$?
  echo "$rc $((SECONDS - ini))" >"$LOGS/$nombre.estado"
}

mostrar() { local rc dur; read -r rc dur <"$LOGS/$1.estado"; informar "$1" "$rc" "$dur"; }
correr() { ejecutar "$@"; mostrar "$1"; }

pruebas_de_scripts() {
  local prueba estado=0
  for prueba in scripts/test/*.test.sh; do
    [ -f "$prueba" ] || continue
    echo "== $prueba"
    bash "$prueba" || estado=1
  done
  return "$estado"
}

BASE="${1:-origin/develop}"
MB=-
if [ "$BASE" != --todo ]; then
  if ! MB="$(git merge-base "$BASE" HEAD 2>/dev/null)"; then
    echo "No encuentro la base '$BASE': verifico todo." >&2
    BASE=--todo
    MB=-
  fi
fi

FRONT=false; BACK=false; SCRIPTS=false
if [ "$BASE" = --todo ]; then
  FRONT=true; BACK=true; SCRIPTS=true
else
  CAMBIOS="$({ git diff --name-only "$MB" HEAD; git diff --name-only HEAD; git ls-files --others --exclude-standard; } | sort -u | grep -v '\.md$' || true)"
  grep -q '^frontend/' <<<"$CAMBIOS" && FRONT=true
  grep -q '^backend/' <<<"$CAMBIOS" && BACK=true
  # backend/schema.test.ts también lee estos tipos del frontend.
  grep -qE '^frontend/src/(lib/db/types|types/index)\.ts$' <<<"$CAMBIOS" && BACK=true
  grep -qE '^(scripts|\.githooks|deploy)/' <<<"$CAMBIOS" && SCRIPTS=true
fi

if [ "$FRONT$BACK$SCRIPTS" = falsefalsefalse ]; then
  echo "Sin cambios de código respecto de $BASE: nada que verificar."
  exit 0
fi

# Sello: mismo árbol ya verificado con igual o mayor alcance.
arbol_limpio() { [ -z "$(git status --porcelain)" ]; }
ALCANCE="$([ "$BASE" = --todo ] && echo todo || echo "inc $MB")"
SELLO="$SELLOS/$(git rev-parse 'HEAD^{tree}')${VERIFICAR_BUILD:+-build}"
if [ "${FOLKODE_SIN_SELLO:-}" != 1 ] && [ -f "$SELLO" ] && arbol_limpio && { [ "$(cat "$SELLO")" = todo ] || [ "$(cat "$SELLO")" = "$ALCANCE" ]; }; then
  echo "✓ Este mismo código ya se verificó: no lo repito (FOLKODE_SIN_SELLO=1 para forzarlo)."
  exit 0
fi

for paquete in $([ $FRONT = true ] && echo frontend) $([ $BACK = true ] && echo backend); do
  [ -d "$paquete/node_modules" ] || { echo "✗ Faltan las dependencias: corré 'npm ci' en $paquete/." >&2; exit 1; }
done

if [ $FRONT = true ]; then
  ejecutar lint npm --prefix frontend run lint &
  ejecutar typecheck npm --prefix frontend run typecheck &
  wait
  mostrar lint
  mostrar typecheck
  if [ "$FALLOS" -eq 0 ]; then
    correr test-frontend npm --prefix frontend test
    [ "${VERIFICAR_BUILD:-}" = 1 ] && correr build-frontend npm --prefix frontend run build
  fi
fi
[ $BACK = true ] && correr test-backend npm --prefix backend test
[ $SCRIPTS = true ] && correr test-scripts pruebas_de_scripts

if [ "$FALLOS" -ne 0 ]; then
  echo "✗ Verificación FALLÓ."
  exit 1
fi
if [ "${CI:-}" != true ] && arbol_limpio; then echo "$ALCANCE" >"$SELLO"; fi
echo "✓ Verificación OK."
