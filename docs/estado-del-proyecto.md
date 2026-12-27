# Estado del proyecto

Lo actualiza el Tech Lead con `/actualizar-estado`.

## 1. Última verificación
dom 27/12/2026, 13:45 (hora de Argentina), sobre `develop` 1a9a6af.

- `verificar-cambios.sh --todo`: lint, typecheck y pruebas de frontend, backend y scripts OK (sin build). `npm audit` no se volvió a correr.
- Sin PR abiertos. Desde la verificación anterior, el único mergeado sin entrada en `CHANGELOG.md` es #326 (solo este documento).
- El despliegue de `develop` 1a9a6af terminó bien; en producción, el sitio y `/api/health` responden.

## 2. Hito y sprint en curso

- F1 · Seguridad y leads: **cerrado** el 26/12 y publicado en `main` el 27/12 (#336).
- F2 · Backend sólido vence el 16/1/2027: quedan #222 y #223.
- Producción: frontend y backend corren en la VPS (#327). Los backups de producción se copian cifrados a Cloudflare R2 (#337: copia y restauración probadas a mano).

### Cola de issues

| Paso | Issues | Responsable | Motivo |
|---|---|---|---|
| 1 | #222 (P1) | agustin-ovejero | Destraba #228, #243 y #331 |
| En paralelo | #330, #335 (P2) | FedericoPaal | No dependen de #222 |
| En paralelo | #223 (P1), #236 (P2), #241 (P2) | agustin-ovejero, CelinaJP, SashaPorchia | #241 toca el formulario de proyecto, que #222 también modifica |
| 2 | #334 (P1) | dgimenezdeveloper | Conviene después de #222 y antes de cargar clientes reales |
| 3 | #331, después #332 y #333 (P1, P2, P2) | sin asignar | Rediseño del admin; #333 incluye #123 y #124 (FedericoPaal) |
| 4 | #228 (P1), después #235 y #238 (P2) | dgimenezdeveloper, sin asignar | #228 destraba #235 y #242 |
| A planificar | #233, #325, #329 (P2) | sin asignar | El copy de la landing espera los cambios que defina el Tech Lead |
| P3 | #243, #245, #242, #246, #311, #321, #324 | sin asignar | #243 espera a #222 y #242 a #228 |

#272 (P3) es el registro de hallazgos.

## 3. Alertas y bloqueos

- #228 ← #222 · #243 ← #222 · #331 ← #222 · #332 ← #331 · #333 ← #332 · #235 ← #228 · #242 ← #228.
- #222: 4 días en IN PROGRESS, sin PR; la rama está 115 commits detrás de `develop` y con conflictos.
- #236: 4 días en IN PROGRESS sin commits ni comentarios de CelinaJP.
- #327: en DONE en el tablero y abierta. Falta dar de baja Vercel.
- #186 está cerrada y figura en TO-DO en el tablero.

## 4. Decisiones pendientes

- Fecha para dar de baja Vercel y número de la primera versión etiquetada (#327).
- #329: qué hacer con las transacciones al cambiar el cliente de un proyecto.
- #324, a analizar después de la refactorización: cobros por proyecto (por sprint o en 3 pagos, más mantenimiento mensual) y aviso mensual de cada vencimiento por correo o WhatsApp, sin costo para Folkode. WhatsApp por la API de Meta cobra los avisos iniciados por la empresa (según fuentes de terceros, sin confirmar en la documentación de Meta).

### Decisiones tomadas
- 27/12, #327: `develop` publicado en `main` y el dominio apunta a la VPS.
- 27/12, #337: copia externa de los backups en R2, con retención de 90 días.
- 27/12, admin: ícono con el símbolo (#335), colores de la landing y menú plano (#331, #332).
- 27/12, #334: nombre y apellido obligatorios; empresa opcional.
- 26/12, #327: el frontend y el backend van a la VPS antes de publicar en `main`.
- 26/12, #222: definiciones de la matriz de roles publicadas en la issue.
- 26/12, #310: paga el cliente del proyecto. Con proyecto con cliente, la transacción sin cliente toma el suyo y una distinta se rechaza. Sin cliente en el proyecto, o sin proyecto, se permite.
- 26/12, #233: el Tech Lead da por autorizados los testimonios.
