'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { textos } from '@/content/textos'
import { idiomaDe } from '@/i18n/rutas'

type Props = { error: Error; reset: () => void; contenedor?: 'main' | 'div' }

export default function AvisoDeError({ error, reset, contenedor: Contenedor = 'main' }: Props) {
  const t = textos(idiomaDe(usePathname() ?? '/')).error

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Contenedor className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-bg-base)] text-center">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold text-[var(--color-text-primary)]">{t.titulo}</h1>
        <p className="text-[var(--color-text-secondary)]">{t.detalle}</p>
        <button type="button" onClick={reset} className="btn btn-primary px-6 py-3 text-sm">
          {t.reintentar}
        </button>
      </div>
    </Contenedor>
  )
}
