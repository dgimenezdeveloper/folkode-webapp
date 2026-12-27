# Estado del proyecto

Lo actualiza el Tech Lead con `/actualizar-estado`.

## 1. Última verificación
sáb 26/12/2026, 11:51 (hora de Argentina), sobre `develop` c46940a.

- `verificar-cambios.sh --todo`: lint, typecheck y pruebas de frontend, backend y scripts OK (sin build).
- `npm ci` en frontend y backend: 0 vulnerabilidades.
- Al verificar no había PR abiertos; después se abrió #323 (#310), ya mergeado.

Cola y alertas relevadas el 26/12 a las 21:07 sobre `develop` 5a430c2.

## 2. Hito y sprint en curso

- F1 · Seguridad y leads: **cerrado** el 26/12. `develop` todavía no llegó a `main`, que está 428 commits detrás (`develop` 5a430c2).
- F2 · Backend sólido vence el 16/1/2027: quedan #222 y #223.

### Cola de issues

| Paso | Issues | Responsable | Motivo |
|---|---|---|---|
| 0 | #327: desplegar en la VPS y recién después publicar `develop` en `main` (PR #328 abierto, espera revisión) | dgimenezdeveloper | Sin backend desplegado, publicar no entrega F1 |
| 1 | #222 (P1) | agustin-ovejero | Destraba #228 y #243 |
| En paralelo | #223 (P1), #236 (P2), #321 (P3) | agustin-ovejero, CelinaJP, sin asignar | No dependen de #222 |
| En paralelo | #233 (P2) | sin asignar | Testimonios ya autorizados |
| 2 | #228 (P1) | dgimenezdeveloper | Destraba #235 y #242 |
| 3 | #241, después #123 y #124 juntas (P2) | SashaPorchia, FedericoPaal | Tocan archivos que #222 también modifica |
| 4 | #235, después #238 (P2) | sin asignar | Comparten la sección de proyectos |
| A planificar | #325 (P2) | sin asignar | Vencimientos de dominios, VPS y gastos fijos |
| A planificar | #329 (sin prioridad) | sin asignar | Falta decidir qué pasa con las transacciones al cambiar el cliente de un proyecto |
| P3 | #243, #245, #242, #311, #246, #324 | sin asignar | #243 espera a #222 y #242 a #228 |

#272 (P3) es el registro de hallazgos.

## 3. Alertas y bloqueos

- #228 ← #222 · #235 ← #228 · #242 ← #228 · #243 ← #222.
- #222: subió ajustes el 26/12, todavía sin PR; la rama sigue atrasada respecto de `develop` y con conflictos.
- #236: en IN PROGRESS y la rama no tiene commits propios.
- #186 está cerrada y figura en TO-DO en el tablero.
- El backend no está desplegado y el formulario de contacto de `main` responde "enviado" sin guardar el mensaje (#327).

## 4. Decisiones pendientes

- Fecha del pase a la VPS y de la publicación en `main` (#327).
- #329: qué hacer con las transacciones al cambiar el cliente de un proyecto.
- #324, a analizar después de la refactorización: cobros por proyecto (por sprint o en 3 pagos, más mantenimiento mensual) y aviso mensual de cada vencimiento por correo o WhatsApp, sin costo para Folkode. WhatsApp por la API de Meta cobra los avisos iniciados por la empresa (según fuentes de terceros, sin confirmar en la documentación de Meta).

### Decisiones tomadas
- 26/12, #327: el frontend y el backend van a la VPS antes de publicar en `main`.
- 26/12, #222: definiciones de la matriz de roles publicadas en la issue.
- 26/12, #310: paga el cliente del proyecto. Con proyecto con cliente, la transacción sin cliente toma el suyo y una distinta se rechaza. Sin cliente en el proyecto, o sin proyecto, se permite.
- 26/12, #233: el Tech Lead da por autorizados los testimonios.
