import { defineRouting } from 'next-intl/routing'
import { LOCALES } from './rutas'

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: 'es',
  localePrefix: 'as-needed',
  // Las direcciones en español no cambian según el navegador: el inglés se elige con el botón.
  localeDetection: false,
  localeCookie: false,
  // El hreflang va en la metadata de cada página.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/nosotros': { es: '/nosotros', en: '/about' },
    '/proyectos': { es: '/proyectos', en: '/projects' },
    '/proyectos/[slug]': { es: '/proyectos/[slug]', en: '/projects/[slug]' },
  },
})
