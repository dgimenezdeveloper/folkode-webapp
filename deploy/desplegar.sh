#!/usr/bin/env bash
# Despliega un entorno en la VPS. Lo llama deploy.yml; también sirve para volver a una versión anterior.
# Uso: bash desplegar.sh <dev|prod> <sha-del-commit>
# Orden: bajar imágenes, backup (solo prod), migraciones y recién ahí los contenedores nuevos.
set -euo pipefail

ENTORNO="${1:?uso: desplegar.sh <dev|prod> <sha>}"
export IMAGEN_TAG="${2:?uso: desplegar.sh <dev|prod> <sha>}"
case "$ENTORNO" in dev | prod) ;; *) echo "Entorno desconocido: $ENTORNO" >&2; exit 1 ;; esac

RAIZ="$(cd "$(dirname "$0")" && pwd)"
cd "$RAIZ/$ENTORNO"
compose() { docker compose -f "$RAIZ/docker-compose.yml" --project-directory . "$@"; }

compose pull
compose up -d --wait db
if [ "$ENTORNO" = prod ]; then
  bash "$RAIZ/backup.sh" prod
fi
compose run --rm --no-deps backend npx prisma migrate deploy
compose up -d --wait
# Queda registrada la versión desplegada, para que un `docker compose` manual use la misma.
sed -i '/^IMAGEN_TAG=/d' .env
# Si el archivo no termina en salto de línea, la versión quedaría pegada a la última variable.
[ -z "$(tail -c1 .env)" ] || echo >> .env
echo "IMAGEN_TAG=$IMAGEN_TAG" >> .env
# Borra las imágenes viejas de Folkode para no llenar el disco compartido. Sin -f, Docker conserva
# las que usa un contenedor (las del otro entorno); volver atrás las baja de nuevo desde GHCR.
docker images --format '{{.Repository}}:{{.Tag}}' --filter 'reference=ghcr.io/dgimenezdeveloper/folkode-*' |
  grep -v ":$IMAGEN_TAG\$" | xargs -r -n1 docker rmi > /dev/null 2>&1 || true
echo "Desplegado $ENTORNO en $IMAGEN_TAG"
