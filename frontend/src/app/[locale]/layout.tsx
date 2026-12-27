import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Documento from '@/components/Documento'
import { esLocale, LOCALES } from '@/i18n/rutas'
import { metadataRaiz } from '@/lib/seo'

export { viewport } from '@/components/Documento'

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> }

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { locale } = await params
  return esLocale(locale) ? metadataRaiz(locale) : {}
}

export default async function LayoutPublico({ children, params }: Props) {
  const { locale } = await params
  if (!esLocale(locale)) notFound()
  return <Documento lang={locale}>{children}</Documento>
}
