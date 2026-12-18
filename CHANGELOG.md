# Changelog

## [Unreleased]

### Security
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).
- `GET /api/stats` exige sesión de administrador (#218, #212).
- Backend: `express` 4.22.3 y dependencias transitivas sin vulnerabilidades críticas; lockfile de la raíz sin alertas (#221).

### Fixed
- Errores uniformes `{ error, code, status, details? }`, mapeo de códigos Prisma P2025 (404), P2002 (409) y P2003 (409), bloqueo al eliminar clientes con proyectos asociados y sanitización de errores 500 en producción (#215).
- Rutas inexistentes y JSON malformado responden con el formato uniforme (404 `NOT_FOUND`, 400 `INVALID_JSON`); `P2002`, `P2003` y `P2025` también se mapean en proyectos y estadísticas; en producción un error no controlado devuelve `INTERNAL_ERROR`; el mensaje de `P2003` distingue borrados de referencias inexistentes; el frontend muestra el mensaje del backend al fallar una operación (#215).
- Backend: `prisma` y `@prisma/client` alineados en 6.19.3, sin `@prisma/adapter-pg`, y `npx prisma db seed` apunta a `seed.ts` (#221).
- Frontend: se quitaron `@prisma/adapter-pg` y los scripts de base de datos, que dependían de un `prisma/` que ya no está en el frontend (#221).
- Frontend: Montserrat y Plus Jakarta Sans se sirven desde el repo con `next/font/local` (el build ya no depende de Google Fonts) y se aplican de verdad: las variables de fuente pasan a `<html>`, donde `globals.css` las usa. Plus Jakarta Sans incluye la itálica real. Raíz de Turbopack alineada con la de Vercel (#281).
- El barrido del tablero pasa a TO-DO las issues con responsable y sin bloqueos que quedaron en BACKLOG, como las asignadas antes de que existiera el workflow (#184).

### Added
- Backend modularizado en rutas, controladores y servicios; carga del .env al iniciar (#218).
- Pruebas del backend sobre las rutas modularizadas, con Jest en modo ESM (#218).
- `/revisar-pr` corrige todos los hallazgos abiertos, también los de revisiones anteriores (#218).
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
- Documentación del modelo de datos (`docs/modelo-de-datos.md`) y prueba que detecta si el schema de Prisma se desalinea de los tipos del front y de las validaciones; la lista de clientes tipa sus proyectos con `title` (#184).
