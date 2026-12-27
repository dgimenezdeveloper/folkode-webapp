// Datos de SEO compartidos: URL canónica del sitio y datos estructurados (JSON-LD).
// La URL sale de NEXT_PUBLIC_SITE_URL para poder probar en previews; por defecto es la de producción.

import { EMAIL_DE_CONTACTO } from '@/lib/contacto'

const URL_POR_DEFECTO = 'https://www.folkode.com.ar'

// Acepta solo un origen https (sin ruta, query, hash ni credenciales); si no, usa la URL de producción.
export function normalizarUrl(valor: string | undefined): string {
  try {
    const url = new URL((valor ?? '').trim())
    const esOrigen =
      url.protocol === 'https:' &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password
    return esOrigen ? url.origin : URL_POR_DEFECTO
  } catch {
    return URL_POR_DEFECTO
  }
}

export const SITE_URL = normalizarUrl(process.env.NEXT_PUBLIC_SITE_URL)
export const SITE_NAME = 'Folkode'
export const SITE_DESCRIPTION =
  'Software factory colaborativa argentina. Desarrollamos aplicaciones web, plataformas de gestión, e-commerce y automatizaciones a la medida de tu proyecto.'

// Imagen para compartir en redes (logo cuadrado de 512×512).
export const OG_IMAGE = {
  url: '/images/folkode-icon-512.png',
  width: 512,
  height: 512,
  alt: 'Logo de Folkode',
}

// Perfiles oficiales (los mismos del pie de página).
export const PERFILES = [
  'https://github.com/FolkodeGroup',
  'https://www.linkedin.com/in/folkode',
  'https://www.instagram.com/fol.kode',
]

// Open Graph y Twitter de una página pública. Next.js fusiona la metadata de forma superficial:
// si la página define `openGraph` o `twitter`, reemplaza los del layout, así que se repiten los valores base.
export function metadataCompartido({
  titulo,
  descripcion,
  ruta,
}: {
  titulo: string
  descripcion: string
  ruta: string
}) {
  return {
    openGraph: {
      type: 'website' as const,
      locale: 'es_AR',
      siteName: SITE_NAME,
      title: titulo,
      description: descripcion,
      url: ruta,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary' as const,
      title: titulo,
      description: descripcion,
      images: [OG_IMAGE.url],
    },
  }
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: 'Folkode Group',
    url: SITE_URL,
    logo: `${SITE_URL}${OG_IMAGE.url}`,
    description: SITE_DESCRIPTION,
    email: EMAIL_DE_CONTACTO,
    areaServed: 'AR',
    knowsLanguage: 'es-AR',
    sameAs: PERFILES,
  }
}

export function webSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'es-AR',
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}
