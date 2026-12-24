'use client'

import React, { useEffect, useRef } from 'react'
import { AlertTriangle, AlertCircle, Info, X, Loader2 } from 'lucide-react'

export interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  description: React.ReactNode
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'info'
  isLoading?: boolean
  error?: string | null
}

const variantStyles = {
  danger: {
    icon: AlertTriangle,
    iconContainer: 'bg-status-error/10 text-status-error',
    confirmBtn:
      'bg-status-error text-text-inverse hover:bg-status-error/90 focus-visible:ring-status-error',
  },
  warning: {
    icon: AlertTriangle,
    iconContainer: 'bg-status-warning/10 text-status-warning',
    confirmBtn:
      'bg-status-warning text-text-inverse hover:bg-status-warning/90 focus-visible:ring-status-warning',
  },
  info: {
    icon: Info,
    iconContainer: 'bg-status-info/10 text-status-info',
    confirmBtn:
      'bg-brand-moss text-text-inverse hover:bg-brand-moss-hover focus-visible:ring-brand-moss',
  },
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Eliminar',
  cancelText = 'Cancelar',
  variant = 'danger',
  isLoading = false,
  error = null,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)

  const { icon: IconComponent, iconContainer, confirmBtn } = variantStyles[variant]

  // En refs para que el listener no dependa de funciones que cambian en cada render del padre.
  const onCloseRef = useRef(onClose)
  const isLoadingRef = useRef(isLoading)
  useEffect(() => {
    onCloseRef.current = onClose
    isLoadingRef.current = isLoading
  })

  // Solo depende de `isOpen`: guarda el disparador al abrir y le devuelve el foco al cerrar.
  useEffect(() => {
    if (!isOpen) return

    const disparador = document.activeElement as HTMLElement | null
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isLoadingRef.current) {
          e.preventDefault()
          onCloseRef.current()
        }
        return
      }

      if (e.key !== 'Tab' || !dialogRef.current) return

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      )
      // Sin nada enfocable (mientras carga), el foco se queda en el diálogo.
      if (focusable.length === 0) {
        e.preventDefault()
        return
      }

      const primero = focusable[0]
      const ultimo = focusable[focusable.length - 1]
      const actual = document.activeElement as HTMLElement
      const afuera = !focusable.includes(actual)

      if (e.shiftKey ? afuera || actual === primero : afuera || actual === ultimo) {
        e.preventDefault()
        ;(e.shiftKey ? ultimo : primero).focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    cancelBtnRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
      if (disparador?.isConnected) disparador.focus()
    }
  }, [isOpen])

  // Al cargar se deshabilitan los botones: el foco pasa al diálogo para no perderse.
  useEffect(() => {
    if (isOpen && isLoading) dialogRef.current?.focus()
  }, [isOpen, isLoading])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="relative bg-surface rounded-md border border-border-default shadow-elevated max-w-md w-full p-6 text-text-primary"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-elevated rounded-sm transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-moss"
          aria-label="Cerrar diálogo"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-4 mb-4">
          <div
            className={`w-12 h-12 rounded-sm flex items-center justify-center shrink-0 ${iconContainer}`}
          >
            <IconComponent className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="confirm-dialog-title"
              className="text-lg font-display font-bold text-text-primary m-0"
            >
              {title}
            </h2>
            <div
              id="confirm-dialog-description"
              className="text-text-secondary text-sm mt-1 leading-relaxed"
            >
              {description}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 text-sm text-status-error bg-status-error/10 border border-status-error/30 rounded-sm p-3 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-3 justify-end mt-6">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="btn btn-outline text-sm px-4 py-2 cursor-pointer disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${confirmBtn}`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Procesando...</span>
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  )
}