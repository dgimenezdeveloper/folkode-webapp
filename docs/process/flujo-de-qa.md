# Flujo de QA

Responsable: `agustin-ovejero`. El Tech Lead cubre cuando QA no está o cuando el PR es de QA.

## Cuándo entra un PR
Al abrirlo (no en borrador) queda con `needs-qa` y la tarjeta pasa a **CODE REVIEW**.

## Qué se prueba
1. Los criterios de aceptación de la issue, uno por uno.
2. Un caso de error o de borde por criterio.
3. Si hay pantallas: celular (360 px) y escritorio, teclado y foco visible.
4. Que no se haya roto lo vecino.

## Dónde
El backend no está desplegado: un preview de Vercel solo permite probar el frontend.

| Qué se prueba | Dónde |
|---|---|
| Frontend que no necesita el backend (landing, estilos, responsividad, accesibilidad) | Preview de Vercel del PR |
| Login, panel de administración, API o base de datos | En local, con backend y una base propia, siguiendo «Cómo se probó» del PR |

Quien implementa escribe en el PR los pasos para probar en local: datos que hay que cargar, variables nuevas y recorrido.

Los previews están protegidos. La primera vez, QA entra con su cuenta de Vercel al enlace del preview, pide acceso (*Request access*) y el dueño del proyecto lo aprueba. El plan Hobby admite un solo usuario externo. No se desactiva la protección.

En local:

```bash
git fetch origin && git checkout <rama-del-PR>
cd backend && npm ci && npm run dev      # otra terminal
cd frontend && npm ci && npm run dev
```

Solo con datos ficticios.

## Cómo se registra
En el PR, **Review changes**:
- **Approve:** `qa-approved` y la tarjeta pasa a **QA STAGING**.
- **Request changes:** `qa-rejected` y vuelve a **IN PROGRESS**. Quien corrige pide **Re-request review**.

El comentario usa el formato de [`revision-de-prs.md`](revision-de-prs.md): qué se probó, qué no, y los hallazgos.

**Si entran commits después de aprobar, la aprobación no se anula sola:** quien los empuja vuelve a pedir revisión.

## Relación con el merge
- A `develop`: hace falta 1 aprobación, el check en verde y las conversaciones resueltas. La aprobación de QA cuenta. Mergean solo `dgimenezdeveloper` y `FolkodeGroup`.
- A `main`: PR de `develop` a `main` con aprobación de un code owner. Antes, QA prueba en `develop` lo que entra. Publicado, el Tech Lead etiqueta `vX.Y.Z`. Vercel publica `main`.

## Cuando exista staging
QA pasa a validar en el entorno de staging después del merge a `develop`, en lugar de en local, y **QA STAGING** pasa a significar "aprobada y esperando el merge o el despliegue". Hay que definir datos de prueba, quién despliega y cómo se reabre una issue que falla ahí.
