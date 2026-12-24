'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export interface PageHeaderProps {
  title: string
  description?: string
  backHref?: string
  backLabel?: string
  children?: React.ReactNode
  badge?: React.ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  backHref,
  backLabel = 'Volver',
  children,
  badge,
  className = '',
}: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 ${className}`}
    >
      <div className="flex items-start gap-4">
        {backHref && (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-sm border border-border-subtle transition-colors mt-0.5 inline-flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
        )}
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-text-primary m-0">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-text-secondary text-sm mt-1 m-0">
              {description}
            </p>
          )}
        </div>
      </div>
      {children && <div className="flex items-center gap-2 shrink-0">{children}</div>}
    </div>
  )
}