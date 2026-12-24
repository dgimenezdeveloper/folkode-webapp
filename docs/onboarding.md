# Guía de incorporación

Las reglas completas están en [`CONTRIBUTING.md`](../CONTRIBUTING.md). Esto es el camino del primer día.

## 1. Preparar el entorno
Necesitás Node 22.12 o superior, Git y PostgreSQL (o abrí el repo en el devcontainer, que ya trae los tres).

```bash
git clone https://github.com/dgimenezdeveloper/folkode-webapp.git
cd folkode-webapp
cp backend/.env.example backend/.env      # base, AUTH_SECRET y SEED_ADMIN_PASSWORD
cp frontend/.env.example frontend/.env    # agregá AUTH_SECRET (el mismo) y NEXT_PUBLIC_API_URL="http://localhost:4000"
cd backend && npm ci && npm run prisma:migrate && npm run seed
cd ../frontend && npm ci
```

Generá `AUTH_SECRET` con `openssl rand -base64 32`. No commitees ningún `.env`.

En el devcontainer corré `gh auth login` una sola vez. Todo lo que use Playwright o un navegador se corre ahí dentro, no en tu máquina.

`npm ci` activa el **hook `pre-push`**: antes de subir corre lint, tipos y pruebas de lo que cambiaste, y frena el push directo a `develop` o `main`.

## 2. Trabajar una issue
1. Tomá solo issues asignadas a vos (columna **TO-DO**).
2. En la issue: **Create a branch**, con base `develop`. La tarjeta pasa a **IN PROGRESS**.
3. `git fetch origin && git switch <nro-issue>-<titulo>`
4. Commits en español, con prefijo y `(#N)`: `fix: validar el email (#214)`. `git add` por ruta. Sin atribución a IA.
5. Si cambiaste `frontend/` o `backend/`, sumá tu línea en `CHANGELOG.md` → `[Unreleased]`.
6. `git push origin <rama>`

## 3. PR, revisión y QA
1. Abrí el PR a `develop` con `Closes #N` y los pasos para probarlo. La tarjeta pasa a **CODE REVIEW**.
2. Hace falta una aprobación, el check `Lint, Types & Build Check` en verde y las conversaciones resueltas.
3. QA prueba según [el flujo de QA](process/flujo-de-qa.md). Si pide cambios, corregí y pedí **Re-request review**.
4. Si subís commits después de una aprobación, pedí la revisión de nuevo.

## 4. Merge
Mergean solo `dgimenezdeveloper` y `FolkodeGroup`, siempre con **Confirm bypass rules and merge**, y **solo con las aprobaciones y los checks en verde**. El botón lo pide porque el merge está restringido a esas dos cuentas; no es permiso para saltearse la revisión.

## Variables en Vercel
Se cargan **por entorno** (Production y Preview por separado) y **se aplican recién al volver a desplegar**. Si falta una en Production, el sitio puede fallar aunque el preview funcione.

## Para más adelante
- **Backend en la VPS.** Hoy no está desplegado. En producción `NEXT_PUBLIC_API_URL` no está definida y cae a `http://localhost:4000`, así que **el login del admin no va a funcionar** hasta que el backend esté en la VPS.
- **Plan de Vercel:** Hobby no admite uso comercial.
- **Base de datos en el CI:** pruebas de integración contra la base (el CI ya levanta Postgres) y pruebas E2E.
- **Despliegue:** imágenes en GHCR o `git pull` programado en la VPS.
- **Transferencia a `Folkode-Group`:** roles Maintain y Triage, recrear el tablero (los de usuario no se transfieren), recargar secretos y reemplazar el PAT por una GitHub App.
- **Dependencias:** actualizarlas (#220, #221).
