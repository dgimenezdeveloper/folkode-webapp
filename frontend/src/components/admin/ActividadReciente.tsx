'use client'

import { useRef, useState } from 'react'

const PESTANAS = [
  { id: 'proyectos', nombre: 'Proyectos' },
  { id: 'transacciones', nombre: 'Transacciones' },
] as const

/** En el celular alterna las dos listas con pestañas; desde `md` se ven en dos columnas. */
export function ActividadReciente({ proyectos, transacciones }: { proyectos: React.ReactNode; transacciones: React.ReactNode }) {
  const [activa, setActiva] = useState<(typeof PESTANAS)[number]['id']>('proyectos')
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const contenidos = { proyectos, transacciones }

  const alTeclear = (e: React.KeyboardEvent, indice: number) => {
    const paso = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!paso) return
    e.preventDefault()
    const siguiente = (indice + paso + PESTANAS.length) % PESTANAS.length
    setActiva(PESTANAS[siguiente].id)
    botones.current[siguiente]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label="Actividad reciente" className="md:hidden grid grid-cols-2 gap-1 p-1 mb-3 rounded-md border border-border-subtle bg-surface">
        {PESTANAS.map(({ id, nombre }, indice) => (
          <button
            key={id}
            ref={(boton) => { botones.current[indice] = boton }}
            type="button"
            role="tab"
            id={`pestana-${id}`}
            aria-selected={activa === id}
            aria-controls={`panel-${id}`}
            tabIndex={activa === id ? 0 : -1}
            onClick={() => setActiva(id)}
            onKeyDown={(e) => alTeclear(e, indice)}
            className={`min-h-11 rounded-sm text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss ${
              activa === id ? 'bg-brand-moss text-text-inverse' : 'text-text-secondary'
            }`}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5 lg:gap-10">
        {PESTANAS.map(({ id }) => (
          <div key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`pestana-${id}`} className={`min-w-0 ${activa === id ? '' : 'max-md:hidden'}`}>
            {contenidos[id]}
          </div>
        ))}
      </div>
    </div>
  )
}
