'use client'

import React from 'react'

export interface Column<T> {
  key: string
  header: React.ReactNode
  align?: 'left' | 'center' | 'right'
  className?: string
  render?: (item: T, index: number) => React.ReactNode
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  keyExtractor: (item: T, index: number) => string
  isLoading?: boolean
  emptyState?: React.ReactNode
  caption?: string
  className?: string
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyState,
  caption,
  className = '',
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="w-full overflow-hidden rounded-md border border-border-subtle bg-surface shadow-card">
        <div className="animate-pulse">
          <div className="h-12 bg-surface-elevated border-b border-border-subtle" />
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-16 px-6 py-4 border-b border-border-subtle/50 flex items-center gap-4"
            >
              <div className="w-8 h-8 bg-surface-hover rounded-sm shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 bg-surface-hover rounded" />
                <div className="h-3 w-24 bg-surface-hover/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>
  }

  return (
    <div
      className={`w-full overflow-x-auto rounded-md border border-border-subtle bg-surface shadow-card ${className}`}
    >
      <table className="w-full border-collapse text-left">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-surface-elevated border-b border-border-subtle">
          <tr>
            {columns.map((col) => {
              const alignClass =
                col.align === 'center'
                  ? 'text-center'
                  : col.align === 'right'
                    ? 'text-right'
                    : 'text-left'
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 sm:px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-text-secondary ${alignClass} ${col.className || ''}`}
                >
                  {col.header}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {data.map((item, index) => (
            <tr
              key={keyExtractor(item, index)}
              className="hover:bg-surface-hover/50 transition-colors"
            >
              {columns.map((col) => {
                const alignClass =
                  col.align === 'center'
                    ? 'text-center'
                    : col.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                return (
                  <td
                    key={`${keyExtractor(item, index)}-${col.key}`}
                    className={`px-4 sm:px-6 py-4 text-sm text-text-primary ${alignClass} ${col.className || ''}`}
                  >
                    {col.render
                      ? col.render(item, index)
                      : String((item as Record<string, unknown>)[col.key] ?? '')}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}