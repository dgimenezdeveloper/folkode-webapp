# Revisión de pull requests

Única fuente del formato y de los criterios. Vale para personas y para `/revisar-pr`.

## Veredictos
| Veredicto | Condición |
|---|---|
| ✅ Aprobado | B=0 e I=0 |
| ✅ Aprobado con condiciones | B=0 e I≥1 |
| ❌ Cambios solicitados | B≥1 |

## Severidades e IDs
ID: `[RV<PR>-<S><n>]`, por ejemplo `[RV255-B1]`. Un ID publicado no se renumera.
- **B, bloqueante:** criterio de la issue incumplido, secreto en el código, CI en rojo, falla de seguridad, cambio sin justificar en un archivo compartido (CI, `package.json`, esquema Prisma), un cambio en `frontend/` o `backend/` sin entrada en `CHANGELOG.md`, un documento protegido modificado por alguien que no es el Tech Lead (salvo que la issue lo pida), información falsa en la descripción.
- **I, importante:** no impide mergear; si queda sin corregir, se registra.
- **M, menor:** mejora que no impide mergear.

`/revisar-pr` corrige todos los hallazgos abiertos, cualquiera sea su severidad; las excepciones están en el comando.

## Plantilla
```markdown
## Review — <título> (Issue #N / PR #M)
**Veredicto: …** <motivo en una frase>
**Resumen: B=0 · I=0 · M=0**

### Alcance y método
- Alcance verificado: …
- Pruebas ejecutadas: <comando> → <resultado>
- No verificado: …

### [RV<M>-B1] <título>
Qué pasa, dónde (archivo:línea), por qué importa. **Acción:** …

### Menores
- **[RV<M>-M1]** …

### Verificado
- …
```
En una re-revisión se agrega una tabla `ID · estado · evidencia` con todos los hallazgos anteriores.

## Qué se revisa
1. **Alcance:** cada archivo tocado es correcto, necesario y está explicado.
2. **Criterios de aceptación** de la issue, contra el código y ejecutando lo que se pueda.
3. **Seguridad:** sin secretos ni datos reales; rutas del backend con autenticación y rol; entradas validadas con zod; sin dependencias vulnerables nuevas.
4. **Arquitectura:** el frontend no accede a la base; errores del backend con `AppError`.
5. **Calidad:** sin `any` ni código muerto; estados de carga, error y vacío.
6. **Pruebas:** la lógica nueva tiene prueba, con caso de error.
7. **Interfaz:** 360 px, contraste AA, foco visible, textos en español.
8. **Descripción y commits:** veraces, en español, con `(#N)` y sin atribución a IA.

Una afirmación vale solo si se contrastó con el código o con un comando. Lo demás es "no verificado".

## Documentos protegidos
Los cambia solo el Tech Lead (`dgimenezdeveloper`): `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/constitution.md`, `docs/process/`, `docs/estado-del-proyecto.md`, `.github/`, `.githooks/`, `scripts/` y `.claude/commands/`.

Los README, `docs/diseno/` y `CHANGELOG.md` son libres. Si un cambio necesita tocar un protegido y la issue no lo pide, el texto propuesto va en la descripción del PR.

## Antes de pedir revisión
Quien implementa recorre la lista anterior y corre `bash scripts/verificar-cambios.sh`.

## Registro de hallazgos importantes
Una issue por sprint, `[RV-S<n>] Hallazgos pendientes del Sprint <n>`. Cada PR con hallazgos I suma un comentario con `ID · tema · estado · enlace`. Un I que sea un riesgo de seguridad o bloquee una issue planificada se convierte en issue propia.

## Publicación
Los pedidos de cambios y las aprobaciones se registran como review del PR. Nadie mergea, cierra ni mueve tarjetas desde una revisión.
