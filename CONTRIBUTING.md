# Cómo trabajamos

## El tablero
[Folkode WebApp · Roadmap](https://github.com/users/dgimenezdeveloper/projects/9). Las tarjetas se mueven solas: no las muevas a mano.

| Columna | Cómo se llega |
|---|---|
| BACKLOG | Issue sin asignar o bloqueada |
| TO-DO | Se le asigna responsable |
| IN PROGRESS | Creás la rama desde la issue, o te piden cambios |
| CODE REVIEW | Abrís el PR (`needs-qa`) |
| QA STAGING | QA aprueba (`qa-approved`) |
| DONE | El PR se mergea a `develop` |

Tomá solo issues en TO-DO asignadas a vos, de a una.

## Rama
Desde la issue, **Create a branch**, con base `develop`. No la renombres.

```bash
git fetch origin
git switch <nro-issue>-<titulo>
```

## Commits
En español, con prefijo (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `ci:`) y el número de issue: `fix: validar el monto de la transacción (#214)`. Sin co-autoría ni atribución a IA. Agregá archivos por ruta, no con `git add .`.

## Antes de abrir el PR
En `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build` y `npm test`. En `backend/`: `npm test`. Sumá tu entrada en `CHANGELOG.md`.

## Pull request
- Contra `develop`, con `Closes #N`, y completá la plantilla.
- Necesita 1 aprobación, las conversaciones resueltas y el check `Lint, Types & Build Check` en verde.
- Vercel deja un preview en el PR para probarlo. El backend no está publicado: lo que dependa de la API se prueba en local.
- Si te piden cambios, corregilos en la misma rama y volvé a pedir revisión (Re-request review).
- **Mergean solo `dgimenezdeveloper` y `FolkodeGroup`.**

## Secretos
El repo es público. Nada de contraseñas, tokens ni `.env` en commits, issues o comentarios.
