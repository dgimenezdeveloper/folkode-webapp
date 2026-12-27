// Rutas públicas por idioma. El español no lleva prefijo; el inglés va bajo /en.
export const LOCALES = ['es', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const esLocale = (valor: string): valor is Locale => (LOCALES as readonly string[]).includes(valor)

export const idiomaDe = (pathname: string): Locale => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'es')

/** Traduce una ruta interna (la del español, con ancla opcional) al idioma pedido. */
export function rutaDe(locale: Locale, ruta: string): string {
  if (locale === 'es') return ruta
  const [camino, ancla] = ruta.split('#')
  const traducido = camino.replace(/^\/proyectos(?=\/|$)/, '/projects').replace(/^\/nosotros$/, '/about')
  return `/en${traducido === '/' ? '' : traducido}${ancla ? `#${ancla}` : ''}`
}

/** A dónde lleva el botón de idioma desde la dirección actual. */
export function otroIdioma(pathname: string): { locale: Locale; href: string } {
  const locale: Locale = idiomaDe(pathname) === 'es' ? 'en' : 'es'
  // Al prerenderizar, el español llega como /es/...
  const sinPrefijo = pathname.replace(/^\/(es|en)(?=\/|$)/, '') || '/'
  const interna = sinPrefijo.replace(/^\/projects(?=\/|$)/, '/proyectos').replace(/^\/about$/, '/nosotros')
  const conocida = /^\/($|nosotros$|proyectos(\/[^/]+)?$)/.test(interna)
  return { locale, href: rutaDe(locale, conocida ? interna : '/') }
}
