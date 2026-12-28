// Datos de SEO compartidos: URL canónica del sitio y datos estructurados (JSON-LD).
// La URL sale de NEXT_PUBLIC_SITE_URL para poder probar en previews; por defecto es la de producción.

import type { Metadata } from 'next'
import { textos } from '@/content/textos'
import { rutaDe, type Locale } from '@/i18n/rutas'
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
export const SITE_DESCRIPTION = textos('es').seo.sitio.descripcion

const OG_LOCALE: Record<Locale, string> = { es: 'es_AR', en: 'en_US' }
const IDIOMA: Record<Locale, string> = { es: 'es-AR', en: 'en' }
const imagenOg = (locale: Locale) => ({ ...OG_IMAGE, alt: textos(locale).nav.logo })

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
  locale = 'es',
}: {
  titulo: string
  descripcion: string
  ruta: string
  locale?: Locale
}) {
  return {
    openGraph: {
      type: 'website' as const,
      locale: OG_LOCALE[locale],
      siteName: SITE_NAME,
      title: titulo,
      description: descripcion,
      url: ruta,
      images: [imagenOg(locale)],
    },
    twitter: {
      card: 'summary' as const,
      title: titulo,
      description: descripcion,
      images: [OG_IMAGE.url],
    },
  }
}

export function organizationJsonLd(locale: Locale = 'es') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: 'Folkode Group',
    url: SITE_URL,
    logo: `${SITE_URL}${OG_IMAGE.url}`,
    description: textos(locale).seo.sitio.descripcion,
    email: EMAIL_DE_CONTACTO,
    areaServed: 'AR',
    knowsLanguage: ['es-AR', 'en'],
    sameAs: PERFILES,
  }
}

export function webSiteJsonLd(locale: Locale = 'es') {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: IDIOMA[locale],
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

/** Canonical y hreflang de una página; `ruta` es la interna (la del español). */
export function alternativas(locale: Locale, ruta: string) {
  return {
    canonical: rutaDe(locale, ruta),
    languages: { 'es-AR': ruta, en: rutaDe('en', ruta), 'x-default': ruta },
  }
}

/** Metadata completa de una página pública. */
export function metadataDeRuta(
  locale: Locale,
  ruta: string,
  { titulo, descripcion, compartido }: { titulo: Metadata['title']; descripcion: string; compartido: string }
): Metadata {
  return {
    title: titulo,
    description: descripcion,
    alternates: alternativas(locale, ruta),
    ...metadataCompartido({ titulo: compartido, descripcion, ruta: rutaDe(locale, ruta), locale }),
  }
}

export function metadataDe(locale: Locale, pagina: 'inicio' | 'nosotros' | 'proyectos'): Metadata {
  const { titulo, descripcion } = textos(locale).seo[pagina]
  const inicio = pagina === 'inicio'
  return metadataDeRuta(locale, inicio ? '/' : `/${pagina}`, {
    titulo: inicio ? { absolute: titulo } : titulo,
    descripcion,
    compartido: inicio ? titulo : `${titulo} | ${SITE_NAME}`,
  })
}

/** Valores por defecto de los layouts raíz. */
export function metadataRaiz(locale: Locale): Metadata {
  const { titulo, descripcion } = textos(locale).seo.sitio
  const inicio = rutaDe(locale, '/')
  return {
    title: { default: titulo, template: `%s | ${SITE_NAME}` },
    description: descripcion,
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    alternates: { canonical: inicio },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale],
      siteName: SITE_NAME,
      title: titulo,
      description: descripcion,
      url: inicio,
      images: [imagenOg(locale)],
    },
    twitter: { card: 'summary', title: titulo, description: descripcion, images: [OG_IMAGE.url] },
    icons: { icon: '/icon.png', shortcut: '/favicon-16x16.png', apple: '/apple-touch-icon.png' },
    manifest: '/site.webmanifest',
  }
}
