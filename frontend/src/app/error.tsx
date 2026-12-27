'use client'

import { useEffect } from 'react'

export default function ErrorDePagina({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-bg-base)] text-center">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold text-[var(--color-text-primary)]">Algo salió mal</h1>
        <p className="text-[var(--color-text-secondary)]">No pudimos mostrar esta página. Probá de nuevo en un momento.</p>
        <button type="button" onClick={reset} className="btn btn-primary px-6 py-3 text-sm">
          Reintentar
        </button>
      </div>
    </main>
  )
}
