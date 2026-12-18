'use client'

import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import type { ApiErrorDetail } from '@/services/api'
import { extractFormErrors } from '@/lib/form-errors'

/**
 * Estado de errores de un formulario del admin: el mensaje general que devuelve el backend,
 * su detalle y los errores por campo (`details[].field`).
 */
export function useFormErrors() {
  const [message, setMessage] = useState<string | null>(null)
  const [details, setDetails] = useState<ApiErrorDetail[]>([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const alertRef = useRef<HTMLDivElement | null>(null)
  const focoPendiente = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Si el formulario se desmonta antes de que se enfoque el aviso, se cancela el foco pendiente.
  useEffect(() => () => {
    if (focoPendiente.current) clearTimeout(focoPendiente.current)
  }, [])

  const reset = useCallback(() => {
    setMessage(null)
    setDetails([])
    setFieldErrors({})
  }, [])

  const showError = useCallback((error: unknown, fallbackMessage: string) => {
    const parsed = extractFormErrors(error, fallbackMessage)
    setMessage(parsed.message)
    setDetails(parsed.details)
    setFieldErrors(parsed.fieldErrors)
    if (focoPendiente.current) clearTimeout(focoPendiente.current)
    focoPendiente.current = setTimeout(() => alertRef.current?.focus(), 0)
  }, [])

  // El error de un campo deja de mostrarse en cuanto se vuelve a editar.
  const clearFieldError = useCallback((name: string) => {
    setFieldErrors((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }, [])

  // Atributos de accesibilidad para el input del campo `name`.
  const fieldProps = (name: string) => ({
    'aria-invalid': fieldErrors[name] ? true : undefined,
    'aria-describedby': fieldErrors[name] ? `${name}-error` : undefined,
    onInput: () => clearFieldError(name),
  })

  return { message, details, fieldErrors, alertRef, reset, showError, fieldProps, clearFieldError }
}

interface FormErrorAlertProps {
  message: string | null
  details: ApiErrorDetail[]
}

/** Aviso con el error real del backend. Recibe el foco al aparecer. */
export const FormErrorAlert = forwardRef<HTMLDivElement, FormErrorAlertProps>(
  function FormErrorAlert({ message, details }, ref) {
    if (!message) return null
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        <p className="font-medium">{message}</p>
        {details.length > 0 && (
          <ul className="mt-2 list-disc pl-5">
            {details.map((d, i) => (
              <li key={`${d.field}-${i}`}>{d.message}</li>
            ))}
          </ul>
        )}
      </div>
    )
  },
)

/** Error de un campo, vinculado al input con `aria-describedby={`${name}-error`}`. */
export function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) {
  const message = errors[name]
  if (!message) return null
  return (
    <p id={`${name}-error`} className="mt-1 text-sm text-red-700">
      {message}
    </p>
  )
}
