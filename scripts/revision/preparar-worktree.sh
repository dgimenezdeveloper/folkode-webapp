#!/usr/bin/env bash
# Deja el worktree de revisión permanente en el commit del PR, limpio y listo para verificar.
# Lo usa /revisar-pr (paso 4). No toca la copia de trabajo, el índice ni las ramas del repo principal.
#
# Uso: bash scripts/revision/preparar-worktree.sh <PR> [rama-base]      (rama base por defecto: develop)
# Salida (clave=valor, una por línea): worktree, head, base, desactualizado, mismo_fs.
# Variable opcional: REVIEW_WORKTREE (por defecto <repo>/.claude/worktrees/review).
set -euo pipefail

PR="${1:-}"
PR="${PR#\#}"
BASE="${2:-develop}"
case "$PR" in '' | *[!0-9]*) echo "Uso: $0 <número de PR> [rama-base]" >&2; exit 2 ;; esac

# El repo principal es el que contiene este script (también si se llama desde el worktree).
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
COMUN="$(git -C "$RAIZ" rev-parse --path-format=absolute --git-common-dir)"
RAIZ="$(dirname "$COMUN")"
R="${REVIEW_WORKTREE:-$RAIZ/.claude/worktrees/review}"

if [ ! -e "$R/.git" ]; then
  mkdir -p "$(dirname "$R")"
  git -C "$RAIZ" fetch --quiet origin "$BASE"
  git -C "$RAIZ" worktree add --quiet --detach "$R" "origin/$BASE"
fi

mismo_fs=si
[ "$(stat -c %d "$R")" = "$(stat -c %d "$RAIZ")" ] || mismo_fs=no

# Se baja el commit del PR y, aparte, la base para saber si está desactualizado.
git -C "$R" fetch --quiet origin "pull/$PR/head"
HEAD_SHA="$(git -C "$R" rev-parse FETCH_HEAD)"
git -C "$R" checkout --quiet --detach "$HEAD_SHA"
git -C "$R" reset --quiet --hard
# Sin -x: se conservan node_modules y los builds de la revisión anterior.
git -C "$R" clean --quiet -fd
git -C "$R" fetch --quiet origin "$BASE"

desactualizado=no
git -C "$R" merge-base --is-ancestor "origin/$BASE" HEAD || desactualizado=si

echo "worktree=$R"
echo "head=$HEAD_SHA"
echo "base=$BASE"
echo "desactualizado=$desactualizado"
echo "mismo_fs=$mismo_fs"
if [ "$mismo_fs" = no ]; then
  echo "aviso: el worktree no está en el mismo sistema de archivos que el repo." >&2
fi
