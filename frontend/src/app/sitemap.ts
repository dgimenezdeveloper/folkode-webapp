import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'
import { casos } from '@/content/casos'

// Solo páginas públicas e indexables; el admin y el login quedan afuera.
const RUTAS: { ruta: string; prioridad: number; frecuencia: 'weekly' | 'monthly' }[] = [
  { ruta: '/', prioridad: 1, frecuencia: 'weekly' },
  { ruta: '/proyectos', prioridad: 0.8, frecuencia: 'monthly' },
  { ruta: '/nosotros', prioridad: 0.6, frecuencia: 'monthly' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const deCasos = casos.map(({ slug }) => ({ ruta: `/proyectos/${slug}`, prioridad: 0.7, frecuencia: 'monthly' as const }))
  return [...RUTAS, ...deCasos].map(({ ruta, prioridad, frecuencia }) => ({
    url: ruta === '/' ? `${SITE_URL}/` : `${SITE_URL}${ruta}`,
    changeFrequency: frecuencia,
    priority: prioridad,
  }))
}
