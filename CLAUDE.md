# CLAUDE.md

Guía para Claude Code en este repositorio. Sitio público y panel de administración de **Folkode** (software factory colaborativa argentina).

## Estructura

Monorepo con dos paquetes independientes, cada uno con su `package.json`, lockfile y `.env`:

- `frontend/` — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, NextAuth v5 (beta), react-hook-form + zod, motion.
- `backend/` — Express 4 en **JavaScript ESM** (`"type": "module"`, imports con extensión `.js`), Prisma + PostgreSQL, JWT, zod.

La raíz no es un workspace: instalá y corré cada paquete por separado.

## Comandos

```bash
# Backend (puerto 4000 por defecto)
cd backend && npm install          # postinstall ejecuta prisma generate
npm run dev                        # node server.js
npm run prisma:migrate             # prisma migrate dev
npm run seed
npm test                           # jest

# Frontend
cd frontend && npm install
npm run dev                        # http://localhost:3000
npm run lint                       # eslint (lo exige CI)
npm run build
npm test                           # jest + Testing Library (jsdom)
```

CI (`.github/workflows/ci.yml`) corre en PRs a `develop` y `main` (job `Lint, Types & Build Check`): lint, typecheck, build y test del frontend, migraciones y test del backend. Si solo cambió documentación, saltea los pasos.

## Convenciones de arquitectura

- **El frontend NO usa Prisma ni accede a la base de datos.** Todo dato pasa por la API del backend en `NEXT_PUBLIC_API_URL`, mediante los servicios de `frontend/src/services/` (`fetchApi`). No agregar rutas en `frontend/src/app/api/` que dupliquen el backend; la única ruta API legítima del front es la de NextAuth.
- Autenticación: NextAuth (Credentials) llama a `POST /api/auth/login` del backend, guarda el JWT del backend en `session.accessToken` y las páginas lo envían como `Authorization: Bearer <token>`.
- Huella, rostro o PIN (passkeys, #359): el backend verifica en `/api/auth/passkeys/*` y NextAuth usa un segundo proveedor `passkey`. Los sitios permitidos salen de `PANEL_URL` y `CORS_ORIGINS`. La sesión dura 21 días (`DURACION_SESION` y `expiresIn` cambian juntos) y subir `User.tokenVersion` corta las abiertas.
- Backend: rutas protegidas con `authMiddleware` + `requireRole(...)`; validar entrada con `validate(schema, pick)` y schemas zod en `backend/src/validations/`; errores con `throw/next(new AppError(mensaje, status, CODE))` y respuesta uniforme vía `errorHandler` (`{ error, code, status, details? }`).
- El schema de Prisma vive solo en `backend/prisma/schema.prisma`; los cambios van con migración (`prisma migrate dev`), nunca `db push` contra bases compartidas.
- Roles: `ADMIN`, `EDITOR`, `VIEWER` (enum `Role`). El proxy de Next (`src/proxy.ts`) bloquea `/admin` a no logueados y a `VIEWER`.

## Idioma

- Todo en **español**: textos de UI, mensajes de error de la API, comentarios, mensajes de commit, títulos de issues y PRs.
- Formatos locales `es-AR` (ver `formatCurrency`/`formatDate` en `frontend/src/lib/utils.ts`). Moneda ARS.
- Rutas del admin en español: `/admin/proyectos`, `/admin/clientes`, `/admin/finanzas`, `.../nuevo`, `.../[id]/editar`.

## Accesibilidad (criterios de los PRs #209 y #210)

- Contraste WCAG AA mínimo (4.5:1 texto normal, 3:1 texto grande e íconos significativos). Sobre los fondos oscuros del admin, el texto secundario usa como mínimo `text-gray-300`; no usar `gray-400/500/700` para texto legible.
- Todo botón que sea solo ícono lleva `aria-label` descriptivo en español.
- El admin usa los tokens de `globals.css`, igual que la landing: superficies `surface`, bordes `border-subtle` y acento `brand-moss`. El verde del logo queda solo para el logo y el ícono, y el petróleo, solo para fondos. Sin colores fijos ni degradados.
- Escala del admin (#332): título `text-xl sm:text-2xl`, secciones `text-base`, texto `text-sm` y nunca menos de 12 px; tarjetas `p-4`. Los campos usan la clase `.campo` (16 px en el celular) y los botones, `btn btn-sm`.
- Foco visible en todo elemento interactivo; imágenes con `alt` significativo (o `alt=""` si son decorativas).
- Verificar antes de cerrar: `npm run lint` sin errores y `npm run build` exitoso.

## Flujo de trabajo

- Tablero: **Folkode WebApp · Roadmap** (Projects v2 #9 de `dgimenezdeveloper`), con Status (BACKLOG → TO-DO → IN PROGRESS → CODE REVIEW → QA STAGING → DONE), Priority (P0–P3), Size (XS–XL), Estimate (días) y Sprint (2 semanas).
- La rama base es `develop`; `main` se actualiza desde `develop` por PR.
- Ramas con formato `<nro-issue>-<titulo>` en minúsculas desde `develop`, creadas con **Create a branch** desde la issue por la persona asignada. Los PR van a `develop` y usan `Closes #<nro>` para vincular la issue.
- `.github/workflows/auto-move-issues.yml` mueve el Status solo: issue abierta → BACKLOG, asignada → TO-DO (si no tiene bloqueos abiertos), desasignada → BACKLOG, rama creada → IN PROGRESS, PR abierto o re-review → CODE REVIEW (`needs-qa`), aprobación de QA → QA STAGING (`qa-approved`), cambios pedidos → IN PROGRESS (`qa-rejected`), PR mergeado a `develop` → DONE. Un barrido en días hábiles concilia lo que GitHub no disparó. Para correcciones manuales usar **Run workflow** (con `dry_run`), no mover tarjetas a mano.
- Configuración: secret `GH_PROJECT_TOKEN` (PAT classic con scope `project`) y variables `PROJECT_OWNER`, `PROJECT_NUMBER`, `QA_GITHUB_USERS`, `MAINTAINERS` y `BRANCH_GUARD` (`avisar` o `borrar`).
- Etiquetas: área (`Backend`, `Frontend`) + tipo (`seguridad`, `bug`, `funcionalidad`, `deuda técnica`, `diseño`, `accesibilidad`, `performance`, `testing`, `contenido`, `documentación`, `infra`). Milestones por fase (F1–F6, Mejoras P3).
- No commitear `.env` ni editar lockfiles a mano.
