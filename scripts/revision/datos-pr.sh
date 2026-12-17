#!/usr/bin/env bash
# Junta en una sola llamada todo lo que /revisar-pr necesita leer de GitHub (solo lectura) y lo deja en
# archivos; por pantalla imprime un resumen corto. Reemplaza unas seis llamadas sueltas a `gh`.
#
# Uso: bash scripts/revision/datos-pr.sh <PR>
# Archivos (carpeta ${TMPDIR:-/tmp}/revision-pr-<PR>/):
#   pr.json          datos del PR (gh pr view --json ...)
#   diff.patch       gh pr diff
#   archivos.txt     rutas tocadas, una por línea
#   comentarios.md   comentarios y revisiones previas del PR, en orden cronológico
#   issue.md         issue enlazada (objetivo, criterios de aceptación)
# Cada llamada a gh lleva timeout de 30 s. No imprime tokens ni credenciales.
set -uo pipefail

PR="${1:-}"
PR="${PR#\#}"
case "$PR" in '' | *[!0-9]*) echo "Uso: $0 <número de PR>" >&2; exit 2 ;; esac

SALIDA="${TMPDIR:-/tmp}/revision-pr-$PR"
mkdir -p "$SALIDA"
CHECK_CI="${CHECK_CI:-Lint, Types & Build Check}"

if ! timeout 30 gh auth status >/dev/null 2>&1; then
  echo "gh no está autenticado: todo lo que dependa de GitHub queda 'no verificado'. Corré: gh auth login." >&2
  exit 1
fi

CAMPOS=number,title,body,author,baseRefName,headRefName,headRefOid,isDraft,labels,reviewDecision,reviews,comments,commits,files,statusCheckRollup,mergeable,createdAt
# closingIssuesReferences no existe en gh viejos (2.46.0): se pide y, si la consulta falla, se repite sin él.
timeout 30 gh pr view "$PR" --json "$CAMPOS,closingIssuesReferences" >"$SALIDA/pr.json" 2>/dev/null ||
  timeout 30 gh pr view "$PR" --json "$CAMPOS" >"$SALIDA/pr.json" || { echo "No pude leer el PR #$PR." >&2; exit 1; }
timeout 60 gh pr diff "$PR" >"$SALIDA/diff.patch" || echo "aviso: no pude bajar el diff completo." >&2
jq -r '.files[].path' "$SALIDA/pr.json" >"$SALIDA/archivos.txt"

# Comentarios y revisiones en orden cronológico (para armar "Estado de hallazgos anteriores").
jq -r '
  ([.comments[] | {t: .createdAt, a: .author.login, tipo: "comentario", s: "", b: .body}]
   + [.reviews[] | {t: .submittedAt, a: .author.login, tipo: "revisión", s: .state, b: .body}])
  | sort_by(.t) | .[]
  | "### \(.t) · @\(.a) · \(.tipo) \(.s)\n\n\(.b)\n"' "$SALIDA/pr.json" >"$SALIDA/comentarios.md"
# Comentarios en líneas del diff (revisiones con comentarios en el código).
timeout 30 gh api --paginate "repos/{owner}/{repo}/pulls/$PR/comments" \
  --jq '.[] | "### \(.created_at) · @\(.user.login) · \(.path):\(.line // .original_line)\n\n\(.body)\n"' \
  >>"$SALIDA/comentarios.md" 2>/dev/null || true

# Issue enlazada: Closes/Refs del PR o, si no hay, el número al inicio de la rama.
ISSUE="$(jq -r '.closingIssuesReferences[0].number // empty' "$SALIDA/pr.json")"
[ -n "$ISSUE" ] || ISSUE="$(jq -r '.body' "$SALIDA/pr.json" | grep -oiE '(closes|refs|fixes) #[0-9]+' | head -1 | grep -oE '[0-9]+' || true)"
[ -n "$ISSUE" ] || ISSUE="$(jq -r '.headRefName' "$SALIDA/pr.json" | grep -oE '^[0-9]+' || true)"
if [ -n "$ISSUE" ]; then
  timeout 30 gh issue view "$ISSUE" --json number,title,body,state,labels,milestone,assignees \
    --jq '"# #\(.number) \(.title)\nestado: \(.state) · hito: \(.milestone.title // "sin hito") · responsables: \([.assignees[].login] | join(", "))\n\n\(.body)"' \
    >"$SALIDA/issue.md" 2>/dev/null || echo "aviso: no pude leer la issue #$ISSUE." >&2
fi

# Estado del CI sobre el commit actual del PR (la comprobación que corre verificar-cambios.sh).
CI="$(jq -r --arg n "$CHECK_CI" '[.statusCheckRollup[]? | select(.name == $n)] | last | ((.conclusion // .status // "none") | ascii_downcase)' "$SALIDA/pr.json")"
[ -n "$CI" ] && [ "$CI" != "null" ] || CI=none

# Un PR desde un fork trae código de alguien sin acceso: no se instala ni se ejecuta.
FORK="$(timeout 30 gh pr view "$PR" --json isCrossRepository --jq 'if .isCrossRepository then "si" else "no" end' 2>/dev/null || echo "no verificado")"
PROTEGIDOS="$(grep -E '^(AGENTS\.md|CLAUDE\.md|CONTRIBUTING\.md|docs/constitution\.md|docs/estado-del-proyecto\.md|docs/process/|\.github/|\.githooks/|scripts/|\.claude/commands/)' "$SALIDA/archivos.txt" | paste -sd ' ' -)"
RE_REVISION=no
[ "$(jq '.reviews | length' "$SALIDA/pr.json")" -gt 0 ] && RE_REVISION=si

jq -r --arg ci "$CI" --arg issue "${ISSUE:-ninguna}" --arg fork "$FORK" --arg dp "${PROTEGIDOS:-ninguno}" --arg rr "$RE_REVISION" '
  "PR #\(.number) · \(.title)",
  "autor: @\(.author.login) · \(.headRefName) → \(.baseRefName) · borrador: \(.isDraft) · abierto: \(.createdAt)",
  "head: \(.headRefOid)",
  "issue enlazada: #\($issue)",
  "etiquetas: \([.labels[].name] | join(", "))",
  "decisión de revisión: \(.reviewDecision | if . == null or . == "" then "ninguna" else . end) · re-revisión: \($rr) · mergeable: \(.mergeable)",
  "archivos: \(.files | length) (+\([.files[].additions] | add // 0) −\([.files[].deletions] | add // 0)) · commits: \(.commits | length)",
  "CI sobre el head: \($ci)",
  "viene de un fork: \($fork)",
  "documentos protegidos tocados: \($dp)"' "$SALIDA/pr.json"
echo "archivos de trabajo: $SALIDA/{pr.json,diff.patch,archivos.txt,comentarios.md,issue.md}"
