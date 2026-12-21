import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

// Solo páginas públicas e indexables; el admin y el login quedan afuera.
const RUTAS: { ruta: string; prioridad: number; frecuencia: 'weekly' | 'monthly' }[] = [
  { ruta: '/', prioridad: 1, frecuencia: 'weekly' },
  { ruta: '/proyectos', prioridad: 0.8, frecuencia: 'monthly' },
  { ruta: '/nosotros', prioridad: 0.6, frecuencia: 'monthly' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return RUTAS.map(({ ruta, prioridad, frecuencia }) => ({
    url: ruta === '/' ? `${SITE_URL}/` : `${SITE_URL}${ruta}`,
    changeFrequency: frecuencia,
    priority: prioridad,
  }))
}
