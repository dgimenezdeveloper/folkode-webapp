# Estado del proyecto

Lo actualiza el Tech Lead con `/actualizar-estado`.

## 1. Última verificación
mar 29/12/2026, 07:11 (hora de Argentina), sobre `develop` 36b9145. Actualizado el 30/12, 07:10, después de fusionar #351 (3e98c88), sin repetir las pruebas locales.

- `verificar-cambios.sh --todo`: lint, typecheck y pruebas de frontend, backend y scripts OK (sin build). `npm ci` informó 0 vulnerabilidades en ambos paquetes.
- Sin PR abiertos. Todos los PR mergeados desde la verificación anterior que cierran una issue figuran en `CHANGELOG.md`; #339 y #340 (documentación) no llevan entrada.
- El despliegue de `develop` 3e98c88 a dev terminó bien. El Tech Lead probó dev y no informó problemas sin issue. Producción no se volvió a probar.
- `develop` (3e98c88) está 112 commits delante de `main`. Hasta 36b9145 no había cambios de Prisma ni variables de entorno nuevas para producción.

## 2. Hito y sprint en curso

- F1 · Seguridad y leads: cerrado y publicado en `main`.
- F2 · Backend sólido (vence el 16/1/2027): sin issues abiertas. Falta publicarlo en `main`.
- Producción: frontend y backend corren en la VPS (#327). Los backups de producción se copian cifrados a Cloudflare R2 (#337: copia y restauración probadas a mano).
- Cerradas desde el 27/12: #123, #222, #223, #233, #236, #238, #245, #331, #335 y #341.
- Publicación `develop` → `main`: pospuesta por el Tech Lead. Antes hay que probar dev (landing, inglés, usuario EDITOR, reportes y CSV en Excel: no verificado) y revisar el último backup de producción (no verificado).

### Cola de issues

Orden propuesto, sin confirmar: #228 → #334 → #332 → #333 → #329 → #235 → #325 → #324 → #243 → #242 → #311, #321, #272 → #246.

| Issues | Responsable | Nota |
|---|---|---|
| #228 (P1) | dgimenezdeveloper | Destraba #235 y #242 |
| #334 (P1) | dgimenezdeveloper | Antes de cargar clientes reales |
| #332, #333 (P2) | sin asignar | En ese orden. #333 incluye #124 (FedericoPaal) |
| #330, #124 (P2) | FedericoPaal | Sin rama |
| #241 (P2) | SashaPorchia | Sin rama |

#272 (P3) es el registro de hallazgos.

## 3. Alertas y bloqueos

- #333 ← #332 · #235 ← #228 · #242 ← #228.
- #335 (fusionada en #350): la app instalada funciona en el celular del Tech Lead; falta probar la otra plataforma (Android o iOS). En producción sigue instalándose la landing hasta publicar en `main`.
- #186 está cerrada y figura en TO-DO en el tablero.
- Falta dar de baja Vercel; #327 está cerrada y ninguna issue abierta lo sigue.

## 4. Decisiones pendientes

- Fecha para dar de baja Vercel.
- #329: qué hacer con las transacciones al cambiar el cliente de un proyecto.
- #324, a analizar después de la refactorización: cobros por proyecto (por sprint o en 3 pagos, más mantenimiento mensual) y aviso mensual de cada vencimiento por correo o WhatsApp, sin costo para Folkode. WhatsApp por la API de Meta cobra los avisos iniciados por la empresa (según fuentes de terceros, sin confirmar en la documentación de Meta).

### Decisiones tomadas
- 27/12, #327: `develop` publicado en `main` y el dominio apunta a la VPS. Primera versión etiquetada: `v1.0.0`.
- 27/12, #337: copia externa de los backups en R2, con retención de 90 días.
- 27/12, admin: ícono con el símbolo (#335), colores de la landing y menú plano (#331, #332).
- 27/12, #334: nombre y apellido obligatorios; empresa opcional.
- 26/12, #327: el frontend y el backend van a la VPS antes de publicar en `main`.
- 26/12, #222: definiciones de la matriz de roles publicadas en la issue.
- 26/12, #310: paga el cliente del proyecto. Con proyecto con cliente, la transacción sin cliente toma el suyo y una distinta se rechaza. Sin cliente en el proyecto, o sin proyecto, se permite.
- 26/12, #233: el Tech Lead da por autorizados los testimonios.
