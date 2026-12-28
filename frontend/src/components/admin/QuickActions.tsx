import Link from 'next/link'
import { Folder, Users, DollarSign, MessageSquare, type LucideIcon } from 'lucide-react'

export interface QuickAction {
  href: string
  label: string
  Icon: LucideIcon
  /** Color del ícono (contraste ≥ 3:1 sobre #1e2a3a). */
  iconColor: string
  /** Clases completas (Tailwind necesita verlas enteras) para hover, foco y pulsado. */
  link: string
  iconBox: string
  roles: string[]
}

export const QUICK_ACTIONS: QuickAction[] = [
  {
    href: '/admin/proyectos/nuevo',
    label: 'Nuevo Proyecto',
    Icon: Folder,
    iconColor: '#86A869',
    link: 'hover:border-[#86A869]/70 hover:bg-[#86A869]/10 focus-visible:border-[#86A869]/70 focus-visible:bg-[#86A869]/10 active:bg-[#86A869]/20',
    iconBox: 'group-hover:bg-[#86A869]/20 group-focus-visible:bg-[#86A869]/20',
    roles: ['ADMIN', 'EDITOR'],
  },
  {
    href: '/admin/clientes/nuevo',
    label: 'Nuevo Cliente',
    Icon: Users,
    iconColor: '#5BA4D6',
    link: 'hover:border-[#5BA4D6]/70 hover:bg-[#5BA4D6]/10 focus-visible:border-[#5BA4D6]/70 focus-visible:bg-[#5BA4D6]/10 active:bg-[#5BA4D6]/20',
    iconBox: 'group-hover:bg-[#5BA4D6]/20 group-focus-visible:bg-[#5BA4D6]/20',
    roles: ['ADMIN'],
  },
  {
    href: '/admin/finanzas/nueva',
    label: 'Nueva Transacción',
    Icon: DollarSign,
    iconColor: '#4ADE80',
    link: 'hover:border-[#4ADE80]/70 hover:bg-[#4ADE80]/10 focus-visible:border-[#4ADE80]/70 focus-visible:bg-[#4ADE80]/10 active:bg-[#4ADE80]/20',
    iconBox: 'group-hover:bg-[#4ADE80]/20 group-focus-visible:bg-[#4ADE80]/20',
    roles: ['ADMIN'],
  },
  {
    href: '/admin/mensajes',
    label: 'Ver Mensajes',
    Icon: MessageSquare,
    iconColor: '#C084FC',
    link: 'hover:border-[#C084FC]/70 hover:bg-[#C084FC]/10 focus-visible:border-[#C084FC]/70 focus-visible:bg-[#C084FC]/10 active:bg-[#C084FC]/20',
    iconBox: 'group-hover:bg-[#C084FC]/20 group-focus-visible:bg-[#C084FC]/20',
    roles: ['ADMIN'],
  },
]

export function QuickActions({ role }: { role?: string } = {}) {
  const visibleActions = role
    ? QUICK_ACTIONS.filter((action) => action.roles.includes(role))
    : []

  return (
    <div className="bg-surface rounded-lg border border-border-subtle shadow-card p-5 sm:p-6 md:p-8">
      <h3 className="font-display font-bold text-lg sm:text-xl text-text-primary mb-6 sm:mb-8">
        Acciones Rápidas
      </h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {visibleActions.map(({ href, label, Icon, iconColor, link, iconBox }) => (
          <Link
            key={href}
            href={href}
            className={`group flex flex-col items-center gap-3 sm:gap-4 p-4 sm:p-6 rounded-md border-2 border-border-default bg-surface-elevated transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86A869] ${link}`}
          >
            <div className={`p-3 sm:p-4 rounded-md bg-[#1e2a3a] transition-colors ${iconBox}`}>
              <Icon aria-hidden="true" className="w-6 h-6 sm:w-7 sm:h-7" style={{ color: iconColor }} />
            </div>
            <span className="text-sm sm:text-base font-bold text-text-primary group-hover:text-white group-focus-visible:text-white transition-colors text-center leading-snug">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}