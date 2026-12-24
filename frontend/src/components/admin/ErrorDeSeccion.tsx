'use client'

import { useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, RefreshCw } from 'lucide-react'

/**
 * Pantalla de los `error.tsx` del panel. No muestra `error.message`: en producción Next lo reemplaza
 * por un texto técnico en inglés. El detalle queda en la consola.
 */
export function ErrorDeSeccion({
  seccion,
  error,
  reset,
}: {
  seccion: 'clientes' | 'finanzas' | 'proyectos'
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    console.error(`Error en ${seccion}:`, error)
  }, [seccion, error])

  const handleRetry = () => {
    startTransition(() => {
      router.refresh()
      reset()
    })
  }

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-[400px] bg-surface rounded-md shadow-card border border-border-subtle p-8 text-center"
    >
      <div className="w-14 h-14 bg-status-error/10 text-status-error rounded-full flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7" aria-hidden="true" />
      </div>

      <h2 className="text-xl font-display font-bold text-text-primary mb-2">Error al cargar {seccion}</h2>

      <p className="text-text-secondary mb-6 max-w-md text-sm leading-relaxed">
        No se pudieron cargar los datos. El servidor podría estar temporalmente fuera de servicio.
      </p>

      <button
        type="button"
        onClick={handleRetry}
        disabled={isPending}
        className="btn btn-primary text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <RefreshCw
          className={`w-4 h-4 transition-transform duration-300 ${isPending ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{isPending ? 'Reintentando...' : 'Intentar nuevamente'}</span>
      </button>
    </div>
  )
}
