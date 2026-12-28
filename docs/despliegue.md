# Despliegue en la VPS

El frontend y el backend corren en Docker detrás del nginx de la VPS, que es compartido con otros proyectos:
no toques sitios, contenedores ni puertos ajenos.

| Entorno | Rama | Sitio | API | Carpeta | Puertos locales (web / API) |
|---|---|---|---|---|---|
| Pruebas | `develop` | `dev.folkode.com.ar` | `api-dev.folkode.com.ar` | `/opt/folkode-webapp/dev` | 3050 / 3051 |
| Producción | `main` | `www.folkode.com.ar` | `api.folkode.com.ar` | `/opt/folkode-webapp/prod` | 3060 / 3061 |

Con `DEPLOY_ENABLED=true`, **cada push a `develop` o `main` despliega** (`.github/workflows/deploy.yml`):
construye las imágenes, las publica en GHCR y ejecuta `/opt/folkode-webapp/desplegar.sh` por SSH, que baja las
imágenes, hace backup (solo producción), aplica las migraciones y levanta los contenedores.

## A. Preparar la VPS (una sola vez)

### 1. Revisar lo que ya hay
```bash
ls -la /opt/folkode-webapp    # no tiene que existir
docker compose ls
ss -tlnp | grep -E ':(3050|3051|3060|3061)\b'   # no tiene que mostrar nada
```
La carpeta `/opt/folkode` es de otros servicios: no se usa ni se toca.

### 2. Usuario `deploy`
Como `root`:
```bash
id deploy || useradd -m -s /bin/bash deploy   # se crea sin contraseña
usermod -aG docker deploy    # si no está ya en el grupo
ls -l ~deploy/.ssh/authorized_keys
```
El despliegue entra solo con clave SSH: no le pongas contraseña ni cambies la que tenga. En tu computadora creá una **exclusiva** para esto y
agregala (sin reemplazar el archivo: puede tener claves de otros proyectos):
```bash
ssh-keygen -t ed25519 -f ~/.ssh/folkode_deploy -C folkode-deploy -N ''
# en la VPS, como root: pegar el contenido de folkode_deploy.pub
install -d -m 700 -o deploy -g deploy ~deploy/.ssh
echo 'CLAVE_PUBLICA' >> ~deploy/.ssh/authorized_keys
chown deploy:deploy ~deploy/.ssh/authorized_keys && chmod 600 ~deploy/.ssh/authorized_keys
```
Estar en el grupo `docker` equivale en la práctica a ser `root`: cuidá esa clave.

### 3. Archivos
```bash
# en la VPS, como root
install -d -o deploy -g deploy /opt/folkode-webapp /opt/folkode-webapp/dev /opt/folkode-webapp/prod
# en tu computadora, desde la raíz del repo (PUERTO_SSH es el del servidor)
scp -P PUERTO_SSH -i ~/.ssh/folkode_deploy deploy/docker-compose.yml deploy/desplegar.sh deploy/backup.sh deploy/*.example deploy@IP:/opt/folkode-webapp/
```
Como `deploy`, en cada entorno:
```bash
cd /opt/folkode-webapp/dev           # después, lo mismo en prod con sus valores
umask 077
cp ../env.example .env
cp ../backend.env.example backend.env
cp ../frontend.env.example frontend.env
nano .env backend.env frontend.env
```
Cada entorno lleva contraseña y secretos propios. Los `.env` no se copian al repo.
Si cambiás algo en `deploy/`, volvé a copiarlo: el workflow no lo hace.
Ojo con los sitios de `deploy/nginx/`: Certbot los edita en la VPS, y copiarlos encima borra ese HTTPS.
Después de copiar uno, volvé a correr el `certbot --nginx --redirect` del paso 4 (elegí *reinstalar*) y `nginx -t`.

### 4. DNS, nginx y certificados
En Cloudflare, registros `A` hacia la VPS para `dev`, `api-dev` y `api`. **`www` y el dominio raíz siguen
apuntando a Vercel** hasta la sección C.

```bash
# copiar deploy/nginx/ a la VPS; como root:
cp folkode-cloudflare.conf /etc/nginx/snippets/
cp folkode-dev.conf /etc/nginx/sites-available/
ln -s /etc/nginx/sites-available/folkode-dev.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx      # reload, nunca restart
certbot --nginx --redirect -d dev.folkode.com.ar -d api-dev.folkode.com.ar
```
Para producción, `folkode.conf` usa un certificado en `www` y el dominio raíz porque Certbot por HTTP no puede
validarlos mientras apunten a Vercel. En Cloudflare, *SSL/TLS → Origin Server → Create Certificate* para
`folkode.com.ar` y `www.folkode.com.ar`; en la VPS, como `root`:
```bash
install -d -m 700 /etc/ssl/folkode
nano /etc/ssl/folkode/origin.pem     # pegar el certificado
nano /etc/ssl/folkode/origin.key     # pegar la clave privada
chmod 600 /etc/ssl/folkode/origin.key
cp folkode.conf /etc/nginx/sites-available/
ln -s /etc/nginx/sites-available/folkode.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx --redirect -d api.folkode.com.ar
```
Ese certificado solo lo acepta Cloudflare: los registros de `www` y el raíz tienen que quedar con el proxy
activado, y el modo SSL en *Full* o *Full (strict)*. Antes de cambiar el modo, comprobá que los demás
subdominios lo soporten.

### 5. GitHub
- *Settings → Environments*: crear `development`. `Production` ya existe; conviene exigirle una aprobación.
- En cada entorno, secretos `VPS_HOST`, `VPS_PORT`, `VPS_USER` (`deploy`) y `VPS_SSH_KEY` (la clave privada).
- En cada entorno, también `VPS_FINGERPRINT`, para que el despliegue verifique que se conecta a la VPS. Sale de
  `ssh-keygen -l -f /etc/ssh/ssh_host_ed25519_key.pub | cut -d ' ' -f2` en la VPS. Si el despliegue falla porque la
  huella no coincide, usá la de `ssh_host_ecdsa_key.pub`: la conexión puede negociar ese tipo de clave.
- *Variables* del repositorio: `API_URL_DEV=https://api-dev.folkode.com.ar`,
  `API_URL_PRODUCTION=https://api.folkode.com.ar` y, al final, `DEPLOY_ENABLED=true`.
- Si al bajar las imágenes aparece `denied`, hacé públicos los paquetes en GHCR o corré
  `docker login ghcr.io` **como `deploy`** con un token de solo `read:packages`.

### 6. Primer despliegue de pruebas
Con `DEPLOY_ENABLED=true`, el siguiente push a `develop` despliega. Después, como `deploy`:
```bash
read -r -p 'Email: ' ADMIN_EMAIL; read -r -s -p 'Contraseña (12 o más): ' ADMIN_PASSWORD; echo
export ADMIN_EMAIL ADMIN_PASSWORD
docker exec -e ADMIN_EMAIL -e ADMIN_PASSWORD folkode_backend_dev node scripts/crear-admin.js
unset ADMIN_EMAIL ADMIN_PASSWORD
```
Backup diario de producción (`crontab -e` como `deploy`):
```
30 3 * * * bash /opt/folkode-webapp/backup.sh prod >> /opt/folkode-webapp/prod/backup.log 2>&1
```
Guarda 14 días en la VPS. La copia fuera del servidor se configura aparte (A.7).

### 7. Copia externa de los backups en Cloudflare R2
Con `prod/backup.env`, `backup.sh prod` copia los backups a R2 después de cada dump, cifrados, con la imagen
`rclone/rclone` (no hace falta instalar nada). Si la copia falla, conserva el local, deja el error en el registro
y manda un correo a `CONTACT_NOTIFY_TO`. El día siguiente sube lo que haya faltado.

En Cloudflare → R2:
1. Crear un bucket privado (por ejemplo `folkode-backups`), sin acceso público.
2. En el bucket, *Settings → Object lifecycle rules*: borrar los objetos a los 90 días.
3. *Manage API tokens*: token **Object Read & Write** limitado a ese bucket. Anotar *Access Key ID*,
   *Secret Access Key* y el *endpoint* (`https://<cuenta>.r2.cloudflarestorage.com`).

Generar dos contraseñas de cifrado (`openssl rand -base64 32`, dos veces) y **guardarlas en el gestor de
contraseñas**: sin ellas las copias no se pueden restaurar, y la VPS puede perderse.

El despliegue no copia `backup.sh`: en una VPS ya preparada, primero subir el nuevo desde tu máquina:
```bash
scp -P PUERTO_SSH -i ~/.ssh/folkode_deploy deploy/backup.sh deploy@IP:/opt/folkode-webapp/
```

En la VPS, como `deploy`, pegar esta función:
```bash
configurar_r2() {
cd /opt/folkode-webapp/prod
ofuscar() { printf '%s' "$1" | docker run --rm -i rclone/rclone:1.76.1 obscure -; }
read -r -p 'Endpoint: ' R2_ENDPOINT
read -r -p 'Bucket: ' R2_BUCKET
read -r -p 'Access Key ID: ' R2_ID
read -r -s -p 'Secret Access Key: ' R2_SECRETO; echo
read -r -s -p 'Contraseña de cifrado 1: ' CLAVE1; echo
read -r -s -p 'Contraseña de cifrado 2: ' CLAVE2; echo
(umask 077; mkdir -p rclone; cat > rclone/rclone.conf <<EOF
[r2]
type = s3
provider = Cloudflare
access_key_id = $R2_ID
secret_access_key = $R2_SECRETO
endpoint = $R2_ENDPOINT
no_check_bucket = true

[cifrado]
type = crypt
remote = r2:$R2_BUCKET
password = $(ofuscar "$CLAVE1")
password2 = $(ofuscar "$CLAVE2")
EOF
echo 'R2_DESTINO=cifrado:' > backup.env)
unset R2_ENDPOINT R2_BUCKET R2_ID R2_SECRETO CLAVE1 CLAVE2
}
```
Y después, en una línea aparte, ejecutarla y responder cada pregunta:
```bash
configurar_r2
```
Solo en la primera configuración (no al recuperar un servidor), correr la primera copia:
```bash
bash ../backup.sh prod
```
Tiene que terminar en `Copia externa al día.` Si falla, el detalle está en `prod/backup.log`.

#### Restaurar desde R2
En un servidor nuevo, correr `configurar_r2` con las mismas contraseñas. **No correr `backup.sh` ni activar el
cron hasta haber restaurado**: subiría una base vacía como la copia más reciente. Para bajar las copias:
```bash
cd /opt/folkode-webapp/prod
(umask 077; mkdir -p restaurar)
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/rclone:/config/rclone:ro" -v "$PWD/restaurar:/data" \
  rclone/rclone:1.76.1 --config /config/rclone/rclone.conf copy cifrado: /data
```
Para probar que un backup sirve, sin tocar la base en uso:
```bash
compose() { docker compose -f ../docker-compose.yml --project-directory . "$@"; }
export IMAGEN_TAG="$(sed -n 's/^IMAGEN_TAG=//p' .env)"
export IMAGEN_TAG="${IMAGEN_TAG:-ninguna}"
compose exec -T db createdb -U folkode prueba_restauracion
compose exec -T db pg_restore -U folkode -d prueba_restauracion < restaurar/ARCHIVO.dump
compose exec -T db psql -U folkode -d prueba_restauracion -c '\dt'
compose exec -T db dropdb -U folkode prueba_restauracion
```
Al terminar, `rm -rf restaurar`: son datos personales sin cifrar.
Para restaurar sobre la base en uso, seguir «Volver a una versión anterior».

## B. Antes de cada merge a `main`

- [ ] Lo que entra está desplegado en pruebas y QA lo aprobó.
- [ ] Variables nuevas en los `.env.example`: cargadas en `/opt/folkode-webapp/prod`.
- [ ] Cambios en `deploy/`: copiados a la VPS.
- [ ] Migraciones nuevas (`backend/prisma/migrations`): probadas en pruebas; si borran o transforman datos,
  probadas también sobre una copia de producción.
- [ ] `CHANGELOG.md` al día.
- [ ] Después del merge: el workflow en verde, `https://api.folkode.com.ar/api/health` responde, y login y
  formulario de contacto funcionan. Etiquetar `vX.Y.Z`.

## C. Primer merge a `main` (mudanza desde Vercel)

1. Sección A completa y pruebas aprobadas en `dev`.
2. `/opt/folkode-webapp/prod` con sus `.env`, DNS y certificado de `api`, y sitio `folkode.conf` activo.
3. En Vercel, entorno *Production*: `NEXT_PUBLIC_API_URL=https://api.folkode.com.ar`. El merge también publica
   en Vercel; sin esa variable, el formulario de contacto de la web actual dejaría de funcionar. En
   `CORS_ORIGINS` de producción tiene que estar `https://www.folkode.com.ar`.
4. Merge a `main` y esperar el despliegue.
5. Crear el admin en `folkode_backend_prod` (comando de A.6, cambiando `dev` por `prod`).
6. Probar la VPS antes de mover el dominio:
   `curl -k --resolve www.folkode.com.ar:443:IP https://www.folkode.com.ar -o /dev/null -w '%{http_code}\n'`
7. Apuntar `www` y el dominio raíz a la VPS en Cloudflare y repetir la lista de B.
8. Unos días después, sin problemas, dar de baja Vercel. Mientras tanto, volver atrás es restaurar el DNS.

## Si falla una migración

El despliegue corta antes de cambiar los contenedores, así que sigue la versión anterior. Pero mientras la migración
figure como fallida, **todos los despliegues siguientes cortan con `P3009`**, también para volver atrás.
Revisá qué alcanzó a aplicar, deshacelo a mano (o restaurá el backup, ver abajo) y marcala como revertida,
con el nombre que muestra el error (en `dev`, cambiando la carpeta). `IMAGEN_TAG` es el SHA del despliegue que
falló: si es el primero, `.env` todavía no la tiene y Compose no arranca.
```bash
cd /opt/folkode-webapp/prod
export IMAGEN_TAG=SHA
compose() { docker compose -f ../docker-compose.yml --project-directory . "$@"; }
compose run --rm --no-deps backend npx prisma migrate resolve --rolled-back NOMBRE_DE_LA_MIGRACION
```
Después, corregí la migración en el repo y volvé a desplegar.

## Volver a una versión anterior

Como `deploy`, con el SHA completo de un commit ya desplegado en ese entorno (de `main` para `prod`, de `develop`
para `dev`: la imagen del frontend lleva las URL de su rama):
```bash
bash /opt/folkode-webapp/desplegar.sh prod SHA
```
Las migraciones no se deshacen. Si la versión anterior no funciona con el esquema nuevo, hay que restaurar
el backup previo. **Se pierde lo cargado desde ese backup**:
```bash
cd /opt/folkode-webapp/prod
compose() { docker compose -f ../docker-compose.yml --project-directory . "$@"; }
compose stop frontend backend
compose exec -T db dropdb -U folkode folkode
compose exec -T db createdb -U folkode folkode
compose exec -T db pg_restore -U folkode -d folkode < backups/ARCHIVO.dump
bash ../desplegar.sh prod SHA
```
