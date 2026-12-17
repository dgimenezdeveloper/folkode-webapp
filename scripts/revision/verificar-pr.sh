#!/usr/bin/env bash
# Verificación de un PR en el worktree de revisión (antes: preparar-worktree.sh). Corre cada cosa una
# vez y devuelve un resumen; el detalle queda en registros que se leen, no se repiten.
#
# Uso: bash scripts/revision/verificar-pr.sh <PR>
#   - No ejecuta nada de un PR que venga de un fork.
#   - Instala con npm ci los paquetes que hagan falta.
#   - Si el CI está en verde sobre este mismo commit, no repite lint, typecheck, pruebas ni build
#     (REVISION_CONFIAR_EN_CI=0 lo fuerza).
#   - npm audit de producción por paquete.
# Nunca toca la base de desarrollo: no corre migraciones ni seeds. Salida 0 sin fallos, 1 con fallos,
# 2 si falta algo previo.
set -uo pipefail

PR="${1:-}"
PR="${PR#\#}"
case "$PR" in '' | *[!0-9]*) echo "Uso: $0 <número de PR>" >&2; exit 2 ;; esac

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
RAIZ="$(dirname "$(git -C "$RAIZ" rev-parse --path-format=absolute --git-common-dir)")"
R="${REVIEW_WORKTREE:-$RAIZ/.claude/worktrees/review}"
CHECK_CI="${CHECK_CI:-Lint, Types & Build Check}"
# El verificador es el de este repo, no el que traiga el PR.
VERIFICADOR="$(cd "$(dirname "$0")/.." && pwd)/verificar-cambios.sh"
LOGS="${TMPDIR:-/tmp}/revision-pr-$PR/logs"
mkdir -p "$LOGS"
FALLOS=0

[ -e "$R/.git" ] || { echo "Falta el worktree $R: corré antes scripts/revision/preparar-worktree.sh $PR" >&2; exit 2; }
HEAD_LOCAL="$(git -C "$R" rev-parse HEAD)"

DATOS="$(timeout 30 gh pr view "$PR" --json baseRefName,headRefOid,statusCheckRollup,isCrossRepository)" ||
  { echo "No pude leer el PR #$PR: no ejecuto nada sin saber de dónde viene." >&2; exit 2; }
if [ "$(jq -r '.isCrossRepository' <<<"$DATOS")" != false ]; then
  echo "El PR #$PR viene de un fork: revisalo solo leyendo, sin instalar ni ejecutar su código." >&2
  exit 2
fi
BASE="$(jq -r '.baseRefName' <<<"$DATOS")"
if [ "$(jq -r '.headRefOid' <<<"$DATOS")" != "$HEAD_LOCAL" ]; then
  echo "El worktree no está en el último commit del PR: corré de nuevo preparar-worktree.sh." >&2
  exit 2
fi
CI_ESTADO="$(jq -r --arg n "$CHECK_CI" '[.statusCheckRollup[]? | select(.name == $n)] | last | ((.conclusion // .status // "none") | ascii_downcase)' <<<"$DATOS")"

ARCHIVOS="$LOGS/archivos.txt"
git -C "$R" diff --name-only "$(git -C "$R" merge-base "origin/$BASE" HEAD)" HEAD >"$ARCHIVOS"
printf 'PR #%s · commit %s · base %s · %s archivo(s) · CI: %s\n' "$PR" "${HEAD_LOCAL:0:10}" "$BASE" "$(wc -l <"$ARCHIVOS")" "$CI_ESTADO"

paso() { # paso <nombre> <comando...>
  local nombre="$1" ini=$SECONDS
  shift
  if (cd "$R" && "$@") >"$LOGS/$nombre.log" 2>&1; then
    echo "✓ $nombre ($((SECONDS - ini))s)"
  else
    echo "✗ $nombre ($((SECONDS - ini))s) · registro: $LOGS/$nombre.log"
    tail -n 30 "$LOGS/$nombre.log" | sed 's/^/    /'
    FALLOS=$((FALLOS + 1))
  fi
}

TOCADOS=()
for p in frontend backend; do
  grep -q "^$p/" "$ARCHIVOS" && TOCADOS+=("$p")
done

if [ "$CI_ESTADO" = success ] && [ "${REVISION_CONFIAR_EN_CI:-1}" != 0 ]; then
  echo "✓ lint, typecheck, pruebas y build: el CI ya está en verde sobre este commit; no se repiten"
elif [ "${#TOCADOS[@]}" -eq 0 ]; then
  echo "· el PR no toca frontend/ ni backend/"
else
  for p in frontend backend; do paso "instalar-$p" npm --prefix "$p" ci --no-audit --no-fund; done
  [ "$FALLOS" -eq 0 ] && paso verificar env FOLKODE_SIN_SELLO=1 VERIFICAR_SALIDA=resumen VERIFICAR_BUILD=1 bash "$VERIFICADOR" --todo
fi

for p in "${TOCADOS[@]}"; do
  (cd "$R/$p" && timeout 120 npm audit --omit=dev --json) >"$LOGS/audit-$p.json" 2>"$LOGS/audit-$p.err"
  if r="$(jq -er '.metadata.vulnerabilities | "critical \(.critical) · high \(.high) · moderate \(.moderate)"' "$LOGS/audit-$p.json" 2>/dev/null)"; then
    echo "· audit $p: $r (comparar con develop si el PR toca dependencias)"
  else
    echo "· audit $p: no verificado"
  fi
done
grep -rq 'skipped' "$LOGS/verificar.log" 2>/dev/null && echo "⚠ hay pruebas omitidas: no cuentan como verificadas"

[ "$FALLOS" -eq 0 ]
