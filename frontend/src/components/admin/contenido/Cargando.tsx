import { Loader2 } from 'lucide-react'

export function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="flex justify-center py-12">
      <Loader2 className="w-8 h-8 animate-spin text-brand-moss" aria-hidden="true" />
    </div>
  )
}
