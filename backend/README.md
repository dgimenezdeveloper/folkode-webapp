# Folkode Backend


## ⚙️ Setup inicial (todos los SO: Windows, Linux, macOS)

> **Importante:** La carpeta `prisma/generated/` **no está en el repositorio** porque los binarios de Prisma son específicos del sistema operativo. Cada desarrollador debe generarlos localmente.

### Pasos para levantar el backend

1. **Configura tus variables de entorno antes de instalar dependencias:**
   - Copia el archivo `.env.example` a `.env` en la carpeta `backend/` y edítalo con tus datos reales.
   ```bash
   cd backend
   cp .env.example .env
   # Edita .env con tus credenciales
   ```

2. **Instala dependencias** (esto también genera automáticamente el cliente Prisma):
   ```bash
   npm install
   ```
   > El script `postinstall` ejecuta `prisma generate` automáticamente. El cliente se genera para tu SO. Si no tienes `.env`, se usará una variable dummy solo para generación, pero no funcionará para migraciones ni uso real.
   > Con Prisma 7 la URL de la base ya no está en `schema.prisma`: la leen `prisma.config.ts` (CLI) y el adapter `@prisma/adapter-pg` (`src/lib/prisma.js` y `seed.ts`), ambos desde `DATABASE_URL`.

3. **Ejecutar migraciones:**
   ```bash
   npm run prisma:migrate
   ```

4. **Iniciar el servidor:**
   ```bash
   npm run dev
   ```

---

## Estructura
- `prisma/` — Esquema y migraciones de base de datos (ver [docs/modelo-de-datos.md](../docs/modelo-de-datos.md))
- `prisma.config.ts` — Configuración de Prisma
- `seed.ts` — Script de seed de base de datos (la lógica está en `sembrar.ts`; se puede correr varias veces)
- `server.js` — Carga el `.env` y levanta el servidor
- `src/` — API REST: `app.js`, `routes/`, `controllers/`, `services/`, `middlewares/`, `validations/`
- `tests/` — Pruebas (`npm test`)
- `package.json` — Dependencias y scripts

## Scripts útiles
| Script | Descripción |
|---|---|
| `npm install` | Instala dependencias **y genera el cliente Prisma** automáticamente |
| `npm run dev` | Inicia el servidor Express |
| `npm run setup` | Genera el cliente y ejecuta migraciones |
| `npm run prisma:migrate` | Ejecuta migraciones Prisma |
| `npm run prisma:generate` | Regenera el cliente Prisma manualmente |
| `npm run prisma:studio` | Abre Prisma Studio |
| `npm run seed` | Ejecuta el seed de la base de datos |

## Variables de entorno
- Crear `.env` dentro de `/backend` con la variable `DATABASE_URL`
- `CORS_ORIGINS`: orígenes del frontend que puede usar el navegador, separados por coma (por defecto `http://localhost:3000`). En producción hay que poner el dominio real: sin él se rechazan el formulario de contacto y las acciones del admin.
- `TRUST_PROXY`: cantidad de proxies delante del backend, para leer la IP real en los límites de envío.

## Despliegue
- Subir `/backend` como servicio independiente en Render (Node.js)
- Configurar variables de entorno en Render

---

# Folkode Backend API

- `/api/health` — Endpoint de salud

La API requiere autenticación para todas las operaciones sobre `/api/projects`.

### 📁 Proyectos (`src/routes/project.route.js`)
- **`GET /api/projects`**: Lista todos los proyectos. Soporta paginación (`?page=1&limit=10`) y filtros (`?status=COMPLETED&search=texto`). Requiere Bearer Token (Admin).
- **`GET /api/projects/:id`**: Obtiene el detalle de un proyecto, incluyendo sus secciones, subsecciones e imágenes ordenadas. Requiere Bearer Token (Admin).
- **`POST /api/projects`**: Crea un proyecto nuevo. Valida campos obligatorios y la unicidad del `slug`. Los campos `category` y `status` deben coincidir estrictamente con los Enums definidos en la base de datos. Requiere Bearer Token (Admin).
- **`PUT /api/projects/:id`**: Edita un proyecto existente. Reemplaza por completo el array de imágenes si se detectan cambios en la galería. Requiere Bearer Token (Admin).

### 👥 Clientes (`src/routes/client.route.js`)
- **`GET /api/clients`**: Devuelve una lista con todos los clientes activos. Ahora soporta búsqueda opcional por nombre, email o empresa (`?search=texto`). Requiere Bearer Token (Admin).
- **`GET /api/clients/:id`**: Obtiene el detalle de un cliente específico por su ID, relacionando también sus transacciones y proyectos asociados. Requiere Bearer Token (Admin).
- **`POST /api/clients`**: Crea un nuevo cliente. Valida que el nombre sea obligatorio. Requiere Bearer Token (Admin).
- **`PUT /api/clients/:id`**: Actualiza los datos de un cliente existente. Requiere Bearer Token (Admin).
- **`DELETE /api/clients/:id`**: Elimina un cliente por su ID de forma permenante. Requiere Bearer Token (Admin).

---

## Errores

Toda respuesta de error tiene la forma `{ "error", "code", "status", "requestId" }`. Las de validación suman `details`: una lista de `{ "field", "message" }`.

| Estado | `code` | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Los datos no cumplen el esquema |
| 400 | `INVALID_JSON` | El cuerpo no es un JSON válido |
| 400 | `INVALID_REFERENCE` | Transacción con un `clientId` o `projectId` inexistente |
| 400 | `BAD_REQUEST` | Petición mal formada (por ejemplo, la URL mal codificada) |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` | Falta la sesión, el token no sirve o las credenciales son incorrectas |
| 403 | `FORBIDDEN` | El rol no alcanza |
| 403 | `CORS_ERROR` | El origen no está en `CORS_ORIGINS` |
| 404 | `NOT_FOUND`, `CLIENT_NOT_FOUND`, `PROJECT_NOT_FOUND`, `TRANSACTION_NOT_FOUND` | La ruta o el registro no existe |
| 409 | `CLIENT_HAS_PROJECTS`, `CLIENT_HAS_TESTIMONIALS`, `PROJECT_SLUG_EXISTS` | Una regla impide la operación |
| 409 | `CONFLICT` | Registro repetido, o un proyecto que referencia algo inexistente |
| 413 | `PAYLOAD_TOO_LARGE` | El cuerpo supera el límite |
| 429 | `RATE_LIMIT` | Demasiados envíos del formulario de contacto, o 5 logins rechazados en 15 minutos para una IP y un email |
| 500 | `AUTH_CONFIG_ERROR`, `AUTH_ERROR`, `INTERNAL_ERROR`, `CONTACT_ERROR`, `STATS_FETCH_ERROR` | Falla del servidor |
| 500 | `CLIENT_*_ERROR`, `PROJECT_*_ERROR`, `TRANSACTION_*_ERROR` | Falla al listar, obtener, crear, actualizar o eliminar |
| 503 | `DB_UNAVAILABLE` | `/api/health` no llega a la base |

En producción, los errores 500 responden con el mensaje «Error interno del servidor».

---

## Integración con Frontend

En el proyecto **Frontend**, hemos preparado dos archivos vitales para poder consumir esta API sin repetir código en cada componente React:

1. **`src/services/api.ts`**: Un _wrapper_ de `fetch` llamado `fetchApi()`.
   - ¿Para qué sirve?: Es un embudo donde pasan TODAS las peticiones hacia el backend.
   - ¿Cómo funciona?: Se encarga automáticamente de agregar la URL base (`http://localhost:4000`), sumar el token de autorización (si lo hubiera configurado) y de atrapar los errores del backend (por ejemplo, devolver el texto "El slug ya existe" en vez de romper la página con error 500).

2. **`src/services/project.service.ts`**: El controlador de los proyectos en frontend.
   - ¿Para qué sirve?: Expone funciones limpias y tipadas (como `getProjects()`, `createProject(data)`, etc.)
   - ¿Cómo funciona?: Recibe los parámetros requeridos desde una vista de React, formatea la URL (por ejemplo los SearchParams de paginación) y utiliza a `fetchApi()` para comunicarse con la API del backend.

3. **`src/services/client.service.ts`**: El controlador de los clientes en frontend.
   - Provee funciones CRUD para clientes: `getClients()`, `getClientById()`, `createClient()`, `updateClient()`, `deleteClient()`.

## API Endpoints

- `GET /api/projects` — Lista todos los proyectos
- `GET /api/projects/:id` — Detalle de proyecto
- `POST /api/projects` — Crear proyecto
- `PUT /api/projects/:id` — Actualizar proyecto
- `GET /api/clients` — Lista todos los clientes
- `GET /api/clients/:id` — Detalle de cliente
- `POST /api/clients` — Crear cliente
- `PUT /api/clients/:id` — Actualizar cliente
- `DELETE /api/clients/:id` — Eliminar cliente
- `GET /api/health` — Endpoint de salud
