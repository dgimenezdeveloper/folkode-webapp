import type { Metadata } from 'next'
import { headers } from 'next/headers'
import AvisoNoEncontrado from '@/components/AvisoNoEncontrado'
import Documento from '@/components/Documento'
import { textos } from '@/content/textos'
import { esLocale, type Locale } from '@/i18n/rutas'
import { metadataRaiz } from '@/lib/seo'

export { viewport } from '@/components/Documento'

// El proxy deja el idioma en este encabezado. Sin él (rutas que no pasan por el proxy), español.
async function idiomaDelPedido(): Promise<Locale> {
  const valor = (await headers()).get('X-NEXT-INTL-LOCALE') ?? ''
  return esLocale(valor) ? valor : 'es'
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await idiomaDelPedido()
  // Solo título e íconos: la canónica y el `index` del sitio no van en un 404.
  return { title: `${textos(locale).noEncontrada.pestana} | Folkode`, icons: metadataRaiz(locale).icons }
}

// Direcciones que ninguna ruta resuelve. Se arma en el servidor, con su contenido y su `lang`.
export default async function NoEncontradaGlobal() {
  const locale = await idiomaDelPedido()
  return (
    <Documento lang={locale}>
      <AvisoNoEncontrado locale={locale} />
    </Documento>
  )
}
