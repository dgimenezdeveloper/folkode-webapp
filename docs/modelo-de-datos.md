# Modelo de datos

El schema vive solo en [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma) (PostgreSQL). Este documento resume qué guarda cada modelo, cómo se relacionan y qué hay que tocar al cambiarlo. Revisado contra el frontend en la #184 (diciembre de 2026).

## Estado de la revisión (#184)

- La migración inicial (`20260127235713_init`) coincide con el schema: `prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma` no encuentra diferencias.
- Los modelos copiados en `frontend/src/lib/db/types.ts` tienen los mismos campos, tipos, nulabilidad y enums que el schema.
- Todos los campos que leen o envían los formularios del admin (proyectos, clientes y finanzas) existen en el schema.
- `backend/schema.test.ts` falla si el schema deja de coincidir con esos tipos, con los enums de `frontend/src/types/index.ts` o con las validaciones zod de proyectos.

## Modelos

| Modelo | Para qué | Lo usa |
|---|---|---|
| `User` | Usuarios del admin, con `role` (`ADMIN`, `EDITOR`, `VIEWER`) y contraseña con hash | Login del backend (`POST /api/auth/login`) |
| `Account`, `Session`, `VerificationToken` | Tablas del adaptador de Prisma de NextAuth | Nadie: el front usa Credentials con JWT y no accede a la base (ver deuda) |
| `Project` | Proyectos del portfolio | Sitio público y `/admin/proyectos` |
| `ProjectImage` | Imágenes de un proyecto, con `order` | Galería del proyecto |
| `ProjectSection`, `ProjectSubsection` | Secciones del modal de detalle de un proyecto | Detalle del proyecto |
| `Client` | Clientes | `/admin/clientes` |
| `Transaction` | Ingresos (`INCOME`) y egresos (`EXPENSE`) en ARS | `/admin/finanzas` y el resumen del panel |
| `Testimonial` | Testimonios de clientes | Sin API todavía: la sección pública usa datos fijos |
| `ContactMessage` | Mensajes del formulario de contacto | Alta pública con `POST /api/contact` (estado `PENDING`); el listado y la gestión en el admin van en #227 |
| `TeamMember` | Integrantes del equipo | Sin API todavía: la portada (`Team.tsx`) usa datos fijos |

## Relaciones

| Relación | Cardinalidad | Al borrar el padre |
|---|---|---|
| `Client` → `Project` (`Project.clientId`, opcional) | uno a muchos | `SET NULL`: el proyecto queda sin cliente |
| `Client` → `Transaction` (`Transaction.clientId`, opcional) | uno a muchos | `SET NULL` |
| `Project` → `Transaction` (`Transaction.projectId`, opcional) | uno a muchos | `SET NULL` |
| `Client` → `Testimonial` (`Testimonial.clientId`, obligatorio) | uno a muchos | `RESTRICT`: no se puede borrar un cliente con testimonios |
| `Project` → `ProjectImage` y `ProjectSection` | uno a muchos | `CASCADE` |
| `ProjectSection` → `ProjectSubsection` | uno a muchos | `CASCADE` |
| `User` → `Account` y `Session` | uno a muchos | `CASCADE` |

## Convenciones

- Los ids son `cuid()` en texto. `Project.slug` y `User.email` son únicos.
- Todos los modelos editables tienen `createdAt` y `updatedAt`.
- `Project.technologies`, `ProjectSection.images` y `ProjectSubsection.images` guardan un **arreglo JSON como texto** (`"[]"` por defecto). El backend hace `JSON.stringify` al guardar y el front, `JSON.parse` al leer.
- Los enums del schema se repiten a mano en tres lugares; `backend/schema.test.ts` los mantiene alineados:
  - `frontend/src/lib/db/types.ts` (todos los modelos y enums);
  - `frontend/src/types/index.ts` (`ProjectCategory`, `ProjectStatus` y sus etiquetas en español);
  - `backend/src/validations/project.validation.js` (categorías y estados permitidos).

## Cómo cambiar el schema

1. Editá `backend/prisma/schema.prisma`.
2. Generá la migración con `npm run prisma:migrate` (en `backend/`) contra tu base local. Nunca `db push` contra una base compartida.
3. Actualizá los tipos del front y las validaciones del backend, y corré `npm test` en `backend/`: `schema.test.ts` te dice qué quedó desalineado.
4. Actualizá este documento si cambian modelos, relaciones o convenciones.

## Deuda conocida

Necesitan migración, así que quedan para la #186 o para issues propias:

- **Borrar un cliente con testimonios** devuelve 500: la relación es `RESTRICT` y `DELETE /api/clients/:id` no lo contempla (#185).
- **`Transaction.amount` es `Float`.** Para montos en pesos conviene `Decimal(12,2)`; el cambio afecta la API (Prisma devuelve `Decimal` como texto) y el formato del front.
- **Tablas de NextAuth sin uso** (`Account`, `Session`, `VerificationToken`, `User.emailVerified` y `User.image`): se pueden borrar si no se planea usar el adaptador de Prisma.
- **Arreglos JSON guardados como texto:** en PostgreSQL podrían ser `String[]` o `Json`, con migración de datos.
- **Sin índices en las claves foráneas** (`Project.clientId`, `Transaction.clientId`, `Transaction.projectId`, etc.) ni en los filtros del admin (`Project.category`, `Project.status`, `Transaction.date`).
- **`Testimonial` no se relaciona con `Project`**, aunque la sección pública muestra el nombre del proyecto.
