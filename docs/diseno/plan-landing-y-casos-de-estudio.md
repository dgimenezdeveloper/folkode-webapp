# Landing y casos de estudio: plan de implementación

> Para agentes: ejecutar con `superpowers:executing-plans` o `superpowers:subagent-driven-development`, tarea por tarea.

**Objetivo:** inicio más corto, con cuatro casos de estudio que tienen página propia; el equipo pasa a `/nosotros`.

**Arquitectura:** los casos viven en `frontend/src/content/casos.ts`. El inicio, `/proyectos`, `/proyectos/[slug]` y el sitemap leen de ahí. Sin backend ni base.

**Stack:** Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 4, Jest + Testing Library.

**Diseño:** `docs/diseno/landing-y-casos-de-estudio.md`. **Issue:** #238.

## Restricciones
- Textos en español, voz de equipo («Qué hicimos»).
- El cliente de la plataforma de logística no se nombra en código, textos, nombres de archivo, commits ni PR.
- Imágenes WebP de hasta 300 KB en `frontend/public/images/casos/<slug>/`; `public/` sigue bajo 10 MB. Sin videos.
- Colores solo con las variables de `globals.css`; contraste AA; foco visible.
- `app/proyectos/page.tsx` conserva el texto `priority={indice === 0}` (lo exige `assets-publicos.test.ts`).
- Commits con `(#238)`, sin atribución a IA, `git add` por ruta.
- Antes de empezar: coordinar con CelinaJP (#236 toca las mismas secciones).

## Puntos a revisar
- Slug inexistente o con mayúsculas en `/proyectos/X`: 404 (tarea 3).
- Caso sin capturas, sin enlace o sin «Qué sigue»: la página no deja huecos ni títulos vacíos (tarea 3).
- Enlaces viejos a `/#equipo` o `/#nosotros`: el menú y el pie no apuntan a secciones que ya no existen (tarea 1).
- Correo y nombres largos a 360 y 820 px: sin desborde (tarea 4).
- El enlace «Ver casos de éxito» de la portada (`#proyectos`) sigue llegando a la sección (tarea 2).

---

### Tarea 1: Equipo en `/nosotros`, fuera del inicio
**Archivos:** modificar `src/app/page.tsx`, `src/app/nosotros/page.tsx`; borrar `src/components/sections/History.tsx`; crear `src/__tests__/landing.test.tsx`.

- [ ] Prueba: `el inicio no muestra equipo ni historia`: al renderizar `Home` no hay encabezados `Quiénes hacemos Folkode` ni `Nuestra Historia`. `/nosotros muestra el equipo`: hay `Quiénes hacemos Folkode`. `el menú y el pie no apuntan a secciones quitadas`: ningún `href` es `/#equipo` ni `/#nosotros`.
- [ ] `npm test -- landing` → falla.
- [ ] Quitar `<Team />` y `<History />` del inicio; poner `<Team />` en `/nosotros` después de la Cruz Pampa; sumar «equipo» a `DESCRIPCION`.
- [ ] `npm test -- landing` → pasa.
- [ ] Commit `funcionalidad: mover equipo e historia a /nosotros (#238)`.

### Tarea 2: Contenido de los casos y sección del inicio
**Archivos:** crear `src/content/casos.ts`, `public/images/casos/{el-arca-gym/panel.webp,margenx/landing.webp}`, `src/__tests__/casos.test.tsx`; modificar `src/components/sections/Projects.tsx`, `src/app/page.tsx`.

**Produce:**
```ts
export type EstadoDeCaso = 'En producción' | 'En curso' | 'Producto propio'
export interface Captura { src: string; alt: string; ancho: number; alto: number }
export interface Caso {
  slug: string; nombre: string; queEs: string; problema: string
  estado: EstadoDeCaso; rol: string; periodo: string; stack: string[]
  queHicimos: string[]; queSigue?: string; capturas: Captura[]
  enlace?: string; confidencial?: boolean
}
export const casos: Caso[]
export function buscarCaso(slug: string): Caso | undefined
```

**Datos** (partir de las entradas homónimas de `personales/portafolio-daseg/src/content/es.ts`: `what`→`queEs`, `context`→`problema`, `built`→`queHicimos`, `next`→`queSigue`, `stack`, `period`):

| slug | nombre | estado | rol | imagen |
|---|---|---|---|---|
| `el-arca-gym` | El Arca Gym | En producción | Desarrollo full-stack y conducción técnica | `panel.webp` 1600×779 |
| `plataforma-logistica` | Plataforma de logística | En curso | Arquitectura, modelo de datos e infraestructura | ninguna, `confidencial: true` |
| `margenx` | MargenX | Producto propio | Producto de un integrante del equipo | `landing.webp` 1188×843, `enlace: 'https://dev.margenx.tech'` |
| `gymflow` | GymFlow | En curso | Refactorización a producto multi-gimnasio | la de El Arca Gym; `alt` empieza con «Punto de partida:» |

- [ ] Pruebas: `hay cuatro casos con slug único`; `solo la plataforma de logística es confidencial y no tiene capturas ni enlace`; `cada captura existe en public/ y pesa hasta 300 KB`; `el inicio enlaza cada caso a /proyectos/<slug>` dentro de la sección `#proyectos`, titulada `Casos de estudio`.
- [ ] `npm test -- casos` → falla.
- [ ] Escribir `casos.ts`, copiar las dos imágenes y reescribir `Projects` con los cuatro casos en dos columnas (una en celular). En el inicio, `<Projects />` va justo después de `<Hero />`.
- [ ] `npm test -- casos assets-publicos` → pasa.
- [ ] Commit `funcionalidad: casos de estudio en el inicio (#238)`.

### Tarea 3: `/proyectos`, página de cada caso y sitemap
**Archivos:** crear `src/app/proyectos/[slug]/page.tsx`, `src/components/casos/{TarjetaDeCaso,DiagramaGenerico}.tsx`; modificar `src/app/proyectos/page.tsx`, `src/app/sitemap.ts`, `src/components/sections/Projects.tsx` (usar `TarjetaDeCaso`); pruebas en `casos.test.tsx`.

**Produce:** `TarjetaDeCaso({ caso, prioridad }: { caso: Caso; prioridad?: boolean })`. La página exporta `dynamicParams = false`, `generateStaticParams(): { slug: string }[]` y `generateMetadata({ params }: { params: Promise<{ slug: string }> })` con `metadataCompartido`.

- [ ] Pruebas: `generateStaticParams devuelve los cuatro slugs`; `un slug inexistente o en mayúsculas llama a notFound`; `el caso muestra estado, rol, período, stack y "Qué hicimos"`; `sin queSigue ni enlace no aparecen "Qué sigue" ni "Ver sitio"`; `la logística muestra el diagrama y el aviso de confidencialidad, sin <img>`; `/proyectos separa "Casos de estudio" de "Más proyectos"` (los seis actuales); `el sitemap incluye /proyectos/<slug>` de cada caso.
- [ ] `npm test -- casos` → falla.
- [ ] Implementar. «Más proyectos» es una lista (nombre, qué es, stack, «Visitar sitio») con los datos que hoy tiene la página. Cada caso termina con contacto y enlace al siguiente.
- [ ] `npm test -- casos seo proyectos assets-publicos` → pasa.
- [ ] Commit `funcionalidad: página de cada caso de estudio (#238)`.

### Tarea 4: Menú en tablet, pie y cierre
**Archivos:** modificar `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`, `CHANGELOG.md`; pruebas en `landing.test.tsx`.

- [ ] Prueba: `el menú se pliega por debajo de 1024 px`: el botón `Abrir menú` tiene la clase `lg:hidden` y no `md:hidden`.
- [ ] `npm test -- landing` → falla.
- [ ] En `Navbar`, cambiar los cuatro `md:` de visibilidad por `lg:`. En `Footer`, la grilla pasa a `sm:grid-cols-2 lg:grid-cols-4` y el correo lleva `break-all`. En el menú, «Proyectos» sigue en `/#proyectos`.
- [ ] Sumar la entrada en `CHANGELOG.md` → `[Unreleased]` y commitear `fix: plegar el menú en tablet y evitar el corte del correo (#238)`.
- [ ] `VERIFICAR_BUILD=1 bash scripts/verificar-cambios.sh origin/develop` → `Verificación OK.`
- [ ] Con `npm run dev`, capturar `/`, `/nosotros`, `/proyectos` y un caso en 360, 820 y 1440 px: sin desborde horizontal ni textos cortados. Mostrarle las capturas a Darío antes del push.
- [ ] Revisar a mano que el nombre del cliente confidencial no aparezca en `git diff origin/develop`.
