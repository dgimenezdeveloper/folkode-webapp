# Changelog

## [Unreleased]

### Security
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).
- `GET /api/stats` exige sesión de administrador (#218, #212).

### Added
- Backend modularizado en rutas, controladores y servicios; carga del .env al iniciar (#218).
- Pruebas del backend sobre las rutas modularizadas, con Jest en modo ESM (#218).
- `/revisar-pr` corrige todos los hallazgos abiertos, también los de revisiones anteriores (#218).
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
