import React from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

export interface EmptyStateProps {
  icon?: LucideIcon | React.ComponentType<{ className?: string }>
  title: string
  description?: string
  action?: {
    label: string
    href?: string
    onClick?: () => void
    icon?: LucideIcon | React.ComponentType<{ className?: string }>
  }
  className?: string
}

// Sin 'use client': funciona tanto en Server Components (usando action.href)
// como en Client Components (usando action.onClick).
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`bg-surface rounded-md border border-border-subtle shadow-card p-8 sm:p-12 flex flex-col items-center justify-center text-center ${className}`}
    >
      {Icon && (
        <div className="w-14 h-14 rounded-md bg-surface-elevated border border-border-default flex items-center justify-center text-text-muted mb-4">
          <Icon className="w-7 h-7" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-lg font-display font-bold text-text-primary mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-text-secondary max-w-md mx-auto mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div>
          {action.href ? (
            <Link
              href={action.href}
              className="btn btn-primary text-sm inline-flex items-center gap-2"
            >
              {action.icon && <action.icon className="w-4 h-4" aria-hidden="true" />}
              <span>{action.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="btn btn-primary text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              {action.icon && <action.icon className="w-4 h-4" aria-hidden="true" />}
              <span>{action.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}