'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Edit2, Eye, EyeOff, Loader2, Plus, type LucideIcon } from 'lucide-react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { useToast } from '@/components/admin/Toast'
import { useDatos } from './useDatos'

type Item = { id: string; order: number; active: boolean }

interface ListaProps<T extends Item> {
  titulo: string
  descripcion: string
  base: string
  nuevo: string
  que: string
  vacio: string
  icono: LucideIcon
  cargar: (token: string) => Promise<T[]>
  cambiarActivo: (id: string, active: boolean, token: string) => Promise<unknown>
  /** Cómo se nombra cada fila en los botones: «testimonio de Ana». */
  nombrar: (item: T) => string
  mostrar: (item: T) => React.ReactNode
}

export function ListaDeContenido<T extends Item>(props: ListaProps<T>) {
  const { titulo, descripcion, base, nuevo, que, vacio, icono, cargar, cambiarActivo, nombrar, mostrar } = props
  const { datos, setDatos, falla, token } = useDatos(cargar)
  const toast = useToast()
  const [ocupado, setOcupado] = useState<string | null>(null)

  const alternar = async (item: T) => {
    if (!token) return
    setOcupado(item.id)
    try {
      await cambiarActivo(item.id, !item.active, token)
      setDatos((actual) => actual && actual.map((x) => (x.id === item.id ? { ...x, active: !item.active } : x)))
      toast.success(item.active ? 'Desactivado: ya no se ve en el sitio' : 'Activado')
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : 'No se pudo cambiar el estado')
    } finally {
      setOcupado(null)
    }
  }

  return (
    <div>
      <PageHeader title={titulo} description={descripcion}>
        <Link href={`${base}/nuevo`} className="btn btn-primary text-sm">
          <Plus className="w-5 h-5" aria-hidden="true" />
          {nuevo}
        </Link>
      </PageHeader>

      {falla ? (
        <AvisoDeCarga que={que} status={falla.status} />
      ) : !datos ? (
        <div role="status" aria-label="Cargando" className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-brand-moss" aria-hidden="true" />
        </div>
      ) : datos.length === 0 ? (
        <EmptyState icon={icono} title={vacio} action={{ label: nuevo, href: `${base}/nuevo`, icon: Plus }} />
      ) : (
        <ul className="space-y-3">
          {datos.map((item) => (
            <li key={item.id} className="bg-surface rounded-md border border-border-subtle shadow-card p-4 flex gap-3">
              <div className="flex-1 min-w-0">
                {mostrar(item)}
                <p className="text-sm text-text-secondary m-0 mt-2">
                  Orden {item.order} · {item.active ? 'Visible en el sitio' : 'Desactivado'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-1">
                <Link
                  href={`${base}/${item.id}/editar`}
                  aria-label={`Editar ${nombrar(item)}`}
                  className="p-2 text-text-secondary hover:text-status-info hover:bg-surface-elevated rounded-sm transition-colors"
                >
                  <Edit2 className="w-5 h-5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => alternar(item)}
                  disabled={ocupado === item.id}
                  aria-label={`${item.active ? 'Desactivar' : 'Activar'} ${nombrar(item)}`}
                  className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {item.active ? <Eye className="w-5 h-5" aria-hidden="true" /> : <EyeOff className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
