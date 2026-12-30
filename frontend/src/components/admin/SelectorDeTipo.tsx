'use client'

import { TrendingDown, TrendingUp } from 'lucide-react'
import { TransactionType } from '@/lib/db/types'

const OPCIONES = [
  { valor: TransactionType.INCOME, texto: 'Ingreso', Icon: TrendingUp, activa: 'border-status-success bg-status-success/10 text-status-success' },
  { valor: TransactionType.EXPENSE, texto: 'Gasto', Icon: TrendingDown, activa: 'border-status-error bg-status-error/10 text-status-error' },
]

export function SelectorDeTipo({ valor, onChange }: {
  valor: TransactionType
  onChange: (valor: TransactionType) => void
}) {
  return (
    <div role="radiogroup" aria-label="Tipo de transacción" className="grid grid-cols-2 gap-3">
      {OPCIONES.map(({ valor: opcion, texto, Icon, activa }) => (
        <label
          key={opcion}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 border-2 rounded-sm cursor-pointer text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-brand-moss ${
            valor === opcion ? activa : 'border-border-subtle bg-surface-elevated text-text-primary hover:border-border-default'
          }`}
        >
          <input
            type="radio"
            name="type"
            value={opcion}
            checked={valor === opcion}
            onChange={() => onChange(opcion)}
            className="sr-only"
          />
          <Icon className="w-4 h-4" aria-hidden="true" />
          {texto}
        </label>
      ))}
    </div>
  )
}
