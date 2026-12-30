import Link from 'next/link'
import { Folder, Users, DollarSign, MessageSquare, type LucideIcon } from 'lucide-react'
import { puedeVerRutaAdmin } from '@/lib/auth/permisos'

interface QuickAction {
  href: string
  label: string
  Icon: LucideIcon
}

export const QUICK_ACTIONS: QuickAction[] = [
  { href: '/admin/proyectos/nuevo', label: 'Nuevo Proyecto', Icon: Folder },
  { href: '/admin/clientes/nuevo', label: 'Nuevo Cliente', Icon: Users },
  { href: '/admin/finanzas/nueva', label: 'Nueva Transacción', Icon: DollarSign },
  { href: '/admin/mensajes', label: 'Ver Mensajes', Icon: MessageSquare },
]

export function QuickActions({ role }: { role?: string }) {
  const acciones = QUICK_ACTIONS.filter((a) => puedeVerRutaAdmin(a.href, role))

  return (
    <div className="bg-surface rounded-md border border-border-subtle shadow-card p-4">
      <h2 className="font-display font-bold text-base text-text-primary mb-3">
        Acciones Rápidas
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {acciones.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-2 p-3 min-w-0 rounded-sm border border-border-default bg-surface-elevated transition-colors hover:border-brand-moss hover:bg-brand-moss/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-moss active:bg-brand-moss/20"
          >
            <Icon aria-hidden="true" className="w-5 h-5 shrink-0 text-brand-moss" />
            <span className="text-sm font-bold text-text-primary leading-snug min-w-0 break-words flex-1">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
