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

| Script                    | Descripción                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| `npm install`             | Instala dependencias **y genera el cliente Prisma** automáticamente |
| `npm run dev`             | Inicia el servidor Express                                          |
| `npm run setup`           | Genera el cliente y ejecuta migraciones                             |
| `npm run prisma:migrate`  | Ejecuta migraciones Prisma                                          |
| `npm run prisma:generate` | Regenera el cliente Prisma manualmente                              |
| `npm run prisma:studio`   | Abre Prisma Studio                                                  |
| `npm run seed`            | Ejecuta el seed de la base de datos                                 |

## Variables de entorno

- Crear `.env` dentro de `/backend` con la variable `DATABASE_URL`
- `CORS_ORIGINS`: orígenes del frontend que puede usar el navegador, separados por coma (por defecto `http://localhost:3000`). En producción hay que poner el dominio real: sin él se rechazan el formulario de contacto y las acciones del admin.
- `TRUST_PROXY`: cantidad de proxies delante del backend, para leer la IP real en los límites de envío.
- `SEED_ADMIN_PASSWORD`: contraseña del usuario admin; obligatoria para `npm run seed`.
- `SEED_ROLES_PASSWORD`: opcional; si está, el seed crea los usuarios `EDITOR` y `VIEWER` (ver [Datos de prueba](#-datos-de-prueba)).

### Aviso por correo de los mensajes de contacto

Al guardar un mensaje del formulario, el backend avisa por correo con la [API de Brevo](https://developers.brevo.com/reference/send-transac-email). El correo trae los datos de la consulta y el enlace al panel, y al responderlo se le responde a quien escribió.

| Variable | Obligatoria | Qué es |
|---|---|---|
| `BREVO_API_KEY` | Sí | Clave de **API** de Brevo (no es la clave SMTP). |
| `CONTACT_NOTIFY_TO` | Sí | Casilla que recibe el aviso. |
| `PANEL_URL` | Sí | URL pública del sitio, para el enlace a `/admin/mensajes/:id`. |
| `CONTACT_NOTIFY_FROM` | No | Remitente; por defecto `contacto@folkode.com.ar`. |

Si falta alguna obligatoria, el backend arranca, guarda los mensajes y lo avisa en el log. Si el envío falla, queda en el log con el id del mensaje y sin datos personales; no se reintenta.

En Brevo hay que tener el dominio autenticado y el remitente verificado, y revisar que la restricción por IP autorizada no bloquee al servidor.

## Despliegue

- Subir `/backend` como servicio independiente en Render (Node.js)
- Configurar variables de entorno en Render

---

# Folkode Backend API

- `/api/health` — Endpoint de verificación de salud del servidor y la base de datos (público).

---

## 🧪 Datos de prueba

`npm run seed` carga estos datos. Se puede correr varias veces: no duplica registros y restaura los campos que el seed define; lo que cargues en campos que deja vacíos se conserva. Las imágenes y secciones del Congreso se reemplazan y no toca las contraseñas de usuarios que ya existen. **Es para desarrollo y pruebas: no lo corras sobre datos reales.**

| Usuario                | Rol      | Contraseña            |
| ---------------------- | -------- | --------------------- |
| `admin@folkode.com.ar` | `ADMIN`  | `SEED_ADMIN_PASSWORD` |
| `editor@example.com`   | `EDITOR` | `SEED_ROLES_PASSWORD` |
| `viewer@example.com`   | `VIEWER` | `SEED_ROLES_PASSWORD` |

Sin `SEED_ROLES_PASSWORD` no se crean `EDITOR` ni `VIEWER`.

| Caso de uso                                            | Registro                                                                                                       | Cómo probarlo                                                                                          |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Paginación de proyectos                                | 9 proyectos                                                                                                    | El listado muestra 8 por página. La segunda página hoy sale vacía: es un bug del frontend, no del seed |
| Filtro por estado                                      | `estudio-contable-rio`                                                                                         | `status=PAUSED`                                                                                        |
| Filtro por categoría                                   | `estudio-contable-rio`                                                                                         | `category=CORPORATIVO`                                                                                 |
| Proyecto con imágenes y secciones                      | `congreso`                                                                                                     | Abrir el detalle o editarlo                                                                            |
| Proyecto sin datos opcionales                          | `proyecto-minimo`                                                                                              | Abrir el detalle o editarlo                                                                            |
| Buscar proyecto por cliente                            | `luminova`                                                                                                     | Buscar "María"                                                                                         |
| Borrar un cliente                                      | «Cliente sin relaciones» (`seed-cliente-borrable`)                                                             | Se borra                                                                                               |
| Cliente con proyectos                                  | «Juan Pérez» (`seed-cliente-juan`)                                                                             | No se borra (`CLIENT_HAS_PROJECTS`)                                                                    |
| Cliente con testimonio y sin proyectos                 | «Laura Fernández» (`seed-cliente-testimonio`)                                                                  | No se borra (`CLIENT_HAS_TESTIMONIALS`)                                                                |
| Transacciones por proyecto                             | las que nombran un proyecto                                                                                    | Filtrar por `congreso`                                                                                 |
| Transacción sin categoría ni relaciones, con decimales | `seed-transaccion-8`                                                                                           | Aparece en finanzas                                                                                    |
| Mensajes de contacto                                   | `PENDING` «Ana Ruiz», `READ` «Bruno Sosa», `REPLIED` «Carla Méndez», `ARCHIVED` «Diego Paz» (`seed-mensaje-*`) | El panel cuenta 1 pendiente (solo `PENDING`)                                                           |

---

## 📁 Módulo de Proyectos (`/api/projects`)

Todos los endpoints de proyectos son privados y requieren autenticación mediante JSON Web Token. GET, POST y PUT permiten los roles ADMIN y EDITOR (para EDITOR, GET omite transactions, devuelve solo id, name y company en client, y POST/PUT ignoran clientId); DELETE requiere exclusivamente ADMIN.

### Headers comunes para rutas protegidas

- `Authorization: Bearer <token_jwt>`
- `Content-Type: application/json` (solo en `POST` y `PUT`)

### Errores del módulo de proyectos

El formato de la respuesta y los códigos comunes a toda la API están en [Errores](#errores).

Además de los errores de cada endpoint, todos pueden responder `500 Internal Server Error` (`AUTH_ERROR`) si falla la base al validar la sesión.

---

### Enums del dominio

#### ProjectCategory

- `ECOMMERCE`: Tiendas virtuales y comercio electrónico.
- `LANDING_PAGE`: Páginas de aterrizaje o presentación.
- `CORPORATIVO`: Sitios web empresariales e institucionales.
- `MULTIMEDIA`: Plataformas de contenido multimedia o streaming.
- `WEB`: Aplicaciones web interactivas y portales.
- `SOFTWARE`: Sistemas ERP, CRM o software a medida.

#### ProjectStatus

- `IN_DEVELOPMENT`: Proyecto en fase de desarrollo activa.
- `COMPLETED`: Proyecto finalizado y entregado.
- `MAINTENANCE`: Proyecto en soporte o mantenimiento evolutivo.
- `PAUSED`: Proyecto pausado temporalmente.

---

### Endpoints

#### 1. GET `/api/projects` — Listar proyectos paginados y filtrados
Obtiene el listado paginado de proyectos, incluyendo cliente e imágenes ordenadas. Sin `sort`, por fecha de actualización descendente (`updatedAt: desc`).
- **Query Parameters (opcionales):**
  - `page`: Número de página (entero positivo, por defecto `1`).
  - `limit`: Cantidad por página (entero positivo máx. 100, por defecto `10`).
  - `status`: Filtro exacto por valor de `ProjectStatus`.
  - `category`: Filtro exacto por valor de `ProjectCategory`.
  - `search`: Búsqueda insensible a mayúsculas en el título del proyecto o en el nombre/email del cliente asociado.
  - `from` / `to`: Rango de fecha de creación (`AAAA-MM-DD`); `to` incluye el día completo (en UTC).
  - `sort`: `title`, `category`, `status`, `createdAt` o `clientName`. `category` y `status` siguen el orden en que están definidos sus valores.
  - `order`: `asc` (por defecto) o `desc`. Solo se aplica junto con `sort`.

- **Ejemplo Request:**
  `GET /api/projects?page=1&limit=2&status=COMPLETED&category=WEB`

- **Ejemplo Response (200 OK):**

```json
{
  "data": [
    {
      "id": "cuid-proj-01",
      "title": "Portal Web Institucional",
      "slug": "portal-web-institucional",
      "description": "Desarrollo integral de plataforma web institucional moderna.",
      "shortDesc": "Plataforma institucional con diseño responsivo.",
      "category": "WEB",
      "status": "COMPLETED",
      "featured": true,
      "demoUrl": "https://demo.folkode.com.ar",
      "liveUrl": "https://sitio.cliente.com",
      "githubUrl": "https://github.com/FolkodeGroup/ejemplo",
      "technologies": ["Next.js", "TypeScript", "Tailwind CSS"],
      "clientId": "seed-cliente-juan",
      "createdAt": "2026-01-15T10:00:00.000Z",
      "updatedAt": "2026-03-20T14:30:00.000Z",
      "client": {
        "id": "seed-cliente-juan",
        "name": "Juan Pérez",
        "email": "juan@empresa.com",
        "phone": "+54 9 11 1234-5678",
        "company": "Empresa S.A.",
        "website": "https://empresa.com.ar",
        "avatar": null,
        "notes": null,
        "createdAt": "2026-01-10T09:00:00.000Z",
        "updatedAt": "2026-01-10T09:00:00.000Z"
      },
      "images": [
        {
          "id": "img-01",
          "url": "https://res.cloudinary.com/demo/image/upload/sample1.webp",
          "alt": "Portada del portal",
          "order": 0,
          "projectId": "cuid-proj-01",
          "createdAt": "2026-01-15T10:00:00.000Z"
        }
      ]
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 2,
    "totalPages": 1
  }
}
```

- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Parámetros de query fuera de rango, `status` o `category` que no están en el enum, o `search` en blanco.
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`\FORBIDDEN`): Rol sin permisos (requiere `ADMIN` o `EDITOR`).
  - `500 Internal Server Error` (`PROJECT_FETCH_ERROR`): Falla en la base de datos.

---

#### 1.1. GET `/api/projects/options` — Listar opciones de proyectos para selectores
Obtiene la lista liviana sin paginar de todos los proyectos (`id`, `title` y `clientId`), ordenados alfabéticamente por título (`title: asc`). Diseñado para selectores y combos de búsqueda. Requiere rol `ADMIN`.

- **Ejemplo Request:** `GET /api/projects/options`
- **Ejemplo Response (200 OK):**
```json
[
  { "id": "cuid-proj-01", "title": "Andet", "clientId": "cuid-client-01" },
  { "id": "cuid-proj-02", "title": "Geomuseo", "clientId": null }
]
```
- **Posibles errores:**
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`FORBIDDEN`): Rol diferente a `ADMIN`.
  - `500 Internal Server Error` (`PROJECT_OPTIONS_ERROR`): Falla en la base de datos.

---

#### 2. GET `/api/projects/:id` — Obtener detalle de un proyecto

Recupera la entidad completa por su CUID, resolviendo cliente, galería de imágenes (`order: asc`), secciones con subsecciones (`order: asc`) y transacciones contables (`date: desc`).

- **Parámetros de ruta:**
  - `id`: CUID del proyecto. Un valor que no existe, incluso en blanco, responde `404`; sin `:id`, la ruta es la del listado.

- **Ejemplo Request:**
  `GET /api/projects/cuid-proj-01`

- **Ejemplo Response (200 OK):**

```json
{
  "id": "cuid-proj-01",
  "title": "Portal Web Institucional",
  "slug": "portal-web-institucional",
  "description": "Desarrollo integral de plataforma web institucional moderna.",
  "shortDesc": "Plataforma institucional con diseño responsivo.",
  "category": "WEB",
  "status": "COMPLETED",
  "featured": true,
  "demoUrl": "https://demo.folkode.com.ar",
  "liveUrl": "https://sitio.cliente.com",
  "githubUrl": "https://github.com/FolkodeGroup/ejemplo",
  "technologies": ["Next.js", "TypeScript", "Tailwind CSS"],
  "clientId": "seed-cliente-juan",
  "createdAt": "2026-01-15T10:00:00.000Z",
  "updatedAt": "2026-03-20T14:30:00.000Z",
  "client": {
    "id": "seed-cliente-juan",
    "name": "Juan Pérez",
    "email": "juan@empresa.com",
    "phone": "+54 9 11 1234-5678",
    "company": "Empresa S.A.",
    "website": "https://empresa.com.ar",
    "avatar": null,
    "notes": null,
    "createdAt": "2026-01-10T09:00:00.000Z",
    "updatedAt": "2026-01-10T09:00:00.000Z"
  },
  "images": [
    {
      "id": "img-01",
      "url": "https://res.cloudinary.com/demo/image/upload/sample1.webp",
      "alt": "Portada del portal",
      "order": 0,
      "projectId": "cuid-proj-01",
      "createdAt": "2026-01-15T10:00:00.000Z"
    }
  ],
  "sections": [
    {
      "id": "sec-01",
      "key": "desafio",
      "title": "El Desafío",
      "description": "Migrar una arquitectura legada hacia servicios web modernos.",
      "order": 0,
      "images": ["https://res.cloudinary.com/demo/image/upload/sec1.webp"],
      "projectId": "cuid-proj-01",
      "createdAt": "2026-01-15T10:00:00.000Z",
      "subsections": []
    }
  ],
  "transactions": []
}
```

- **Posibles errores:**
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`\FORBIDDEN`): Rol sin permisos (requiere `ADMIN` o `EDITOR`).
  - `404 Not Found` (`PROJECT_NOT_FOUND`): Proyecto inexistente para el ID dado.
  - `500 Internal Server Error` (`PROJECT_GET_ERROR`): Error interno.

---

#### 3. POST `/api/projects` — Crear nuevo proyecto

Registra un nuevo proyecto validando la unicidad del `slug` y las listas anidadas de imágenes y secciones.

- **Campos del Body (JSON):**
  - `title` _(string, obligatorio)_: Nombre del proyecto.
  - `slug` _(string, obligatorio)_: Identificador amigable único para URL.
  - `description` _(string, obligatorio)_: Explicación detallada.
  - `shortDesc` _(string | null, opcional)_: Resumen para tarjetas.
  - `category` _(ProjectCategory, obligatorio)_: Categoría permitida.
  - `status` _(ProjectStatus, obligatorio)_: Estado permitido.
  - `featured` _(boolean, opcional)_: Si aparece en destacados (defecto: `false`).
  - `clientId` _(string | null, opcional)_: ID de cliente existente.
  - `demoUrl` _(string | null, opcional)_: URL válida de demo.
  - `liveUrl` _(string | null, opcional)_: URL válida del sitio en producción.
  - `githubUrl` _(string | null, opcional)_: URL válida del repositorio.
  - `technologies` _(string[], opcional)_: Arreglo de strings con tecnologías.
  - `images` _(array, opcional)_: Lista de `{ url: string, alt?: string, order?: number }`. `url` debe ser una URL válida; por defecto, `alt` es el título del proyecto y `order` es `0`.
  - `sections` _(array, opcional)_: Lista de `{ title: string, description?: string, key?: string, order?: number, images?: string[] }`. `title` es obligatorio en cada sección; por defecto, `key` es `sec_<índice>` y `order` es el índice.

- **Ejemplo Request Body:**

```json
{
  "title": "Sistema ERP Luminova",
  "slug": "sistema-erp-luminova",
  "description": "Sistema de gestión integral para ensamblado y trazabilidad de luminarias.",
  "shortDesc": "ERP de manufactura y control de stock.",
  "category": "SOFTWARE",
  "status": "IN_DEVELOPMENT",
  "featured": true,
  "clientId": "seed-cliente-maria",
  "liveUrl": "https://luminovaerp.pythonanywhere.com",
  "technologies": ["React", "Python", "Django", "PostgreSQL"],
  "images": [
    {
      "url": "https://res.cloudinary.com/demo/image/upload/luminova-01.webp",
      "alt": "Panel ERP",
      "order": 0
    }
  ],
  "sections": [
    {
      "key": "arquitectura",
      "title": "Arquitectura Backend",
      "description": "API REST modular en Django conectada a PostgreSQL.",
      "order": 0,
      "images": []
    }
  ]
}
```

- **Ejemplo Response (201 Created):**

```json
{
  "id": "cuid-proj-99",
  "title": "Sistema ERP Luminova",
  "slug": "sistema-erp-luminova",
  "description": "Sistema de gestión integral para ensamblado y trazabilidad de luminarias.",
  "shortDesc": "ERP de manufactura y control de stock.",
  "category": "SOFTWARE",
  "status": "IN_DEVELOPMENT",
  "featured": true,
  "demoUrl": null,
  "liveUrl": "https://luminovaerp.pythonanywhere.com",
  "githubUrl": null,
  "technologies": ["React", "Python", "Django", "PostgreSQL"],
  "clientId": "seed-cliente-maria",
  "createdAt": "2026-12-21T13:00:00.000Z",
  "updatedAt": "2026-12-21T13:00:00.000Z",
  "client": {
    "id": "seed-cliente-maria",
    "name": "María González",
    "email": "maria@tienda.com",
    "phone": "+54 9 11 9876-5432",
    "company": "Mi Tienda Online",
    "website": "https://mitienda.com.ar",
    "avatar": null,
    "notes": null,
    "createdAt": "2026-01-10T09:00:00.000Z",
    "updatedAt": "2026-01-10T09:00:00.000Z"
  },
  "images": [
    {
      "id": "img-99",
      "url": "https://res.cloudinary.com/demo/image/upload/luminova-01.webp",
      "alt": "Panel ERP",
      "order": 0,
      "projectId": "cuid-proj-99",
      "createdAt": "2026-12-21T13:00:00.000Z"
    }
  ],
  "sections": [
    {
      "id": "sec-99",
      "key": "arquitectura",
      "title": "Arquitectura Backend",
      "description": "API REST modular en Django conectada a PostgreSQL.",
      "order": 0,
      "images": [],
      "projectId": "cuid-proj-99",
      "createdAt": "2026-12-21T13:00:00.000Z"
    }
  ]
}
```

- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Faltan campos requeridos o tipos incorrectos.
  - `400 Bad Request` (`INVALID_JSON`): El cuerpo no es un JSON válido.
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`\FORBIDDEN`): Rol sin permisos (requiere `ADMIN` o `EDITOR`).
  - `409 Conflict` (`PROJECT_SLUG_EXISTS`): Ya existe un proyecto con ese `slug`.
  - `409 Conflict` (`CONFLICT`): El `clientId` no corresponde a ningún cliente.
  - `413 Payload Too Large` (`PAYLOAD_TOO_LARGE`): El cuerpo supera los 100 kB.
  - `500 Internal Server Error` (`PROJECT_CREATE_ERROR`): Error al persistir el proyecto.

---

#### 4. PUT `/api/projects/:id` — Actualizar proyecto existente

**Reemplaza** el proyecto: no es una actualización parcial. Hay que enviar todos los datos que se quieran conservar.

- `title`, `slug`, `description`, `category` y `status` son siempre obligatorios.
- Los opcionales que se omitan se pisan: `shortDesc`, `clientId`, `demoUrl`, `liveUrl` y `githubUrl` quedan en `null`, `featured` en `false` y `technologies` en `[]`.
- `images` y `sections` omitidas se conservan. Si se envían, reemplazan la colección completa (`[]` la vacía).
- Enviar `sections` borra en cascada las subsecciones de las anteriores, y este endpoint no permite volver a crearlas.

- **Parámetros de ruta:**
  - `id`: CUID del proyecto a editar.

- **Body:** Mismo esquema que en `POST /api/projects`. La respuesta incluye `client`, `images` y `sections`, pero no `subsections` ni `transactions`.

- **Ejemplo Request:**
  `PUT /api/projects/cuid-proj-99`

```json
{
  "title": "Sistema ERP Luminova",
  "slug": "sistema-erp-luminova",
  "description": "Sistema de gestión integral para ensamblado y trazabilidad de luminarias.",
  "shortDesc": "ERP de manufactura y control de stock.",
  "category": "SOFTWARE",
  "status": "COMPLETED",
  "featured": true,
  "clientId": "seed-cliente-maria",
  "liveUrl": "https://luminovaerp.pythonanywhere.com",
  "technologies": ["React", "Python", "Django", "PostgreSQL"]
}
```

- **Ejemplo Response (200 OK):**

```json
{
  "id": "cuid-proj-99",
  "title": "Sistema ERP Luminova",
  "slug": "sistema-erp-luminova",
  "description": "Sistema de gestión integral para ensamblado y trazabilidad de luminarias.",
  "shortDesc": "ERP de manufactura y control de stock.",
  "category": "SOFTWARE",
  "status": "COMPLETED",
  "featured": true,
  "demoUrl": null,
  "liveUrl": "https://luminovaerp.pythonanywhere.com",
  "githubUrl": null,
  "technologies": ["React", "Python", "Django", "PostgreSQL"],
  "clientId": "seed-cliente-maria",
  "createdAt": "2026-12-21T13:00:00.000Z",
  "updatedAt": "2026-12-22T10:15:00.000Z",
  "client": {
    "id": "seed-cliente-maria",
    "name": "María González",
    "email": "maria@tienda.com",
    "phone": "+54 9 11 9876-5432",
    "company": "Mi Tienda Online",
    "website": "https://mitienda.com.ar",
    "avatar": null,
    "notes": null,
    "createdAt": "2026-01-10T09:00:00.000Z",
    "updatedAt": "2026-01-10T09:00:00.000Z"
  },
  "images": [
    {
      "id": "img-99",
      "url": "https://res.cloudinary.com/demo/image/upload/luminova-01.webp",
      "alt": "Panel ERP",
      "order": 0,
      "projectId": "cuid-proj-99",
      "createdAt": "2026-12-21T13:00:00.000Z"
    }
  ],
  "sections": [
    {
      "id": "sec-99",
      "key": "arquitectura",
      "title": "Arquitectura Backend",
      "description": "API REST modular en Django conectada a PostgreSQL.",
      "order": 0,
      "images": [],
      "projectId": "cuid-proj-99",
      "createdAt": "2026-12-21T13:00:00.000Z"
    }
  ]
}
```

- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Datos inválidos en el cuerpo.
  - `400 Bad Request` (`INVALID_JSON`): El cuerpo no es un JSON válido.
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`\FORBIDDEN`): Rol sin permisos (requiere `ADMIN` o `EDITOR`).
  - `404 Not Found` (`PROJECT_NOT_FOUND`): El proyecto con ese `id` no existe.
  - `409 Conflict` (`PROJECT_SLUG_EXISTS`): El nuevo `slug` colisiona con otro proyecto existente.
  - `409 Conflict` (`CONFLICT`): El `clientId` no corresponde a ningún cliente.
  - `413 Payload Too Large` (`PAYLOAD_TOO_LARGE`): El cuerpo supera los 100 kB.
  - `500 Internal Server Error` (`PROJECT_UPDATE_ERROR`): Error interno al actualizar.

---

#### 5. DELETE `/api/projects/:id` — Eliminar proyecto

Elimina de forma permanente el proyecto. Se aplica borrado en cascada (`CASCADE`) sobre sus imágenes, secciones y subsecciones, y desvinculación (`SetNull`) sobre sus transacciones asociadas.

- **Parámetros de ruta:**
  - `id`: CUID del proyecto a eliminar.

- **Ejemplo Request:**
  `DELETE /api/projects/cuid-proj-99`

- **Ejemplo Response (200 OK):**

```json
{
  "message": "Proyecto eliminado correctamente",
  "id": "cuid-proj-99"
}
```

- **Posibles errores:**
  - `401 Unauthorized` (`UNAUTHORIZED` / `INVALID_TOKEN`): Falta token o no es válido.
  - `403 Forbidden` (`\FORBIDDEN`): Rol sin permisos (requiere `ADMIN`).
  - `404 Not Found` (`PROJECT_NOT_FOUND`): Proyecto no encontrado.
  - `500 Internal Server Error` (`PROJECT_DELETE_ERROR`): Error durante la eliminación.

---

## 👥 Clientes (`src/routes/client.route.js`)

- **`GET /api/clients`**: Devuelve una lista con todos los clientes activos. Ahora soporta búsqueda opcional por nombre, email o empresa (`?search=texto`). Requiere Bearer Token (Admin).
- **`GET /api/clients/:id`**: Obtiene el detalle de un cliente específico por su ID, relacionando también sus transacciones y proyectos asociados. Requiere Bearer Token (Admin).
- **`POST /api/clients`**: Crea un nuevo cliente. Valida que el nombre sea obligatorio. Requiere Bearer Token (Admin).
- **`PUT /api/clients/:id`**: Actualiza los datos de un cliente existente. Requiere Bearer Token (Admin).
- **`DELETE /api/clients/:id`**: Elimina un cliente por su ID de forma permanente. Requiere Bearer Token (Admin).

## 💰 Transacciones (`src/routes/transaction.route.js`)

#### Filtros de `GET /api/transactions`

Requiere rol `ADMIN`. Todos los parámetros son opcionales y uno vacío se ignora.

| Parámetro | Valor |
|---|---|
| `type` | `INCOME` o `EXPENSE` |
| `search` | Texto en la descripción o la categoría, sin distinguir mayúsculas |
| `from`, `to` | Fecha `AAAA-MM-DD`; los dos días entran completos |
| `clientId`, `projectId` | Id del cliente o del proyecto |
| `page`, `limit` | Página (desde 1) y cantidad por página (hasta 100) |

Sin `page` ni `limit` responde un array; con alguno, `{ data, pagination: { total, page, limit, totalPages } }`.

## ✉️ Mensajes de contacto (`src/routes/contact.route.js`)
- **`POST /api/contact`**: Público. Guarda un envío del formulario de contacto, con límite de envíos por IP.
- **`GET /api/contact`**: Lista los mensajes, del más nuevo al más viejo. Sin parámetros devuelve la bandeja (todo menos `ARCHIVED`); `?status=PENDING|READ|REPLIED|ARCHIVED` filtra por estado. Requiere Bearer Token (Admin).
- **`GET /api/contact/:id`**: Detalle de un mensaje. Requiere Bearer Token (Admin).
- **`PATCH /api/contact/:id`**: Cambia el estado con `{ "status": "READ" }`; archivar es pasar a `ARCHIVED`. Requiere Bearer Token (Admin).

## 🌐 Módulo Público (`/api/public`)

Endpoints de solo lectura para la landing page institucional. No requieren autenticación ni token JWT. Las respuestas exitosas (2xx) y las revalidaciones (`304`) devuelven la cabecera `Cache-Control: public, max-age=120, stale-while-revalidate=240` (las respuestas de error retornan `no-store`). Aplican una proyección estricta que **excluye** datos sensibles de clientes (`email`, `phone`, `notes`; de los proyectos no se expone el cliente) y transacciones financieras, y cuentan con límite de tasa de 100 peticiones por minuto por IP.

### Endpoints

#### 1. GET `/api/public/projects` — Proyectos públicos

Obtiene la lista de proyectos con sus imágenes. No incluye datos del cliente.

- **Query Parameters (opcional):**
  - `featured`: Booleano (`true`, `false`, `1`, `0`). Filtra por proyectos destacados.
- **Ejemplo Request:** `GET /api/public/projects?featured=true`
- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Parámetro `featured` inválido.
  - `429 Too Many Requests` (`RATE_LIMIT`): Excedido el límite de consultas por IP.
  - `500 Internal Server Error` (`PUBLIC_PROJECTS_ERROR`): Error al consultar la base de datos.

#### 2. GET `/api/public/projects/:slug` — Detalle de proyecto por slug

Obtiene el detalle completo de un proyecto por su slug, incluyendo imágenes, secciones y subsecciones ordenadas.

- **Parámetros de ruta:**
  - `slug`: Identificador amigable único del proyecto.
- **Ejemplo Request:** `GET /api/public/projects/portal-web-institucional`
- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Slug compuesto solo por espacios.
  - `404 Not Found` (`PROJECT_NOT_FOUND`): Si el proyecto no existe.
  - `429 Too Many Requests` (`RATE_LIMIT`): Excedido el límite de consultas por IP.
  - `500 Internal Server Error` (`PUBLIC_PROJECT_GET_ERROR`): Error interno.

#### 3. GET `/api/public/testimonials` — Testimonios de clientes

Obtiene los testimonios institucionales con datos públicos del cliente (`name`, `company`, `avatar`).

- **Query Parameters (opcional):**
  - `featured`: Booleano (`true`, `false`, `1`, `0`).
- **Ejemplo Request:** `GET /api/public/testimonials`
- **Posibles errores:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Parámetro `featured` inválido.
  - `429 Too Many Requests` (`RATE_LIMIT`): Excedido el límite de consultas por IP.
  - `500 Internal Server Error` (`PUBLIC_TESTIMONIALS_ERROR`): Error interno.

#### 4. GET `/api/public/team` — Miembros del equipo

Obtiene únicamente los miembros activos (`active: true`) ordenados de forma ascendente por el campo `order`.

- **Ejemplo Request:** `GET /api/public/team`
- **Posibles errores:**
  - `429 Too Many Requests` (`RATE_LIMIT`): Excedido el límite de consultas por IP.
  - `500 Internal Server Error` (`PUBLIC_TEAM_ERROR`): Error interno.

---

## Matriz de permisos por rol (RBAC)

| Recurso / Endpoint                                                                        | Público | `VIEWER` | `EDITOR`                                                         | `ADMIN` |
| ----------------------------------------------------------------------------------------- | ------- | -------- | ---------------------------------------------------------------- | ------- |
| `GET /api/health` · `POST /api/auth/login`                                                | ✓       | ✓        | ✓                                                                | ✓       |
| `POST /api/contact`                                                                       | ✓       | ✓        | ✓                                                                | ✓       |
| `GET /api/projects`, `GET /api/projects/:id`                                              | ✗ (401) | ✗ (403)  | ✓ _(sin `transactions`; `client`: solo `id`, `name`, `company`)_ | ✓       |
| `POST /api/projects`, `PUT /api/projects/:id`                                             | ✗ (401) | ✗ (403)  | ✓ _(ignora `clientId`; `PUT` conserva el existente)_             | ✓       |
| `DELETE /api/projects/:id` · `GET /api/projects/options`                                  | ✗ (401) | ✗ (403)  | ✗ (403)                                                          | ✓       |
| `/api/clients/*`, `/api/transactions/*`, `GET /api/stats`, `GET/PATCH /api/contact(/...)` | ✗ (401) | ✗ (403)  | ✗ (403)                                                          | ✓       |

> **Alcance actual:** Los módulos administrativos de testimonios y equipo (#228) aún no están implementados (actualmente solo existe la lectura pública en `/api/public/*`).
Toda respuesta de error tiene la forma `{ "error", "code", "status", "requestId" }`. Las de validación suman `details`: una lista de `{ "field", "message" }`.

```json
{
  "error": "Descripción del error",
  "code": "CODIGO_DE_ERROR",
  "status": 400,
  "requestId": "uuid-del-request",
  "details": [
    {
      "field": "title",
      "message": "title es requerido"
    }
  ]
}
```

| Estado | `code` | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Los datos no cumplen el esquema |
| 400 | `INVALID_JSON` | El cuerpo no es un JSON válido |
| 400 | `INVALID_REFERENCE` | Transacción con un `clientId` o `projectId` inexistente |
| 400 | `CLIENT_PROJECT_MISMATCH` | El cliente de la transacción no es el de su proyecto |
| 400 | `BAD_REQUEST` | Petición mal formada (por ejemplo, la URL mal codificada) |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` | Falta la sesión, el token no sirve o las credenciales son incorrectas |
| 403 | `FORBIDDEN` | El rol no alcanza |
| 403 | `CORS_ERROR` | El origen no está en `CORS_ORIGINS` |
| 404 | `NOT_FOUND`, `CLIENT_NOT_FOUND`, `PROJECT_NOT_FOUND`, `TRANSACTION_NOT_FOUND`, `MESSAGE_NOT_FOUND` | La ruta o el registro no existe |
| 409 | `CLIENT_HAS_PROJECTS`, `CLIENT_HAS_TESTIMONIALS`, `PROJECT_SLUG_EXISTS` | Una regla impide la operación |
| 409 | `CONFLICT` | Registro repetido, o un proyecto que referencia algo inexistente |
| 413 | `PAYLOAD_TOO_LARGE` | El cuerpo supera el límite |
| 429 | `RATE_LIMIT` | Demasiados envíos del formulario de contacto, 5 logins rechazados en 15 minutos para una IP y un email, o más de 100 peticiones por minuto de una IP a `/api/public` |
| 500 | `AUTH_CONFIG_ERROR`, `AUTH_ERROR`, `INTERNAL_ERROR`, `CONTACT_ERROR`, `STATS_FETCH_ERROR` | Falla del servidor |
| 500 | `CLIENT_*_ERROR`, `PROJECT_*_ERROR`, `TRANSACTION_*_ERROR`, `PUBLIC_*_ERROR`, `MESSAGE_*_ERROR` | Falla al listar, obtener, crear, actualizar o eliminar |
| 503 | `DB_UNAVAILABLE` | `/api/health` no llega a la base |

En producción, los errores 500 responden con el mensaje «Error interno del servidor».

---

## Integración con Frontend

En el proyecto **Frontend**, hemos preparado tres archivos vitales para poder consumir esta API sin repetir código en cada componente React:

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
- `GET /api/projects/options` — Lista liviana de proyectos (id, title, clientId) para selectores
- `GET /api/projects/:id` — Detalle de proyecto
- `POST /api/projects` — Crear proyecto
- `PUT /api/projects/:id` — Actualizar proyecto
- `DELETE /api/projects/:id` — Eliminar proyecto
- `GET /api/clients` — Lista todos los clientes
- `GET /api/clients/:id` — Detalle de cliente
- `POST /api/clients` — Crear cliente
- `PUT /api/clients/:id` — Actualizar cliente
- `DELETE /api/clients/:id` — Eliminar cliente
- `POST /api/contact` — Enviar el formulario de contacto (público)
- `GET /api/contact` — Lista los mensajes (filtro opcional `?status=`)
- `GET /api/contact/:id` — Detalle de un mensaje
- `PATCH /api/contact/:id` — Cambiar el estado de un mensaje
- `GET /api/health` — Endpoint de salud
- `GET /api/public/projects` — Lista proyectos públicos (filtro opcional `?featured=true`)
- `GET /api/public/projects/:slug` — Detalle público de un proyecto por slug
- `GET /api/public/testimonials` — Lista testimonios públicos
- `GET /api/public/team` — Lista miembros de equipo activos ordenados
