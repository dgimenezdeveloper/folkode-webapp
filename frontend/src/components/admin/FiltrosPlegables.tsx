'use client'

import { useId, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

/** En el celular los filtros quedan detrás de un botón; desde `md` se ven siempre. */
export function FiltrosPlegables({ activos, children }: { activos: number; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false)
  const id = useId()

  return (
    <>
      {/* `.btn` fija `display` y le gana a `md:hidden`: se oculta el contenedor. */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls={id}
          className="btn btn-sm btn-outline w-full"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          {activos > 0 ? `Filtrar (${activos})` : 'Filtrar'}
        </button>
</div>
      <div id={id} className={abierto ? 'mt-3 md:mt-0' : 'hidden md:block'}>
        {children}
      </div>
    </>
  )
}
