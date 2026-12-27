# Landing y casos de estudio

Diseño acordado el 27/12/2026. Pendiente de aprobación.

## Para qué
El inicio tiene que hablarle a un posible cliente y mostrar trabajo real. La historia, el equipo y la Cruz Pampa no hacen falta en la primera visita.

## Objetivos
- Inicio más corto, con los casos de estudio arriba.
- Cada caso con página propia, como en dariogimenez.dev, con los colores y la tipografía de Folkode.
- Nada roto en celular (360 px), tablet (820 px) ni escritorio.

No entra: reescribir los textos de la landing (#233), leer los casos desde la API (#235), cambios en el admin o en la base.

## Enfoques
| Enfoque | A favor | En contra |
|---|---|---|
| **Casos en un archivo del frontend (elegido)** | Se puede hacer ya, sin depender de otras issues | Editar un caso exige un PR |
| Casos cargados desde el admin | Se editan sin programar | Requiere campos, migración y pantallas; se cruza con #222 y #228 |

El segundo queda para una issue posterior (ver «Para la issue del alta completa»). El archivo usa nombres de campo pensados para migrarlos sin rehacer las páginas.

## Páginas
- **Inicio:** portada → casos de estudio → servicios → cómo trabajamos → contacto.
- **`/nosotros`:** lo que ya tiene (historia, nombre, Cruz Pampa) más el equipo.
- **`/proyectos`:** «Casos de estudio» en tarjetas grandes y «Más proyectos» en lista (Geomuseo, Luminova, RadioGo, Andet, Mi Cocina Sin TACC, Moonlight).
- **`/proyectos/[slug]`:** nombre, qué es, problema, estado, rol, período, stack, «Qué construimos», «Qué sigue», capturas, contacto y enlace al siguiente caso. Con metadata, Open Graph y sitemap.

## Casos
| Caso | Estado | Imágenes |
|---|---|---|
| El Arca Gym | En producción | Panel, con nombres difuminados |
| Plataforma de logística | En curso, bajo confidencialidad | Ninguna captura; un diagrama genérico |
| MargenX | Producto propio | Sitio con el panel de márgenes |
| GymFlow | En curso: refactorización | Inicio de sesión de GymFlow (cada caso tiene una portada distinta) |

**Confidencialidad:** el cliente de la plataforma de logística no se nombra en la página, el código, las imágenes, los commits ni las issues.

## Ajustes encontrados al revisar
- En 820 px el menú no entra: el logo se pega a «Inicio» y varios textos se parten. El menú plegado tiene que usarse hasta el ancho de escritorio.
- En esa misma vista el correo del pie queda cortado.

## Decisiones tomadas por Claude, para revisar
- Los datos van en `frontend/src/content/casos.ts`, con su tipo.
- Sin videos en el repo (pesan 6 y 9 MB). MargenX lleva una imagen y el enlace a su sitio.
- Imágenes en WebP de hasta 300 KB (criterio de #238), copiadas del portfolio.
- El rol se redacta como equipo («Qué hicimos»). En MargenX se aclara que es un producto de un integrante del equipo.
- Se reutiliza #238 para este trabajo, ampliando su alcance. #236 (CelinaJP) toca las mismas secciones: hay que coordinar antes de empezar.

## Pruebas
- El inicio no muestra equipo ni historia; `/nosotros` sí.
- Cada caso responde en `/proyectos/[slug]`; un slug inexistente devuelve 404.
- El sitemap incluye los casos.
- Ningún texto ni nombre de archivo del frontend contiene el nombre del cliente confidencial (revisión manual, para no escribirlo en una prueba).
- Capturas en 360, 820 y 1440 px sin desborde horizontal.

## Para la issue del alta completa
Se resuelve después de #222. Hoy `Project` tiene: `title`, `slug`, `description`, `shortDesc`, `category`, `status`, `featured`, `demoUrl`, `liveUrl`, `githubUrl`, `technologies`, `clientId`, `images` (`url`, `alt`, `order`) y `sections`/`subsections`.

| Dato del caso | En la base | Falta |
|---|---|---|
| Nombre, qué es, problema | `title`, `shortDesc`, `description` | — |
| Stack y enlaces | `technologies`, `liveUrl`, `demoUrl`, `githubUrl` | — |
| Destacado | `featured` | — |
| Estado | `status` (en desarrollo, completado, mantenimiento, pausado) | Distinguir en producción, producto propio e investigación |
| Cliente o producto propio | `clientId` opcional | Campo de tipo |
| Rol del equipo | — | Texto |
| Qué construimos | `sections` (títulos y descripciones) | Lista simple de puntos |
| Qué sigue | — | Texto |
| Período | — | Fecha de inicio y de fin (opcional) |
| Confidencialidad | — | Marca de NDA y nombre público; la API pública no debe devolver el cliente |
| Capturas | `url`, `alt`, `order` | Ancho, alto y epígrafe |
| Video | — | Archivo, portada y texto alternativo |
| Publicación y orden | — | Borrador o publicado, y posición |

Pantallas: alta y edición de proyecto con todos esos campos, vista previa del caso y carga de imágenes (#242). La API pública y `/proyectos` pasan a leer de la base (#235).
