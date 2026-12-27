#!/usr/bin/env bash
# Pruebas de deploy/backup.sh sobre una carpeta temporal, con docker y curl simulados.
set -uo pipefail
ORIGEN="$(cd "$(dirname "$0")/../.." && pwd)"
T="$(mktemp -d)"
trap 'rm -rf "${T:?}"' EXIT
FALLOS=0

mkdir -p "$T/bin" "$T/prod" "$T/dev"
cp "$ORIGEN/deploy/backup.sh" "$T/"
: >"$T/docker-compose.yml"

# `docker compose ... pg_dump` escribe un dump; `docker run` es la copia con rclone.
cat >"$T/bin/docker" <<'EOF'
#!/usr/bin/env bash
if [ "$1" = compose ]; then echo DUMP; exit 0; fi
echo "$*" >>"$REGISTRO/rclone"
echo "detalle de rclone"
exit "${RCLONE_CODIGO:-0}"
EOF
# Guarda los argumentos (visibles en `ps`) por separado de lo que llega por la entrada estándar.
cat >"$T/bin/curl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$REGISTRO/curl-argumentos"
cat >>"$REGISTRO/curl-entrada"
exit "${CURL_CODIGO:-0}"
EOF
chmod +x "$T/bin/docker" "$T/bin/curl"

comprobar() { # comprobar <descripción> <comando...>
  local desc="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    echo "ok   $desc"
  else
    echo "FALLA $desc: ${SALIDA:-}"
    FALLOS=1
  fi
}

correr() { # correr <entorno> [VARIABLE=valor...]
  local entorno="$1"
  shift
  rm -f "$T/rclone" "$T/curl-argumentos" "$T/curl-entrada" "$T/$entorno/backup.log"
  rm -rf "${T:?}/$entorno/backups"
  CODIGO=0
  SALIDA="$(env PATH="$T/bin:$PATH" REGISTRO="$T" "$@" bash "$T/backup.sh" "$entorno" 2>&1)" || CODIGO=$?
}

hay_dump() { compgen -G "$T/$1/backups/*.dump" >/dev/null; }
contiene() { grep -qF -- "$2" <<<"$1"; }
no_existe() { [ ! -e "$1" ]; }

printf 'BREVO_API_KEY="clave-de-prueba"\nCONTACT_NOTIFY_TO=equipo@ejemplo.test\n' >"$T/prod/backend.env"

correr prod
comprobar "sin backup.env: genera el backup y no copia" hay_dump prod
comprobar "sin backup.env: lo avisa en el registro" contiene "$SALIDA" "sin copia externa"
comprobar "sin backup.env: no llama a rclone" no_existe "$T/rclone"

echo 'R2_DESTINO=r2-cifrado:' >"$T/prod/backup.env"

correr prod
comprobar "copia correcta: termina bien" test "$CODIGO" -eq 0
comprobar "copia correcta: sube al destino configurado" grep -qF "copy /data r2-cifrado:" "$T/rclone"
comprobar "copia correcta: monta los backups en solo lectura" grep -qF "$T/prod/backups:/data:ro" "$T/rclone"
comprobar "copia correcta: no manda correo" no_existe "$T/curl-entrada"

correr prod RCLONE_CODIGO=1
comprobar "copia fallida: no corta un despliegue" test "$CODIGO" -eq 0
comprobar "copia fallida: conserva el backup local" hay_dump prod
comprobar "copia fallida: queda en el registro" contiene "$SALIDA" "ERROR: falló la copia externa"
# El despliegue muestra la salida en un registro público: el detalle de rclone no puede salir por ahí.
comprobar "copia fallida: el detalle de rclone va a backup.log" grep -qF "detalle de rclone" "$T/prod/backup.log"
comprobar "copia fallida: el detalle de rclone no sale por la salida" bash -c '! grep -qF "detalle de rclone" <<<"$1"' _ "$SALIDA"
comprobar "copia fallida: avisa al equipo" grep -qF "equipo@ejemplo.test" "$T/curl-entrada"
comprobar "copia fallida: la clave viaja sin comillas por la entrada estándar" grep -qF 'api-key: clave-de-prueba' "$T/curl-entrada"
comprobar "copia fallida: la clave no queda en los argumentos" bash -c "! grep -qF clave-de-prueba '$T/curl-argumentos'"

# curl lee `data = "..."` deshaciendo los escapes; lo que queda tiene que ser JSON válido.
comprobar "copia fallida: el cuerpo del correo es JSON válido" node -e '
  const linea = require("fs").readFileSync(process.argv[1], "utf8").split("\n").find((l) => l.startsWith("data = "));
  const cuerpo = JSON.parse(linea.slice(8, -1).replace(/\\(.)/g, "$1"));
  if (cuerpo.to[0].email !== "equipo@ejemplo.test" || !cuerpo.subject) process.exit(1);
' "$T/curl-entrada"

correr prod RCLONE_CODIGO=1 CURL_CODIGO=22
comprobar "si tampoco sale el correo, queda en el registro" contiene "$SALIDA" "no se pudo enviar el aviso"

correr dev
comprobar "dev: no copia afuera" no_existe "$T/rclone"

[ "$FALLOS" -eq 0 ] && echo "✓ backup.sh" || exit 1
