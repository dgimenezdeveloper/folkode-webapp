# Constitución

Principios de Folkode WebApp. Solo la cambia el Tech Lead.

1. **El frontend no accede a la base de datos.** Todo dato pasa por la API del backend.
2. **Toda ruta privada exige autenticación y rol en el backend.**
3. **Toda entrada se valida en el servidor con `zod`**, y los errores salen con `AppError`.
4. **El esquema cambia solo con migraciones versionadas.**
5. **Sin secretos ni datos reales en el repo.** Es público.
6. **La interfaz está en español**, con contraste AA y usable a 360 px.

Los principios 2 y 3 todavía no se cumplen en todas las rutas. Rigen para lo nuevo; lo pendiente se resuelve en sus issues.

## Ante un conflicto
Manda esta constitución, después [`AGENTS.md`](../AGENTS.md) y después la issue. La contradicción se informa, no se resuelve en silencio.
