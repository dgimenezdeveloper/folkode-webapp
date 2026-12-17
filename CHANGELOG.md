# Changelog

## [Unreleased]

### Security
- Se quitaron del repo credenciales y documentos internos; el seed exige `SEED_ADMIN_PASSWORD` (#187).

### Fixed
- Frontend: Montserrat y Plus Jakarta Sans se sirven desde el repo con `next/font/local` (el build ya no depende de Google Fonts) y se aplican de verdad: las variables de fuente pasan a `<html>`, donde `globals.css` las usa. Raíz de Turbopack alineada con la de Vercel (#281).

### Added
- Rama `develop`, reglas de rama, CODEOWNERS y CI con el check `Lint, Types & Build Check`.
- Plantillas de PR e issues y guía de trabajo.
- Verificación local (`scripts/verificar-cambios.sh`) y hook `pre-push` (#260).
- Constitución del proyecto, documentos protegidos (#268) y devcontainer (#270).
