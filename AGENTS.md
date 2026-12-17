# AGENTS.md

Primero, los principios de [`docs/constitution.md`](docs/constitution.md). Los documentos protegidos están en [`docs/process/revision-de-prs.md`](docs/process/revision-de-prs.md).

Reglas para personas y agentes de IA. La estructura y la arquitectura están en [`CLAUDE.md`](CLAUDE.md); el flujo de trabajo, en `CONTRIBUTING.md`.

## Comandos oficiales
Cada paquete se instala y corre por separado, con `npm`.

| Dónde | Comando | Para qué |
|---|---|---|
| `frontend/` | `npm run dev` · `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | Desarrollo y verificación |
| `backend/` | `npm run dev` · `npm test` · `npm run prisma:migrate` · `npm run seed` | API, pruebas y base |
| raíz | `bash scripts/verificar-cambios.sh` | Verificar lo que cambió |

Si un comando no existe, no lo inventes.

## Reglas
- Una issue, una rama desde `develop` (*Create a branch*), un PR con `Closes #N`.
- Commits en español, con prefijo y `(#N)`, **sin co-autoría ni atribución a IA**. `git add` por ruta.
- Sin `--force` ni `--no-verify`. Nada directo a `develop` ni `main`. Un agente no mergea ni cierra issues.
- El repo es público: sin secretos, `.env`, datos reales ni detalles de vulnerabilidades sin corregir.
- Migraciones con `prisma migrate dev`, nunca `db push` contra una base compartida. Las pruebas no tocan la base de desarrollo.
- Lo que no esté decidido se pregunta; no se inventa.
- Lo que no se ejecutó se informa como "no verificado".
