---
description: Releva el estado real del repo y del tablero y actualiza docs/estado-del-proyecto.md (no publica nada)
argument-hint: [nombre del hito]
model: sonnet
---

# /actualizar-estado

## Reglas
- No publicás nada en GitHub, no commiteás, no cambiás de rama. Solo modificás `docs/estado-del-proyecto.md`.
- Cada dato sale de un comando o de un archivo; lo demás es "no verificado". Antigüedad y alertas las calcula el script: no las rehagas.
- Mostrá fecha y hora (`date`).

## Pasos
1. `gh auth status`, `git fetch origin`, `git status --short`.
2. `bash scripts/estado/relevar.sh $ARGUMENTS`: issues y PR abiertos, antigüedad y alertas.
3. `bash scripts/verificar-cambios.sh --todo` (si ya hay sello sobre este código, no repite).
4. PR mergeados desde la última verificación sin entrada en `CHANGELOG.md`.
5. Actualizá `docs/estado-del-proyecto.md` sin cambiar su estructura y mostrá `git diff` de ese archivo.
6. Entregá: instantánea, tabla de issues en curso, PR esperando, alertas, resultado de la verificación y qué habría que cambiar en otros archivos.
