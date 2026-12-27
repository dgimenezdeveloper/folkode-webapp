'use client'

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  type: ToastType
  message: string
  description?: string
  duration?: number
}

interface ToastContextValue {
  toast: (options: Omit<ToastItem, 'id'>) => string
  success: (message: string, description?: string) => string
  error: (message: string, description?: string) => string
  warning: (message: string, description?: string) => string
  info: (message: string, description?: string) => string
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toastIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const toastBorderStyles = {
  success: 'border-status-success/30 text-status-success',
  error: 'border-status-error/30 text-status-error',
  warning: 'border-status-warning/30 text-status-warning',
  info: 'border-status-info/30 text-status-info',
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    ({ type, message, description, duration = 4000 }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      setToasts((prev) => [...prev, { id, type, message, description, duration }])
      return id
    },
    [],
  )

  const success = useCallback(
    (message: string, description?: string) => toast({ type: 'success', message, description }),
    [toast],
  )
  const error = useCallback(
    (message: string, description?: string) => toast({ type: 'error', message, description }),
    [toast],
  )
  const warning = useCallback(
    (message: string, description?: string) => toast({ type: 'warning', message, description }),
    [toast],
  )
  const info = useCallback(
    (message: string, description?: string) => toast({ type: 'info', message, description }),
    [toast],
  )

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

const noopToast: ToastContextValue = {
  toast: () => '',
  success: () => '',
  error: () => '',
  warning: () => '',
  info: () => '',
  dismiss: () => {},
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  return context || noopToast
}

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-label="Notificaciones"
      className="fixed bottom-4 inset-x-4 sm:left-auto z-50 flex flex-col gap-2 ml-auto max-w-sm sm:w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} item={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const Icon = toastIcons[item.type]
  const borderStyle = toastBorderStyles[item.type]
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  // `onDismiss` es estable: agregar o cerrar otro toast no reinicia este tiempo.
  const startTimer = useCallback(() => {
    clearTimer()
    if (item.duration && item.duration > 0) {
      timerRef.current = setTimeout(() => onDismiss(item.id), item.duration)
    }
  }, [item.id, item.duration, onDismiss, clearTimer])

  useEffect(() => {
    startTimer()
    return clearTimer
  }, [startTimer, clearTimer])

  const role = item.type === 'error' ? 'alert' : 'status'
  const ariaLive = item.type === 'error' ? 'assertive' : 'polite'

  return (
    <div
      role={role}
      aria-live={ariaLive}
      onMouseEnter={clearTimer}
      onMouseLeave={(e) => {
        if (!e.currentTarget.contains(document.activeElement)) startTimer()
      }}
      onFocus={clearTimer}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) startTimer()
      }}
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-md border shadow-elevated bg-surface-elevated text-text-primary transition-all duration-200 ${borderStyle}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary m-0 leading-tight">
          {item.message}
        </p>
        {item.description && (
          <p className="text-xs text-text-secondary mt-1 m-0 leading-relaxed">
            {item.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        className="p-1 text-text-muted hover:text-text-primary rounded-sm transition-colors cursor-pointer shrink-0"
        aria-label="Cerrar notificación"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}