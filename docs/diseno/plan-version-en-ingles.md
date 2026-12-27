# Versión en inglés (#341)

Parte del trabajo de #238. El PR se abre después de que #238 se fusione.

## Decisiones
- `next-intl` solo para el ruteo y el proxy. Español sin prefijo y en las mismas direcciones; inglés bajo `/en`, con rutas traducidas (`/en/about`, `/en/projects/[slug]`).
- Sin detección del idioma del navegador ni cookie: el inglés se elige con el botón.
- Los textos van tipados en `src/content/textos/{es,en}.ts`; las páginas pasan `locale` a los componentes.
- Dos layouts raíz (`app/[locale]` y `app/admin`), cada uno con su `<html lang>`. Las direcciones que no coinciden con ninguna ruta las resuelve `global-not-found` en el servidor, con el idioma que deja el proxy; por eso no hay catch-all público (con él, el 404 llegaba vacío).
- El proxy aplica autenticación solo a `/admin` e idioma solo a lo público.
- El panel y los correos siguen en español. En inglés no se muestran los mensajes de la API.

## Pasos
1. Pruebas de rutas, proxy y páginas en inglés.
2. Rutas, proxy y layouts.
3. Textos y componentes.
4. SEO: canonical, `hreflang`, sitemap y JSON-LD.
5. Verificación en el build: 404, texto sin español en `/en`, desborde a 360/820/1024/1440 y acceso al admin.
