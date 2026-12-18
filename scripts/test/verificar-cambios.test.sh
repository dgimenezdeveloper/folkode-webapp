#!/usr/bin/env bash
# Pruebas de verificar-cambios.sh y del hook pre-push sobre un repo temporal con paquetes falsos.
set -uo pipefail
ORIGEN="$(cd "$(dirname "$0")/../.." && pwd)"
# shellcheck disable=SC2046
unset $(git rev-parse --local-env-vars)
unset CI FOLKODE_SIN_SELLO FOLKODE_SIN_CHANGELOG VERIFICAR_BUILD
export VERIFICAR_SALIDA=resumen GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
T="$(mktemp -d)"
trap 'rm -rf "${T:?}"' EXIT
FALLOS=0

espera() { # espera <descripción> <código esperado> <texto esperado> <comando...>
  local desc="$1" cod="$2" texto="$3" salida rc=0
  shift 3
  salida="$("$@" 2>&1)" || rc=$?
  if [ "$rc" -eq "$cod" ] && grep -qF -- "$texto" <<<"$salida"; then
    echo "ok   $desc"
  else
    echo "FALLA $desc (código $rc): $salida"
    FALLOS=1
  fi
}

cd "$T" || exit 1
git init -q -b develop .
mkdir -p scripts .githooks frontend/src/node_modules frontend/node_modules backend/node_modules
cp "$ORIGEN/scripts/verificar-cambios.sh" scripts/
cp "$ORIGEN/.githooks/pre-push" .githooks/
echo 'node_modules/' >.gitignore
echo '{"scripts":{"lint":"node -e 0","typecheck":"node -e 0","test":"node -e 0"}}' >frontend/package.json
echo '{"scripts":{"test":"node -e 0"}}' >backend/package.json
echo '# Changelog' >CHANGELOG.md
git add . && git commit -qm base
git update-ref refs/remotes/origin/develop HEAD
git checkout -q -b 1-rama

V=(bash scripts/verificar-cambios.sh)
echo doc >nota.md && git add nota.md && git commit -qm doc
espera "solo documentación no corre nada" 0 "nada que verificar" "${V[@]}"
echo 'export {}' >frontend/src/a.ts && git add frontend/src/a.ts && git commit -qm front
espera "un cambio del frontend lo verifica" 0 "test-frontend" "${V[@]}"
espera "el mismo código no se verifica dos veces" 0 "ya se verificó" "${V[@]}"

echo 'export {}' >frontend/src/b.ts && git add frontend/src/b.ts && git commit -qm otro
espera "un cambio común del frontend no prueba el backend" 0 "test-frontend" "${V[@]}"
mkdir -p frontend/src/types && echo 'export {}' >frontend/src/types/index.ts && git add frontend/src/types && git commit -qm tipos
espera "los tipos que refleja el schema prueban el backend" 0 "test-backend" "${V[@]}"

push() { echo "refs/heads/x $(git rev-parse HEAD) refs/heads/$1 0" | bash .githooks/pre-push; }
espera "el hook frena el push a develop" 1 "No se empuja directo" push develop
espera "el hook exige CHANGELOG" 1 "Falta tu entrada" push 1-rama
echo '- cambio (#1)' >>CHANGELOG.md && git commit -qam changelog
espera "con CHANGELOG deja empujar" 0 "" push 1-rama

echo '{"scripts":{"lint":"node -e process.exit(1)","typecheck":"node -e 0","test":"node -e 0"}}' >frontend/package.json
git commit -qam rompe
espera "un lint en rojo falla" 1 "✗ lint" "${V[@]}"
rm -rf backend/node_modules && echo 'export {}' >backend/b.js
espera "avisa si faltan dependencias" 1 "npm ci" "${V[@]}"

exit "$FALLOS"
