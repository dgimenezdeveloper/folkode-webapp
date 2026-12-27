import { textos } from '@/content/textos'
import type { Locale } from '@/i18n/rutas'
import { ArrowDown } from 'lucide-react'

// Para los casos bajo confidencialidad: muestra la forma de la solución sin pantallas reales.
export default function DiagramaGenerico({ locale = 'es' }: { locale?: Locale }) {
  const t = textos(locale).caso

  return (
    <ol
      aria-label={t.esquema}
      className="absolute inset-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 p-3"
    >
      {t.piezas.map((pieza, indice) => (
        <li key={pieza} className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1">
          {indice > 0 && (
            <ArrowDown className="w-3 h-3 shrink-0 sm:-rotate-90 text-[var(--color-brand-green)]" aria-hidden="true" />
          )}
          <span className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] text-center">
            {pieza}
          </span>
        </li>
      ))}
    </ol>
  )
}
