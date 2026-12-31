# Modelo de datos

El schema vive solo en [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma) (PostgreSQL). Este documento resume qué guarda cada modelo, cómo se relacionan y qué hay que tocar al cambiarlo. Revisado contra el frontend en la #184 (diciembre de 2026).

## Estado de la revisión (#184, #185)

- La migración inicial (`20260127235713_init`) coincide con el schema: `prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma` no encuentra diferencias.
- Los modelos copiados en `frontend/src/lib/db/types.ts` tienen los mismos campos, tipos, nulabilidad y enums que el schema.
- Todos los campos que leen o envían los formularios del admin (proyectos, clientes y finanzas) existen en el schema.
- Las relaciones de la #185 (cliente-proyectos, proyecto-transacciones y cliente-transacciones, con sus inversas y su `onDelete`) las vigila `backend/schema.test.ts`.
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
| `Testimonial` | Testimonios de clientes | Lectura pública en `GET /api/public/testimonials` (consumido en la landing con ISR en #235); se administra en `/admin/testimonios` (#228) |
| `ContactMessage` | Mensajes del formulario de contacto | Alta pública con `POST /api/contact` (estado `PENDING`); se listan y gestionan en `/admin/mensajes` con `GET /api/contact`, `GET /api/contact/:id` y `PATCH /api/contact/:id` (solo `ADMIN`) |
| `TeamMember` | Integrantes del equipo | Lectura pública en `GET /api/public/team` (consumido en la landing con ISR en #235); se administra en `/admin/equipo` (#228) |

## Relaciones

Todas declaran `onDelete` en el schema (en la #185 se hizo explícito lo que Prisma ya aplicaba, sin cambiar el SQL ni crear migración) y se explican con comentarios en los modelos `Client` y `Project`.

| Relación | Cardinalidad | Al borrar el padre |
|---|---|---|
| `Client` → `Project` (`Project.clientId`, opcional) | uno a muchos | `SET NULL` en la base; la API no deja borrar un cliente con proyectos (409 `CLIENT_HAS_PROJECTS`) |
| `Client` → `Transaction` (`Transaction.clientId`, opcional) | uno a muchos | `SET NULL` |
| `Project` → `Transaction` (`Transaction.projectId`, opcional) | uno a muchos | `SET NULL` |
| `Project` → `Testimonial` (`Testimonial.projectId`, opcional) | uno a muchos | `SET NULL`; la API rechaza un proyecto de otro cliente |
| `Client` → `Testimonial` (`Testimonial.clientId`, obligatorio) | uno a muchos | `RESTRICT`: no se puede borrar un cliente con testimonios; `DELETE /api/clients/:id` responde 409 `CLIENT_HAS_TESTIMONIALS` |
| `Project` → `ProjectImage` y `ProjectSection` | uno a muchos | `CASCADE` |
| `ProjectSection` → `ProjectSubsection` | uno a muchos | `CASCADE` |
| `User` → `Account` y `Session` | uno a muchos | `CASCADE` |

**Cliente de una transacción (#310):** paga el cliente del proyecto, tanto en ingresos como en egresos. Si el proyecto tiene cliente, la transacción sin cliente toma el suyo y una con otro cliente se rechaza (400 `CLIENT_PROJECT_MISMATCH`). Con un proyecto sin cliente, o sin proyecto, se acepta cualquiera. Se aplica al crear y al editar cuando cambian el proyecto o el cliente; los datos anteriores no se modifican, y cambiar el cliente de un proyecto tampoco toca sus transacciones.

## Convenciones

- El cliente guarda `firstName` y `lastName` de la persona de contacto, los dos obligatorios al crear y editar; la empresa es opcional (#334). `name` no existe en la base: lo arma `backend/src/lib/prisma.js` y la API lo sigue devolviendo. Para buscar, ordenar o guardar se usan los dos campos (`backend/src/utils/nombreDeCliente.js`).
- La migración de #334 repartió los nombres anteriores (primera palabra y resto). `backend/prisma/revisar-nombres-clientes.sql` lista cómo quedaron, con los dudosos primero.
- Los ids son `cuid()` en texto. `Project.slug` y `User.email` son únicos.
- Todos los modelos editables tienen `createdAt` y `updatedAt`.
- `Project.technologies`, `ProjectSection.images` y `ProjectSubsection.images` son `String[]` (vacío por defecto). La API los recibe y devuelve como arreglos; nadie hace `JSON.parse` ni `JSON.stringify` (#225).
- `Transaction.amount` es `Decimal(12,2)` (hasta 9.999.999.999,99). La API lo devuelve como número (`Prisma.Decimal.toJSON` en `backend/src/lib/prisma.js`) y los totales se suman exactos en la base (#225).
- Hay índices en las claves foráneas, `Transaction.date` y `Project.status` (#225).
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

- **Tablas de NextAuth sin uso** (`Account`, `Session`, `VerificationToken`, `User.emailVerified` y `User.image`): se pueden borrar si no se planea usar el adaptador de Prisma.
- **Falta un índice en `Project.category`** (se filtra por categoría en el admin).
