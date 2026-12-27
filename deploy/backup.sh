#!/usr/bin/env bash
# Backup de la base de un entorno en <carpeta>/backups. Guarda 14 días.
# Uso: bash backup.sh <dev|prod>
set -euo pipefail
umask 077

ENTORNO="${1:?uso: backup.sh <dev|prod>}"
RAIZ="$(cd "$(dirname "$0")" && pwd)"
cd "$RAIZ/$ENTORNO"
mkdir -p backups
destino="backups/folkode-$ENTORNO-$(date +%Y%m%d-%H%M%S).dump"

# Si pg_dump falla, no queda un archivo a medias ocupando disco.
trap 'rm -f "$destino.tmp"' EXIT

# pg_dump no necesita IMAGEN_TAG, pero Compose exige que esté definida para leer el archivo.
IMAGEN_TAG="${IMAGEN_TAG:-ninguna}" docker compose -f "$RAIZ/docker-compose.yml" --project-directory . \
  exec -T db pg_dump -U folkode -d folkode --format=custom > "$destino.tmp"
mv "$destino.tmp" "$destino"
find backups -name '*.dump' -mtime +14 -delete
echo "Backup en $ENTORNO/$destino"
