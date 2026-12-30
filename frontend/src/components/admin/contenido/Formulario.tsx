'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { FieldError, FormErrorAlert, useFormErrors } from '@/components/admin/FormErrors'
import { useToast } from '@/components/admin/Toast'

export const claseDeCampo =
  'w-full px-4 py-2.5 bg-canvas border border-border-default rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors'

export type Errores = ReturnType<typeof useFormErrors>

export function Campo({ nombre, etiqueta, errores, children }: {
  nombre: string
  etiqueta: string
  errores: Errores
  children: React.ReactNode
}) {
  return (
    <div>
      <label htmlFor={nombre} className="block text-sm font-medium text-text-secondary mb-2">
        {etiqueta}
      </label>
      {children}
      <FieldError name={nombre} errors={errores.fieldErrors} />
    </div>
  )
}

export function Casilla({ nombre, etiqueta, marcada }: { nombre: string; etiqueta: string; marcada: boolean }) {
  return (
    <label className="flex items-center gap-3 text-sm text-text-secondary cursor-pointer">
      <input type="checkbox" name={nombre} defaultChecked={marcada} className="w-5 h-5 accent-brand-moss" />
      {etiqueta}
    </label>
  )
}

/** Envuelve el alta y la edición: guarda, muestra los errores y vuelve al listado. */
export function Formulario({ guardar, volverA, exito, children }: {
  guardar: (form: FormData) => Promise<unknown>
  volverA: string
  exito: string
  children: (errores: Errores) => React.ReactNode
}) {
  const router = useRouter()
  const toast = useToast()
  const errores = useFormErrors()
  const [guardando, setGuardando] = useState(false)

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    errores.reset()
    setGuardando(true)
    try {
      await guardar(new FormData(e.currentTarget))
      toast.success(exito)
      router.push(volverA)
    } catch (error) {
      console.error(error)
      errores.showError(error, 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      <FormErrorAlert message={errores.message} details={errores.details} />
      <div className="bg-surface rounded-md shadow-card border border-border-subtle p-6 space-y-4">
        {children(errores)}
      </div>
      <div className="flex justify-end gap-4">
        <Link href={volverA} className="btn btn-outline text-sm">
          Cancelar
        </Link>
        <button type="submit" disabled={guardando} className="btn btn-primary text-sm cursor-pointer disabled:opacity-50">
          {guardando ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="w-5 h-5" aria-hidden="true" />
          )}
          <span>{guardando ? 'Guardando...' : 'Guardar'}</span>
        </button>
      </div>
    </form>
  )
}
