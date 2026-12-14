# Análisis integral de Folkode WebApp

Fecha: 14/12/2026 · Rama analizada: `main` (último commit `0388998`, merge del PR #210)

Alcance: análisis sin cambios de código. Se revisó el código de `frontend/` y `backend/`, se probaron los endpoints del backend local (`localhost:4000`), se recorrió la landing en el navegador en desktop (1440×900) y mobile (375×812) y se corrieron lint, typecheck, tests y `npm audit`. El panel admin se revisó por código y solo se vio la pantalla de login (no inicié sesión).

---

## 1. Resumen ejecutivo

1. **Hay dos problemas que conviene resolver ya (P0).** El endpoint `GET /api/stats` responde sin autenticación y expone ingresos, egresos y las últimas 5 transacciones con su descripción. Además, el formulario de contacto de la landing no guarda nada: la ruta `/api/contact` del front valida y devuelve "enviado" sin persistir ni avisar a nadie, y si la red falla el formulario igual muestra "¡Mensaje enviado!". Hoy se pierden todas las consultas de clientes potenciales.
2. **El backend está a mitad de camino.** Solo existe CRUD de proyectos (con validación zod), clientes y transacciones (sin validación). No hay endpoints públicos para la landing, ni para mensajes de contacto, testimonios, equipo o usuarios, aunque los modelos existen en Prisma. Todo vive en un `server.js` de 728 líneas.
3. **La landing se ve "hecha con IA" por patrones concretos, no por el contenido.** Los patrones son: badge con ícono de destellos, título con gradiente de texto, manchas de blur de fondo, glassmorphism en todas las tarjetas, eyebrows en mayúsculas de 10px con tracking exagerado, bordes de 3rem o 4rem, tarjetas que flotan al pasar el mouse y frases genéricas ("líneas de código perfectas", "productos digitales de alto rendimiento"). La historia real (Fol + Kode, la Cruz Pampa, la reunión fundacional del 21/07) es lo más valioso y está enterrada a mitad de página.
4. **La deuda de CSS explica gran parte de la inconsistencia visual.** `globals.css` tiene un reset `* { margin:0; padding:0 }` fuera de las capas de Tailwind 4, que le gana a todas las utilidades de espaciado. Por eso hay **493 clases con `!important`** (`!p-6`, `!mt-2`...), 18 `style={{}}` inline y bloques `<style jsx>` por sección.
5. **La página es muy larga y pesada.** Mide 14.452px en desktop y **26.033px en mobile** (unas 32 pantallas). Pesa unos 4,3 MB en la primera carga, y en `public/` hay 45 MB de imágenes, con PNG de hasta 5 MB.
6. **Dependencias:** hay 27 vulnerabilidades en el frontend (6 críticas, entre ellas `next`, `next-auth`/`@auth/core` y `swiper`) y 10 en el backend (1 crítica). Varias vienen de dependencias que el frontend ni usa (`prisma`, `@prisma/*`, `better-sqlite3`, `pg`, `@auth/prisma-adapter`, `bcryptjs`, `date-fns`).

---

## 2. Hallazgos verificados

### 2.1 Backend

| # | Hallazgo | Evidencia |
|---|---|---|
| B1 | `GET /api/stats` sin `authMiddleware`. Devuelve totales financieros, transacciones recientes (monto, descripción, cliente, proyecto) y proyectos recientes. | `backend/server.js:76`. Probado: `curl localhost:4000/api/stats` da 200 sin token. |
| B2 | No existe `POST /api/contact` ni ningún CRUD de `ContactMessage`, aunque el dashboard cuenta `pendingMessages` y enlaza a `/admin/mensajes` (404). | `server.js`, `frontend/src/app/admin/page.tsx:141,305` |
| B3 | Login sin validación de tipos ni rate limiting. Con `{"email":{...}}` responde 500. Tampoco hay límite de intentos (fuerza bruta). | Probado: POST con email objeto da 500. |
| B4 | Clientes y transacciones sin schemas zod. `amount` pasa por `parseFloat` sin chequear (`NaN`), `type` no se valida contra el enum, `date` puede ser inválida y `GET/PUT/DELETE /api/transactions/:id` no valida el parámetro. | `server.js:479-700` |
| B5 | Manejo de errores inconsistente. Proyectos usa `AppError` + `errorHandler`, mientras que clientes y transacciones devuelven `res.status(500).json({error})` a mano. `PUT` de un id inexistente da 500 en lugar de 404, y borrar un cliente con proyectos o transacciones da 500 por la FK. | `server.js:520-560` |
| B6 | Roles: todo exige `requireRole("ADMIN")`. El rol `EDITOR` puede entrar a `/admin` (el proxy solo bloquea a `VIEWER`) pero recibe 403 en todo. `requireRole` acepta un solo rol. | `middlewares/roleMiddleware.js`, `frontend/src/lib/auth/auth.config.ts` |
| B7 | Seguridad HTTP: `cors()` abierto a `*`, `X-Powered-By: Express`, sin `helmet` y sin límite de tamaño explícito en `express.json()`. | Probado con `curl -I`. |
| B8 | JWT de 7 días sin refresh ni revocación, mientras la sesión de NextAuth dura 30 días por defecto. Pasados los 7 días el admin sigue "logueado" pero todas las llamadas dan 401. | `server.js:61`, `auth.ts` |
| B9 | Dos `new PrismaClient()` (en `server.js` y en `authMiddleware.js`), y `authMiddleware` hace una consulta a la DB por request. | |
| B10 | Prisma desalineado: `@prisma/client` 6.19 + `prisma` 6.19 pero `@prisma/adapter-pg` 7.4 (no se usa). `prisma.config.ts` apunta el seed a `prisma/seed.ts`, que no existe (el seed está en `backend/seed.ts`). | `package.json`, `prisma.config.ts` |
| B11 | Modelo de datos: dinero en `Float` (`Transaction.amount`), debería ser `Decimal`. `technologies` e `images` guardan JSON como `String`, cuando Postgres permite `Json`/`String[]`. Faltan índices en `Transaction(date)`, `Project(status)` y en las FK. `Testimonial` no está expuesto. `TeamMember` existe pero el equipo está hardcodeado. | `prisma/schema.prisma` |
| B12 | El seed tiene la contraseña del admin en texto plano dentro del repo. Hay que confirmar que en producción sea otra. | `backend/seed.ts:16` |
| B13 | Tests: el único test backend es `1 + 2 = 3`. `jest.config.cjs` usa ts-jest sobre un backend ESM en JS, así que no hay infraestructura real para testear rutas. | `backend/basic.test.ts` |
| B14 | `server.js` monolítico (728 líneas): rutas, lógica y acceso a datos mezclados. Los comentarios "Ejemplo de endpoint" siguen en código productivo. | |

### 2.2 Integración frontend ↔ backend

| # | Hallazgo | Evidencia |
|---|---|---|
| F1 | `fetchApi` lee `data.message`, pero el backend responde `{ error, code, details }`, así que el admin nunca muestra el mensaje real del error ni los errores de validación por campo. | `frontend/src/services/api.ts:41` |
| F2 | URL por defecto de la API distinta en cada archivo: `5000` (`api.ts`), `4000` (`auth.ts`, `admin/page.tsx`) y `3001` (rutas `app/api/*`). | |
| F3 | Rutas `app/api/{projects,clients,transactions}` del front: duplican el backend (lo prohíbe `CLAUDE.md`), no reenvían el token, así que siempre darían 401, y nadie las usa. Hay que borrarlas. | `frontend/src/app/api/` |
| F4 | `app/api/contact/route.ts` simula el envío (ver P0). `Contact.tsx` en el `catch` muestra "success". | `Contact.tsx:45-49` |
| F5 | Finanzas filtra por `search` y `type` **en memoria** después de traer *todas* las transacciones. Pide `/api/projects?select=id,title`, pero el backend ignora `select` y pagina a 10, así que el selector de proyectos solo muestra 10. | `admin/finanzas/page.tsx:28-36,90-101` |
| F6 | Dashboard llama `/api/stats` sin token (funciona solo porque B1 existe). Al cerrar B1 hay que pasar el token. | `admin/page.tsx:18` |
| F7 | El token viaja en `session.accessToken` con un `@ts-expect-error`, y cada página repite `(session as {accessToken?})`. Falta tiparlo bien en `next-auth.d.ts` y centralizar un `getToken()`. | |
| F8 | La landing no consume la API: proyectos (598 líneas), equipo, testimonios y servicios están hardcodeados en los componentes. En el admin se cargan proyectos que no se ven en la web. Un proyecto usa la categoría `SISTEMA_GESTION`, que no existe en el enum. | `components/sections/Projects.tsx:59` |
| F9 | Tipos duplicados en `src/lib/db/types.ts` y `src/types/index.ts`. | |

### 2.3 UI/UX de la landing

**Patrones que hacen que parezca generada con IA** (con dónde están):

- Badge "SOFTWARE FACTORY • HECHO EN ARGENTINA" con ícono `Sparkles`, en `Hero.tsx:29`.
- Título con `bg-gradient-to-r ... bg-clip-text text-transparent` + `text-glow`, en Hero, Contact y Services.
- Manchas de color con `blur-[120px]`/`blur-[150px]` y `animate-pulse` de fondo, más un `mesh-gradient` fijo en el `body`.
- `.glass` (backdrop-blur) en casi todas las tarjetas, con `rounded-[3rem]`/`rounded-[4rem]`.
- Eyebrows `text-[10px] tracking-[0.5em] uppercase` antes de cada título (en mobile hay 21 textos de menos de 12px).
- Tarjetas con `hover:-translate-y-4` + sombra enorme. En Services la tarjeta se expande al pasar el mouse (`onMouseEnter`), lo que no funciona con touch ni con teclado.
- Copy genérico: "Donde las ideas se convierten en líneas de código perfectas", "Soluciones integrales para cada necesidad", "Expertos en transformar ideas complejas en productos digitales de alto rendimiento".
- Tres CTAs equivalentes en el hero (Emprendedor / Empresa / Pyme) que abren **tres WhatsApp distintos**, y un cuarto número en Contacto. No queda claro cuál es la acción principal.

**Otros problemas medidos:**

- Altura de página de 14.452px en desktop y 26.033px en mobile. Proyectos ocupa 3.519px en desktop.
- Jerarquía de títulos rota: el `h2` es el eyebrow chico, el título visible es `h3` y las tarjetas usan `h5`/`h6` saltando niveles.
- Mobile: 37 enlaces o botones con área táctil menor a 44px, y el badge del hero se superpone con el logo del navbar.
- No hay soporte de `prefers-reduced-motion` (no hay ninguna regla en el CSS) y hay 36 animaciones `whileInView`/`animate`. Al hacer scroll rápido se ven pantallas negras mientras las secciones aparecen.
- Se cargan 3 familias de Google Fonts (Inter, Montserrat, Plus Jakarta Sans) y solo se usa Plus Jakarta, que además se referencia por nombre literal en `--font-sans` en lugar de la variable de `next/font`.
- Faltan archivos referenciados en metadata: `/og-image.webp` y `/apple-touch-icon.png`, así que los previews al compartir en redes salen rotos.
- Hay 4 verdes de marca distintos en el código (`#86A869`, `#a3b18a`, `#a6c48a`, `#9BC277`) y 2 azules (`#003d5b`, `#3383B7`). Las variables de `globals.css` no se usan de forma consistente.
- Dos librerías de íconos (`lucide-react` en la landing, `react-icons` en admin, navbar y footer).
- Imágenes: `heroo_image.webp` 5,1 MB, capturas de proyectos en PNG de 1–2 MB. Swiper carga CSS y JS completos para un carrusel.
- `public/service-worker.js` vacío "para evitar un 404". Algo lo está pidiendo, conviene ver qué y sacarlo.
- Testimonios: dos usan avatar genérico. Conviene confirmar que todos sean reales y autorizados, porque un testimonio que parece inventado resta más confianza que no tener ninguno.

### 2.4 UI/UX del admin (por código)

- Finanzas usa tema claro (`bg-white`, `text-gray-900`) dentro de un admin oscuro, lo que rompe la paleta unificada de los PRs #209 y #210. El dashboard todavía usa `text-gray-500` para labels (va contra la regla de contraste de `CLAUDE.md`).
- `/admin/mensajes` está enlazado dos veces y no existe.
- "Recordar usuario" en el login es un checkbox que no hace nada.
- Formularios de proyecto: `nuevo/page.tsx` (830 líneas) y `editar/page.tsx` (656 líneas) duplican casi todo. No usan react-hook-form + zod (que ya está instalado y se usa en Contact). Las imágenes se cargan pegando URLs, sin upload.
- Hay `error.tsx`/`loading.tsx` solo en proyectos. Clientes y finanzas no tienen estados de carga ni de error.
- No hay confirmación accesible consistente (cada `Delete*Button` implementa la suya), ni toasts de éxito o error.

### 2.5 Calidad, tooling y CI

- `npm run lint`: 0 errores y 10 warnings (2 de a11y en el combobox de tecnologías).
- `tsc --noEmit`: 1 error (`toBeInTheDocument` sin tipos de jest-dom).
- Tests: 1 placeholder por paquete, así que el CI "pasa" sin cubrir nada.
- CI: el job del frontend instala el backend y genera Prisma (resto de cuando el front usaba Prisma). Usa Node 20 mientras que localmente se usa 22. No corre typecheck.
- Scripts `db:*` del `package.json` del frontend apuntan a Prisma, que el front ya no usa. El `package.json` raíz instala Tailwind sin motivo.
- README desactualizado (dice "Backend: Next.js API Routes, Server Actions").
- `.claude/skills/ui-ux-pro-max/` ya está en el repo sin trackear (con `__pycache__`). No la usé. Decidí si se versiona o se agrega a `.gitignore`.

---

## 3. Dirección propuesta para que la UI no parezca hecha con IA

La idea es apoyarse en lo que es propio de Folkode y sacar lo que es plantilla.

1. **Identidad antes que efectos.** Usar la Cruz Pampa y la textura de guarda (ya existe `fondo-triangulos.png`) como sistema gráfico: separadores, patrones sutiles, marcos de imagen. Eliminar blobs, glass y gradientes de texto.
2. **Paleta reducida y real:** un verde Folkode, un azul petróleo, un neutro cálido y negro. Tokens únicos en `@theme` de Tailwind 4, sin hex sueltos.
3. **Tipografía con carácter:** una display con personalidad para títulos y una sans neutra para texto, con escala fija. Nada de `text-[100px]` ni `tracking-[0.5em]`.
4. **Copy concreto y en voz propia:** números reales (proyectos entregados, años, clientes), nombres de proyectos y frases del equipo. Sacar los superlativos vacíos.
5. **Prueba social real:** casos de estudio con problema → solución → resultado, en lugar de un carrusel de capturas.
6. **Una sola acción principal:** "Contanos tu proyecto", que lleve a un formulario que funcione. WhatsApp queda como secundario con un único número.
7. **Movimiento con propósito:** una o dos transiciones de entrada, respetando `prefers-reduced-motion`, y nada que oculte contenido hasta que llegue el scroll.
8. **Nueva arquitectura de la home** (objetivo: menos de 7.000px en desktop y de 12.000px en mobile): Hero → Qué hacemos (servicios compactos) → Casos destacados (3) → Cómo trabajamos → Equipo (compacto) → Historia/identidad (resumida, con link a `/nosotros`) → Contacto. Proyectos completos van en `/proyectos` y la historia completa en `/nosotros`.

Sobre las herramientas mencionadas (UI UX Pro Max, el prompt de 21st.dev y `motion-ai`): sirven como referencia para explorar componentes, pero aplicadas tal cual tienden a reproducir justo los patrones de arriba. Recomiendo definir primero el sistema visual propio (issue U1) y usarlas después solo para estructura y accesibilidad. No instalé ni ejecuté ninguna.

---

## 4. Issues propuestas (priorizadas)

Tamaño: **S** (≤ medio día), **M** (1–2 días), **L** (3–5 días), **XL** (más de una semana).

### P0 — Urgente (seguridad o pérdida de negocio)

**#A1 · Proteger `GET /api/stats` con autenticación** · S · backend
Agregar `authMiddleware` + `requireRole("ADMIN","EDITOR")` a `/api/stats` y enviar el token desde `admin/page.tsx` y `admin/finanzas/page.tsx`.
- [ ] `curl /api/stats` sin token responde 401 con el formato `{error, code, status}`.
- [ ] El dashboard y finanzas siguen mostrando los datos logueado.
- [ ] Test con supertest que cubre 401 y 200.

**#A2 · Formulario de contacto funcional (persistir y notificar)** · M · backend + frontend
Crear `POST /api/contact` público en el backend (schema zod, rate limit por IP y honeypot anti-spam), que guarde un `ContactMessage` y opcionalmente notifique por email. Borrar `frontend/src/app/api/contact`. En `Contact.tsx`, llamar al backend vía service y mostrar error real si falla (nunca "éxito" en el `catch`).
- [ ] Un envío válido crea un registro en `ContactMessage` con estado `PENDING`.
- [ ] Si la red falla o el backend responde con error, el usuario ve un mensaje de error y el formulario conserva lo escrito.
- [ ] Más de N envíos por minuto desde la misma IP dan 429.
- [ ] Los campos `phone` y `company` del modelo están disponibles en el formulario (opcionales).

### P1 — Terminar el backend y la base técnica

**#A3 · Validación zod para clientes, transacciones y login** · M · backend
Crear `validations/client.validation.js`, `transaction.validation.js` y `auth.validation.js` (email, tipos, `amount` positivo, `type` en enum, fecha válida, `id` en params).
- [ ] Todo endpoint con body o params usa `validate(...)`.
- [ ] Un body inválido da 400 `VALIDATION_ERROR` con `details` por campo.
- [ ] El login con tipos incorrectos da 400, no 500.

**#A4 · Errores uniformes y 404/409 correctos** · S · backend
Migrar clientes y transacciones a `next(new AppError(...))`. Mapear errores de Prisma (`P2025` a 404, `P2002` a 409, `P2003` a 409 "tiene registros asociados").
- [ ] `PUT/DELETE` de un id inexistente da 404.
- [ ] Borrar un cliente con proyectos da 409 con un mensaje claro.
- [ ] En producción `errorHandler` no loguea stack ni detalles internos.

**#A5 · Modularizar `server.js` en rutas, controladores y servicios** · M · backend
Estructura `src/{routes,controllers,services,validations,middlewares,lib/prisma.js}` con un único `PrismaClient` y `app.js` separado de `server.js` (para poder testear con supertest).
- [ ] `server.js` < 30 líneas.
- [ ] Una sola instancia de Prisma.
- [ ] Sin cambios de contrato en la API (los tests de A1 a A4 siguen pasando).

**#A6 · Endurecimiento HTTP y rate limit de login** · S · backend
`helmet`, CORS con lista blanca desde env (`CORS_ORIGINS`), `app.disable('x-powered-by')`, `express.json({limit})`, `express-rate-limit` en `/api/auth/login` y `/api/contact`.
- [ ] Un origen no permitido es rechazado por CORS.
- [ ] El sexto intento de login fallido en 15 min da 429.
- [ ] Headers de seguridad presentes.

**#A7 · Permisos por rol (ADMIN / EDITOR / VIEWER)** · M · backend + frontend
`requireRole(...roles)` que acepte varios roles. Definir una matriz: EDITOR gestiona proyectos, testimonios y equipo, mientras que finanzas, clientes y usuarios quedan solo para ADMIN. El admin oculta las secciones que el rol no puede usar.
- [ ] Matriz documentada en el README.
- [ ] Un EDITOR no ve "Finanzas" en el menú y recibe 403 si llama al endpoint.
- [ ] Tests por rol.

**#A8 · Sesión coherente entre NextAuth y JWT del backend** · S · frontend + backend
Igualar `session.maxAge` de NextAuth a la expiración del JWT (o implementar refresh). Ante un 401 del backend, cerrar sesión y redirigir a login. Tipar `accessToken` en `next-auth.d.ts` y crear un helper `getAccessToken()`.
- [ ] Con el token vencido, el usuario va a `/admin/login` con un aviso.
- [ ] No quedan `@ts-expect-error` ni casts `(session as {accessToken})`.

**#A9 · Endpoints públicos para la landing** · M · backend
`GET /api/public/projects` (solo campos públicos, `featured`, por `slug`), `GET /api/public/testimonials`, `GET /api/public/team`. Sin datos de clientes ni de finanzas.
- [ ] Responden sin auth y con cache headers.
- [ ] No exponen `transactions`, `notes`, emails ni teléfonos.

**#A10 · CRUD de mensajes, testimonios y equipo (backend + admin)** · L · backend + frontend
Endpoints y pantallas `/admin/mensajes` (listado, cambio de estado, archivar), `/admin/testimonios` y `/admin/equipo`.
- [ ] El link "Mensajes" del dashboard funciona y el contador coincide con `PENDING`.
- [ ] Testimonios y equipo editables desde el admin y visibles en la landing (con A9 + U5).

**#A11 · Corregir `fetchApi`, unificar `API_URL` y borrar rutas proxy del front** · S · frontend
Leer `error`/`details` del backend, lanzar un `ApiError` tipado con `status` y `details`, y usar una sola constante `API_URL` en `services/api.ts` sin fallbacks distintos. Borrar `src/app/api/{projects,clients,transactions,contact}`.
- [ ] Los formularios del admin muestran el error real y los errores por campo.
- [ ] `grep -r "localhost:3001\|localhost:5000" src` no da resultados.
- [ ] Solo queda `app/api/auth`.

**#A12 · Filtros y paginación de transacciones en el backend** · S · backend + frontend
Soportar `type`, `search`, `from`/`to`, `page`/`limit` en `GET /api/transactions` y un endpoint liviano `GET /api/projects/options` (id, title) sin paginar.
- [ ] Finanzas no filtra en memoria.
- [ ] El selector de proyectos muestra todos los proyectos.

**#A13 · Saneamiento del modelo de datos** · M · backend
Migración: `amount` a `Decimal(12,2)`, `technologies` a `String[]` o `Json`, `images` a `Json`, índices en FK, `Transaction.date` y `Project.status`. Arreglar la ruta del seed en `prisma.config.ts` y sacar la contraseña del seed (leerla de env).
- [ ] Migración creada con `prisma migrate dev` y probada sobre una copia de los datos.
- [ ] Los totales de finanzas no tienen errores de redondeo.
- [ ] El seed falla si no se define `SEED_ADMIN_PASSWORD`.

**#A14 · Actualizar dependencias vulnerables y limpiar las no usadas** · M · ambos
Frontend: quitar `prisma`, `@prisma/*`, `@auth/prisma-adapter`, `better-sqlite3`, `pg`, `bcryptjs`, `date-fns` y los scripts `db:*`. Subir `next` a la última 16.x estable (hoy 16.5.1), `next-auth` a la última beta 5 y `swiper` (o reemplazarlo, ver U4). Backend: alinear `prisma`/`@prisma/client` en una misma versión, quitar `@prisma/adapter-pg` si no se usa y actualizar `express` 4.x (o evaluar Express 5 en un issue aparte).
- [ ] `npm audit --omit=dev` sin críticas ni altas en ambos paquetes (o justificadas).
- [ ] Lint, build y tests en verde.

**#A15 · Tests reales y CI útil** · L · ambos
Backend: Jest en modo ESM (o Vitest) + supertest con una DB de test, cubriendo auth, permisos y validación de cada recurso. Frontend: tests de `fetchApi`, del formulario de contacto y de los formularios de admin. CI: quitar del job del frontend el paso que instala el backend y genera Prisma, agregar `tsc --noEmit` y usar Node 22.
- [ ] Cobertura mínima del 60% en el backend.
- [ ] El CI falla si un endpoint protegido queda sin auth (test de "todas las rutas /api salvo las públicas devuelven 401 sin token").

### P2 — Rediseño de la UI/UX

**#U1 · Sistema visual propio (tokens + guía)** · M · diseño + frontend
Definir paleta (máx. 2 colores de marca + neutros), tipografías (1 display + 1 texto), escala tipográfica y de espaciado, radios (máx. 3) y sombras en `@theme` de Tailwind 4. Documentarlo en `docs/diseno/sistema-visual.md`.
- [ ] Cero hex sueltos en componentes nuevos.
- [ ] Contraste AA verificado para cada combinación de texto y fondo.

**#U2 · Arreglar la base CSS (reset dentro de `@layer base`) y eliminar `!important`** · M · frontend
Mover el reset y los estilos de `h1–h6`, `p` y `a` de `globals.css` a `@layer base` (documentado así en Tailwind 4). Después quitar progresivamente los `!` de las clases y los `<style jsx>`.
- [ ] `grep -c '!\(p\|m\|w\|h\)' src` baja de 493 a menos de 20.
- [ ] Sin `<style jsx>` en las secciones.
- [ ] La UI se ve igual o mejor en desktop y mobile (capturas antes y después en el PR).

**#U3 · Rediseño del Hero y de la arquitectura de la home** · L · diseño + frontend
Nuevo hero con propuesta de valor concreta, un CTA principal ("Contanos tu proyecto") y uno secundario (ver casos). Sin blobs, glass ni gradientes de texto. Reordenar las secciones según el punto 3.8 y llevar la historia completa a `/nosotros`.
- [ ] Altura de la home de menos de 7.000px en desktop y de 12.000px en mobile.
- [ ] Un solo número de WhatsApp en todo el sitio.
- [ ] Jerarquía `h1` → `h2` → `h3` correcta.

**#U4 · Casos de estudio: página `/proyectos` y `/proyectos/[slug]`** · L · frontend
Reemplazar la grilla y el carrusel de 3.500px por 3 casos destacados en la home y un listado con filtros en `/proyectos`. Cada caso con contexto, solución, stack y resultado. Datos desde A9. Evaluar quitar Swiper.
- [ ] Páginas con metadata y OG propios.
- [ ] Imágenes optimizadas (AVIF/WebP, máx. 300 KB cada una).

**#U5 · Landing alimentada por la API** · M · frontend
Proyectos, testimonios y equipo vienen de los endpoints públicos (A9) con ISR o `revalidate`. Borrar los arrays hardcodeados.
- [ ] Cargar un proyecto `featured` en el admin lo muestra en la home tras el revalidate.

**#U6 · Reescritura de copy** · M · contenido
Reescribir los textos de todas las secciones en voz propia, con datos reales. Revisar y confirmar los testimonios.
- [ ] Sin frases genéricas de la lista de 2.3.
- [ ] Cada testimonio con permiso del cliente.

**#U7 · Accesibilidad y movimiento** · M · frontend
`prefers-reduced-motion` (con `MotionConfig reducedMotion="user"` o equivalente), áreas táctiles de 44px como mínimo, textos de 12px como mínimo, Services sin depender del hover (botón con `aria-expanded`), foco visible y skip-link.
- [ ] Lighthouse Accessibility ≥ 95 en mobile.
- [ ] Con reduced motion activado no hay animaciones de entrada.

**#U8 · Performance y assets** · M · frontend
Convertir y redimensionar `public/` (de 45 MB a menos de 10 MB), borrar imágenes sin uso, cargar una sola fuente, `priority` solo en la imagen LCP, quitar `service-worker.js` vacío y su origen, agregar `og-image` y `apple-touch-icon`.
- [ ] Primera carga en mobile de menos de 1,5 MB.
- [ ] LCP < 2,5 s en Lighthouse mobile.
- [ ] Preview correcto al compartir el link.

**#U9 · Admin: paleta unificada, finanzas en tema oscuro y componentes compartidos** · L · frontend
Crear `components/admin/{DataTable, FormField, ConfirmDialog, Toast, EmptyState, PageHeader}`. Pasar finanzas al tema del admin. Agregar `loading.tsx`/`error.tsx` en clientes y finanzas. Una sola librería de íconos.
- [ ] Ninguna página del admin usa `bg-white`/`text-gray-900`.
- [ ] Borrar algo siempre pasa por el mismo `ConfirmDialog` accesible.

**#U10 · Formulario de proyecto unificado con react-hook-form + zod** · M · frontend
Un solo `ProjectForm` para crear y editar (hoy 830 + 656 líneas duplicadas), con schema compartido, errores por campo desde el backend (A11) y combobox de tecnologías accesible.
- [ ] `nuevo` y `editar` usan el mismo componente.
- [ ] Sin warnings de a11y en lint.

### P3 — Mejoras y mantenimiento

**#M1 · Upload de imágenes (proyectos, equipo, avatares)** · L · backend + frontend
Subida a almacenamiento externo (Cloudinary, S3 o Vercel Blob) en lugar de pegar URLs. Incluye validación de tipo y tamaño.

**#M2 · Gestión de usuarios del admin** · M · backend + frontend
CRUD de usuarios (solo ADMIN), cambio de contraseña e invitación.

**#M3 · "Recordar usuario" real o quitarlo** · S · frontend

**#M4 · Reportes de finanzas** · M · backend + frontend
Totales por mes, por cliente y por proyecto, con export CSV.

**#M5 · Limpieza del repo y documentación** · S · ambos
README actualizado, quitar `package.json` raíz si no hace falta, decidir sobre `.claude/skills/` (versionar o ignorar), unificar tipos (`lib/db/types.ts` + `types/index.ts`), arreglar el error de tsc de jest-dom.

**#M6 · Observabilidad** · S · backend
Logger estructurado (pino), request id y `/api/health` que verifique la DB.

**#M7 · SEO técnico** · S · frontend
`sitemap.ts`, `robots.ts`, JSON-LD de Organization y metadata por página.

---

## 5. Orden sugerido

1. **Semana 1 (seguridad y leads):** A1, A2, A11, A6, A3, A4.
2. **Semana 2 (backend sólido):** A5, A7, A8, A14, inicio de A15.
3. **Semanas 3–4 (backend completo):** A9, A10, A12, A13, y A15 completo.
4. **En paralelo desde la semana 2 (diseño):** U1 y U6 (definición, sin código), y U2 (base CSS).
5. **Semanas 4–6 (rediseño):** U3, U4, U5, U7, U8, y luego U9 y U10 en el admin.
6. **Después:** P3.

U2 conviene hacerlo antes que cualquier rediseño: con el reset actual, cada componente nuevo vuelve a necesitar `!important`.
