'use client'

import React from 'react'
import { AlertCircle } from 'lucide-react'

export interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  helperText?: string
  children: React.ReactNode
  className?: string
}

export function FormField({
  id,
  label,
  required = false,
  error,
  helperText,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-text-secondary"
      >
        {label}
        {required && (
          <span className="text-status-error ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs text-status-error flex items-center gap-1.5 font-medium m-0 mt-0.5 animate-in slide-in-from-left-1"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-text-muted m-0 mt-0.5">
          {helperText}
        </p>
      ) : null}
    </div>
  )
}