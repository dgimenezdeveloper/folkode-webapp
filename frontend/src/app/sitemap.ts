import type { MetadataRoute } from 'next'
import { alternativas, SITE_URL } from '@/lib/seo'
import { casos } from '@/content/casos'
import { LOCALES, rutaDe } from '@/i18n/rutas'

// Solo páginas públicas e indexables; el admin y el login quedan afuera.
const RUTAS: { ruta: string; prioridad: number; frecuencia: 'weekly' | 'monthly' }[] = [
  { ruta: '/', prioridad: 1, frecuencia: 'weekly' },
  { ruta: '/proyectos', prioridad: 0.8, frecuencia: 'monthly' },
  { ruta: '/nosotros', prioridad: 0.6, frecuencia: 'monthly' },
]

const absoluta = (ruta: string) => `${SITE_URL}${ruta}`

export default function sitemap(): MetadataRoute.Sitemap {
  const deCasos = casos.map(({ slug }) => ({ ruta: `/proyectos/${slug}`, prioridad: 0.7, frecuencia: 'monthly' as const }))
  return [...RUTAS, ...deCasos].flatMap(({ ruta, prioridad, frecuencia }) =>
    LOCALES.map((locale) => ({
      url: absoluta(rutaDe(locale, ruta)),
      changeFrequency: frecuencia,
      priority: prioridad,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(alternativas(locale, ruta).languages).map(([idioma, destino]) => [idioma, absoluta(destino)])
        ),
      },
    }))
  )
}
