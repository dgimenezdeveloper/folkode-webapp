# Changelog

## [Unreleased]

### Security

- Matriz de permisos por rol (`ADMIN`, `EDITOR`, `VIEWER`) en backend y panel de administración: `/api/projects` habilita `EDITOR` en `GET`, `POST` y `PUT` (omitiendo `transactions`, limitando `client` a `id`, `name` y `company`, ignorando `clientId` en `POST` y preservando el existente en `PUT`) mientras `DELETE /api/projects/:id`, `/api/clients/*`, `/api/transactions/*` y `GET /api/stats` quedan solo para `ADMIN`; el proxy, menú lateral, acciones rápidas y vistas de `/admin/proyectos` redirigen a `EDITOR` a `/admin/proyectos` (política de lista blanca), ocultan clientes, finanzas, mensajes, configuración y borrado de proyectos, y mantienen el bloqueo a `VIEWER`, con matriz documentada en `README.md` y `backend/README.md` (#222, #133).
- Endurecimiento HTTP del backend con `helmet`, CORS limitado a los orígenes de `CORS_ORIGINS` y límite de intentos de login: 5 credenciales rechazadas cada 15 minutos por IP y email, con aviso en la pantalla de ingreso. `override` de `mysql2` (GHSA-f763-mv98-7rv9) (#216).
- Backend: `prisma` y `@prisma/client` pasan a 7.10 con `@prisma/adapter-pg` y `override` de `effect` (3.22.6); `npm audit --omit=dev` queda en 0 vulnerabilidades (antes 4 altas en la CLI de Prisma). La URL de la base sale de `schema.prisma` y vive en `prisma.config.ts`; `src/lib/prisma.js` y `seed.ts` crean el cliente con el adapter de Postgres (#276).
- Backend: `tsx` actualizado (esbuild 0.28.2) y `overrides` de `glob` y `minimatch` para las herramientas de prueba (Jest, cobertura); `npm audit` baja de 23 a 4 alertas, todas de Prisma, que quedan para #276 (#290).
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).
- `GET /api/stats` exige sesión de administrador (#218, #212).
- Frontend: finanzas pide sus datos con `cache: 'no-store'` explícito y el backend admite varios roles en `requireRole`, sin ampliar quién ve las estadísticas (#212).
- Backend: `express` 4.22.3 y dependencias transitivas sin vulnerabilidades críticas; lockfile de la raíz sin alertas (#221).
- Frontend: se eliminaron dependencias no utilizadas y fuentes de vulnerabilidades (`prisma`, `@prisma/*`, `@auth/prisma-adapter`, `better-sqlite3`, `pg`, `bcryptjs`, `date-fns`, `swiper`); actualización de `next` y `eslint-config-next` a `16.5.1`, `next-auth` a `5.0.0-beta.32` y `zod` a `^4.6.6` (#220). Se fija `source-map-js` en `^1.2.2` con `overrides` (GHSA-68fv-2mgg-jv7q) y el aviso de error de los formularios del admin pasa a enfocarse desde el propio componente, sin leer referencias durante el render.
- Frontend: el proxy vuelve a ver el rol de la sesión y saca del admin a las cuentas `VIEWER` (#220).
- Frontend: se quita `tsx`, `.env.example` trae `NEXT_PUBLIC_API_URL` y `AUTH_SECRET`, y `next dev` ya no crea archivos para agentes (#220).

### Changed
- Rendimiento y assets: `public/` pasa de 45 a menos de 8 MB (capturas en WebP, fotos aligeradas y sueltos sin uso borrados), se agrega el `apple-touch-icon`, se genera el favicon que estaba vacío, se quita el `service-worker.js`, y solo la imagen LCP se carga con prioridad y solo se precarga la fuente de los titulares (#237).

### Fixed

- Frontend: una cuenta `VIEWER` con sesión iniciada puede volver a `/admin/login` para ingresar con otro usuario; antes la rebotaba a `/` (#188).
- Frontend: la sesión del admin dura lo mismo que el token del backend y termina cuando este vence; ante un `401` se cierra la sesión y el login avisa que venció. Volver a ingresar desde una URL con `?error=` ya no muestra un error falso. `accessToken` queda tipado, con el helper `getAccessToken()`, y los listados de clientes avisan los errores de carga en vez de mostrarse vacíos (#219).
- Frontend: en `/admin/clientes` se leen el encabezado, el buscador y las iniciales (#219).
- Frontend: el buscador de `/admin/finanzas` ya no queda reducido a unas pocas letras en escritorio (#219).
- Frontend: después del login solo se redirige a rutas del panel; un `callbackUrl` hacia otro sitio ya no saca a quien ingresa de la aplicación (#160).
- Frontend: la pantalla de login (`/admin/login`) adopta los tokens del sistema visual (paleta oficial sin hex sueltos, tipografía `Montserrat` y `Plus Jakarta Sans`, logotipo actualizado, botón `btn-primary` con contraste AAA, foco visible y autofill oscuro en sus campos), sin la casilla «Recordar usuario», que no hacía nada (#244), y con pruebas unitarias (#160).
- Frontend: el panel y finanzas avisan cuando no pueden cargar los datos (antes mostraban $ 0 o «No hay transacciones»), el filtro por proyecto de finanzas trae hasta 100 y no 10, y su encabezado y sus filtros se leen (#212).
- Backend y frontend: respuestas de error uniformes `{ error, code, status, details? }` en toda la API (incluyendo rutas 404 `NOT_FOUND` y JSON malformado 400 `INVALID_JSON`); mapeo de Prisma (`P2025` → 404, `P2002` → 409, `P2003` → 409 distinguiendo borrados de referencias inexistentes) en clientes, transacciones, proyectos, auth y estadísticas; bloqueo al eliminar clientes con proyectos asociados (409 `CLIENT_HAS_PROJECTS`); sanitización de errores 500 en producción (`INTERNAL_ERROR`); los errores de Express usan `PAYLOAD_TOO_LARGE` y `BAD_REQUEST`, y una falla de la base al autenticar responde 500 y no 401 (#215, #132).
- Frontend: el formulario de creación de proyectos del admin usa los tokens del sistema visual (superficies, bordes, texto, radios y sombras; sin colores hexadecimales sueltos), títulos en Montserrat, etiquetas y textos de ayuda con contraste AA, botón principal y de cancelar con los estilos de marca (`btn-primary`/`btn-outline`) y `aria-label` en los botones y el enlace de solo ícono (#174).
- Relaciones entre entidades: el `onDelete` de cliente-proyectos, proyecto-transacciones, cliente-transacciones y cliente-testimonios queda explícito y comentado en el schema (sin cambios en la base ni migración) y se documenta en el README y en `docs/modelo-de-datos.md`; borrar un cliente con testimonios responde 409 `CLIENT_HAS_TESTIMONIALS` y no 500 (#185).
- Modelo de datos: `Transaction.amount` pasa a `Decimal(12,2)` (los totales de finanzas no pierden centavos; la API sigue devolviendo números y rechaza montos mayores a 9.999.999.999,99); `Project.technologies` y `ProjectSection`/`ProjectSubsection.images` pasan de JSON en texto a `String[]` (la API y el admin ya no usan `JSON.parse`/`JSON.stringify`, y `technologies` e `images` de sección se validan como arreglos de textos); índices en las claves foráneas, `Transaction.date` y `Project.status`. La migración conserva los datos existentes (#225).
- Backend: resolución de hallazgos [RV284-I1], [RV284-I2], [RV284-M1], [RV284-M2] y [RV284-M3]: lectura estricta de `req.validated.id`, migración de mensajes de error a Zod v4 en español, validación estricta de `amount`, y validación Zod de query params en clientes y finanzas; los controladores de clientes, transacciones y login responden con `AppError` y el formato uniforme (un `clientId` o `projectId` inexistente responde 400 `INVALID_REFERENCE` y no 500), y los textos de tipo incorrecto salen en español (#214).
- Backend: `prisma` y `@prisma/client` alineados en 6.19.3, sin `@prisma/adapter-pg`, y `npx prisma db seed` apunta a `seed.ts` (#221).
- Frontend: se quitaron `@prisma/adapter-pg` y los scripts de base de datos, que dependían de un `prisma/` que ya no está en el frontend (#221).
- Frontend: Montserrat y Plus Jakarta Sans se sirven desde el repo con `next/font/local` (el build ya no depende de Google Fonts) y se aplican de verdad: las variables de fuente pasan a `<html>`, donde `globals.css` las usa. Plus Jakarta Sans incluye la itálica real. Raíz de Turbopack alineada con la de Vercel (#281).
- Backend: el seed se puede correr varias veces sin errores ni duplicados; los datos de ejemplo usan `upsert` (proyectos por `slug`, el resto con ids fijos `seed-…`) y la lógica vive en `sembrar.ts`, con prueba (#277).
- El barrido del tablero pasa a TO-DO las issues con responsable y sin bloqueos que quedaron en BACKLOG, como las asignadas antes de que existiera el workflow (#184).
- Frontend: los formularios del admin (proyectos, clientes y finanzas) muestran el error real del backend y los errores por campo, sin `alert()`; `fetchApi` lanza un `ApiError` con `status`, `code` y `details`. Una sola `API_URL`, sin las rutas proxy de `src/app/api` (borrar un proyecto vuelve a funcionar) y el formulario de contacto llama al backend (#217).
- Frontend: se quitaron los 341 modificadores `!important` de las clases de Tailwind en el panel y las secciones públicas, que ya no hacen falta con los estilos base en `@layer base`; se declara además `margin: 0` en `h1-h6` y `p` en esa capa. Se borraron las minutas `RESPONSIVE_IMPROVEMENTS.md` y `RESPONSIVE_SUMMARY.md` de la raíz (#232).
- Frontend: el texto del detalle de un proyecto en el admin se lee sobre los fondos oscuros y las tecnologías se ven sobre la tarjeta blanca (#232).
- Frontend: textos legibles en el panel, la lista, los filtros y el error de proyectos; el rótulo del buscador ya no queda tapado y los enlaces y transacciones del detalle se ven sobre blanco (#232).

### Added

- Componentes base del panel administrativo: creación de `DataTable`, `FormField`, `ConfirmDialog`, `Toast` (con `ToastProvider` y hook `useToast`), `EmptyState` y `PageHeader` siguiendo el sistema visual de #231 y los criterios de accesibilidad WCAG AA (#239).
- Las tablas de clientes y finanzas pasan a `DataTable`, con los colores del tema oscuro, y las altas y ediciones del panel avisan el éxito con un toast (#239).
- Centralización de la confirmación de borrado en `ConfirmDialog` accesible (foco atrapado, tecla Escape y `role="alertdialog"`) con notificaciones toast en `DeleteProjectButton`, `DeleteClientButton` y `DeleteTransactionButton` (#239).
- Unificación total de la librería de íconos en el panel de administración a `lucide-react`, eliminando la convivencia de `react-icons` en el admin (#239).
- Endpoints públicos de solo lectura para la landing en `/api/public`: proyectos (listado con filtro `featured` y detalle por `slug`), testimonios y miembros de equipo activos ordenados, con cabeceras de caché HTTP y proyección estricta que no expone datos sensibles ni privados (sin transacciones, notas, emails ni teléfonos, y sin el cliente de cada proyecto) (#226).
- Backend: el seed cubre los casos de uso del admin (todos los estados y categorías, más de una página de proyectos, clientes que se pueden y no se pueden borrar, transacciones por proyecto, mensajes, imágenes y secciones) y crea usuarios `EDITOR` y `VIEWER` si se define `SEED_ROLES_PASSWORD`; los datos están documentados en `backend/README.md` (#188).
- Documentación técnica exhaustiva de los endpoints de Proyectos (`/api/projects`) en `backend/README.md`: especificación de autenticación JWT y roles RBAC, estructura uniforme de errores (`AppError`), enums de categoría y estado, listas de parámetros de consulta y campos del cuerpo, ejemplos completos de Request y Response JSON, y catálogo de códigos de estado HTTP (#134).
- Acciones rápidas del panel: foco visible, feedback en hover, foco y pulsado, bordes e íconos con contraste mínimo de 3:1 e íconos decorativos ocultos a lectores de pantalla; el bloque pasa a `components/admin/QuickActions` con pruebas (#125).
- SEO técnico del frontend: `sitemap.xml` y `robots.txt` generados (el admin y `/api` quedan bloqueados, y el admin sale con `X-Robots-Tag: noindex`), JSON-LD de `Organization` y `WebSite` en la home, y título, descripción, canonical y Open Graph propios en cada página pública; los títulos de `/nosotros` y `/proyectos` ya no repiten la marca. La URL del sitio sale de `NEXT_PUBLIC_SITE_URL` (por defecto `https://www.folkode.com.ar`) (#248).
- Observabilidad del backend: logger estructurado con pino (nivel por `LOG_LEVEL`), request id en cada log y en las respuestas de error (`requestId`, header `X-Request-Id`), y `/api/health` que verifica la base y responde 503 `DB_UNAVAILABLE` si falla (#247).
- Pruebas unitarias en el frontend para `fetchApi` (incluyendo errores `ApiError` con `details`), el formulario de contacto y el formulario de creación de proyectos del admin; corrección de tipos de `jest-dom` en `tsc --noEmit` (#230).
- Formulario de contacto funcional: `POST /api/contact` público valida con zod, guarda el mensaje en `ContactMessage` (estado `PENDING`), descarta los envíos de bots con un campo trampa y limita a 5 envíos por minuto por IP (`TRUST_PROXY`, entero no negativo, para leer la IP real detrás del proxy). El formulario suma teléfono y empresa, y muestra el error real conservando lo escrito (#213).
- Validación Zod para clientes, transacciones y login con respuestas uniformes de error (#214).
- Backend modularizado en rutas, controladores y servicios; carga del .env al iniciar (#218).
- Pruebas del backend sobre las rutas modularizadas, con Jest en modo ESM (#218).
- `/revisar-pr` corrige todos los hallazgos abiertos, también los de revisiones anteriores (#218).
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
- Imágenes Docker del backend y del frontend (Node 22, sin root, sin `.env`) y workflow de despliegue en la VPS vía GHCR, apagado hasta definir `DEPLOY_ENABLED` (#279).
- Documentación del modelo de datos (`docs/modelo-de-datos.md`) y prueba que detecta si el schema de Prisma se desalinea de los tipos del front y de las validaciones; la lista de clientes tipa sus proyectos con `title` (#184).
