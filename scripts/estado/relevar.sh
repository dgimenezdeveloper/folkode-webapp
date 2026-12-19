#!/usr/bin/env bash
# Releva de una sola vez lo que /actualizar-estado necesita de GitHub y de Git (solo lectura) y calcula la
# antigüedad real de cada tarea y las alertas de ritmo (scripts/estado/antiguedad.mjs). No publica nada.
#
# Uso: bash scripts/estado/relevar.sh [nombre del hito]
#   Sin argumento usa el hito abierto con vencimiento más próximo.
# Variables opcionales: PROJECT_NUMBER (número del tablero; por defecto 9). Deja los datos crudos en ${TMPDIR:-/tmp}/estado/ y el resultado en estado.md de esa carpeta.
# Cada llamada a gh lleva timeout. No imprime tokens ni credenciales.
set -uo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$RAIZ"
SALIDA="${TMPDIR:-/tmp}/estado"
mkdir -p "$SALIDA"

timeout 30 gh auth status >/dev/null 2>&1 || { echo "gh no está autenticado: detenete y avisá (corré: gh auth login)." >&2; exit 1; }
timeout 60 git fetch --quiet origin || echo "aviso: no pude actualizar origin; las ramas pueden estar desactualizadas." >&2

read -r OWNER NOMBRE < <(timeout 30 gh repo view --json owner,name --jq '"\(.owner.login) \(.name)"')

# Hito: el pedido o el abierto con vencimiento más próximo.
timeout 30 gh api "repos/$OWNER/$NOMBRE/milestones?state=open&per_page=100" >"$SALIDA/hitos.json" || echo '[]' >"$SALIDA/hitos.json"
jq --arg t "${1:-}" '
  (if $t != "" then map(select(.title == $t)) else (map(select(.due_on != null)) | sort_by(.due_on)) end) | .[0] // null
  | if . == null then null else {title, due_on, open_issues, closed_issues} end' "$SALIDA/hitos.json" >"$SALIDA/hito.json"

# Issues y PR abiertos, con la línea de tiempo y los campos del tablero (Status, Priority, fechas).
CONSULTA='
query($o:String!,$r:String!) {
  repository(owner:$o, name:$r) {
    issues(first:100, states:OPEN, orderBy:{field:CREATED_AT, direction:DESC}) {
      nodes {
        number title state createdAt
        milestone { title }
        assignees(first:5) { nodes { login } }
        projectItems(first:5) { nodes {
          project { number }
          fieldValues(first:20) { nodes {
            ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2FieldCommon { name } } }
            ... on ProjectV2ItemFieldDateValue { date field { ... on ProjectV2FieldCommon { name } } }
          } }
        } }
        timelineItems(last:100, itemTypes:[ASSIGNED_EVENT, PROJECT_V2_ITEM_STATUS_CHANGED_EVENT, ISSUE_COMMENT]) { nodes {
          __typename
          ... on AssignedEvent { createdAt actor { login } assignee { ... on User { login } } }
          ... on ProjectV2ItemStatusChangedEvent { createdAt actor { login } status }
          ... on IssueComment { createdAt author { login } }
        } }
      }
    }
    pullRequests(first:50, states:OPEN) {
      nodes {
        number title isDraft createdAt baseRefName headRefName
        author { login }
        labels(first:10) { nodes { name } }
        commits(last:1) { nodes { commit { committedDate } } }
        reviews(last:30) { nodes { author { login } state submittedAt } }
        timelineItems(last:30, itemTypes:[REVIEW_REQUESTED_EVENT, READY_FOR_REVIEW_EVENT]) { nodes {
          ... on ReviewRequestedEvent { createdAt }
          ... on ReadyForReviewEvent { createdAt }
        } }
      }
    }
  }
}'
if ! timeout 90 gh api graphql -f query="$CONSULTA" -f o="$OWNER" -f r="$NOMBRE" >"$SALIDA/respuesta.json" 2>"$SALIDA/graphql.err"; then
  echo "La consulta a GitHub falló; nada se inventa: lo que dependa de ella queda 'no verificado'." >&2
  sed 's/^/  /' "$SALIDA/graphql.err" | head -20 >&2
  exit 1
fi
if jq -e '.errors' "$SALIDA/respuesta.json" >/dev/null 2>&1; then
  echo "GitHub devolvió errores en la consulta:" >&2
  jq -r '.errors[].message' "$SALIDA/respuesta.json" | head -10 | sed 's/^/  /' >&2
  exit 1
fi
jq '.data' "$SALIDA/respuesta.json" >"$SALIDA/crudo.json"

# Bloqueos nativos abiertos de cada issue abierta.
echo '{}' >"$SALIDA/deps.json"
for n in $(jq -r '.repository.issues.nodes[].number' "$SALIDA/crudo.json"); do
  abiertos="$(timeout 20 gh api "repos/$OWNER/$NOMBRE/issues/$n/dependencies/blocked_by" --jq '[.[] | select(.state == "open") | .number]' 2>/dev/null || echo '[]')"
  if [ "$abiertos" != '[]' ]; then
    jq --arg n "$n" --argjson a "$abiertos" '. + {($n): $a}' "$SALIDA/deps.json" >"$SALIDA/deps.tmp" && mv "$SALIDA/deps.tmp" "$SALIDA/deps.json"
  fi
done

# Ramas remotas con la fecha y el autor de su último commit.
git for-each-ref refs/remotes/origin --format='%(refname:lstrip=3)%09%(committerdate:iso-strict)%09%(authorname)' >"$SALIDA/ramas.tsv"

PROJECT_NUMBER="${PROJECT_NUMBER:-9}"
ARGS=(--crudo "$SALIDA/crudo.json" --ramas "$SALIDA/ramas.tsv" --deps "$SALIDA/deps.json" --hito "$SALIDA/hito.json")
[ -n "${PROJECT_NUMBER:-}" ] && ARGS+=(--project "$PROJECT_NUMBER")
node scripts/estado/antiguedad.mjs "${ARGS[@]}" | tee "$SALIDA/estado.md"
echo
echo "datos crudos: $SALIDA/{crudo.json,deps.json,ramas.tsv,hito.json}"
