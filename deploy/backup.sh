#!/usr/bin/env bash
# Backup de la base de un entorno en <carpeta>/backups. Guarda 14 días.
# En prod, si existe prod/backup.env, además copia los backups afuera con rclone (docs/despliegue.md).
# Si esa copia falla, avisa por correo y termina bien: no frena un despliegue ni borra el backup local.
# Uso: bash backup.sh <dev|prod>
set -euo pipefail
umask 077

ENTORNO="${1:?uso: backup.sh <dev|prod>}"
IMAGEN_RCLONE=rclone/rclone:1.76.1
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

[ "$ENTORNO" = prod ] || exit 0
if [ ! -f backup.env ]; then
  echo "Aviso: sin copia externa (falta $ENTORNO/backup.env)."
  exit 0
fi

# Lee una variable sin ejecutar el archivo y le quita las comillas, como hace Compose.
valor() { # valor <archivo> <nombre>
  sed -n "s/^$2=//p" "$1" 2>/dev/null | tail -n1 | sed 's/\r$//; s/^"\(.*\)"$/\1/; s/^'\''\(.*\)'\''$/\1/'
}

# Correo por Brevo, con la configuración de los avisos de contacto. La clave va por la entrada
# estándar de curl para que no se vea en la lista de procesos de la VPS.
avisar() {
  local clave para de
  clave="$(valor backend.env BREVO_API_KEY)"
  para="$(valor backend.env CONTACT_NOTIFY_TO)"
  de="$(valor backend.env CONTACT_NOTIFY_FROM)"
  [ -n "$clave" ] && [ -n "$para" ] || return 1
  printf 'header = "api-key: %s"\nheader = "content-type: application/json"\ndata = "%s"\n' "$clave" \
    "{\\\"sender\\\":{\\\"email\\\":\\\"${de:-contacto@folkode.com.ar}\\\",\\\"name\\\":\\\"Folkode\\\"},\\\"to\\\":[{\\\"email\\\":\\\"$para\\\"}],\\\"subject\\\":\\\"Falló la copia externa del backup\\\",\\\"textContent\\\":\\\"El backup quedó en el servidor, pero no se copió afuera. Revisar prod/backup.log.\\\"}" |
    curl --fail --silent --show-error --max-time 30 --output /dev/null --config - https://api.brevo.com/v3/smtp/email
}

remoto="$(valor backup.env R2_DESTINO)"
# `copy` sube todo lo que falte: un día que falló se recupera solo en la corrida siguiente.
# El detalle de rclone va solo a backup.log: al desplegar, la salida queda en un registro público.
if [ -n "$remoto" ] && timeout 300 docker run --rm --user "$(id -u):$(id -g)" \
  -v "$PWD/rclone:/config/rclone:ro" -v "$PWD/backups:/data:ro" "$IMAGEN_RCLONE" \
  --config /config/rclone/rclone.conf copy /data "$remoto" --include '*.dump' >>backup.log 2>&1; then
  echo "Copia externa al día."
else
  echo "ERROR: falló la copia externa; el backup local se conserva." >&2
  avisar || echo "ERROR: no se pudo enviar el aviso por correo." >&2
fi
