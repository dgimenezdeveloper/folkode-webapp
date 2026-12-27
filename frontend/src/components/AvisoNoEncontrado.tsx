'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { textos } from '@/content/textos'
import { idiomaDe, rutaDe } from '@/i18n/rutas'

// Los 404 no reciben parámetros: el idioma sale de la dirección.
export default function AvisoNoEncontrado() {
  const locale = idiomaDe(usePathname() ?? '/')
  const t = textos(locale).noEncontrada

  return (
    <>
      <title>{`${t.pestana} | Folkode`}</title>
      <Navbar locale={locale} />
      <main className="min-h-[70vh] flex items-center justify-center px-4 pt-32 pb-24 bg-[var(--color-bg-base)] text-center">
        <div className="space-y-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-text-primary)]">{t.titulo}</h1>
          <p className="text-[var(--color-text-secondary)]">{t.detalle}</p>
          <Link href={rutaDe(locale, '/')} className="btn btn-primary px-6 py-3 text-sm">
            {t.volver}
          </Link>
        </div>
      </main>
      <Footer locale={locale} />
    </>
  )
}
