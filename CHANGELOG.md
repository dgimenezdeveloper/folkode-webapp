# Changelog

## [Unreleased]

### Security
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).

### Added
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
- Documentación del modelo de datos (`docs/modelo-de-datos.md`) y prueba que detecta si el schema de Prisma se desalinea de los tipos del front y de las validaciones (#184).

### Fixed
- El barrido del tablero pasa a TO-DO las issues con responsable y sin bloqueos que quedaron en BACKLOG, como las asignadas antes de que existiera el workflow (#184).
