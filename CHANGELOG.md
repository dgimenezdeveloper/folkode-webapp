# Changelog

## [Unreleased]

### Security
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).
- Backend: `express` 4.22.3 y dependencias transitivas sin vulnerabilidades críticas; lockfile de la raíz sin alertas (#221).

### Fixed
- Backend: `prisma` y `@prisma/client` alineados en 6.19.3, sin `@prisma/adapter-pg`, y `npx prisma db seed` apunta a `seed.ts` (#221).
- Frontend: se quitaron `@prisma/adapter-pg` y los scripts de base de datos, que dependían de un `prisma/` que ya no está en el frontend (#221).

### Added
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
