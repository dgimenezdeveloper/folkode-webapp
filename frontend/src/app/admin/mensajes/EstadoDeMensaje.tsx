import { MessageStatus } from '@/lib/db/types'

export const ESTADOS: Record<MessageStatus, { nombre: string; plural: string; clases: string }> = {
  PENDING: { nombre: 'Pendiente', plural: 'Pendientes', clases: 'bg-status-warning/10 text-status-warning' },
  READ: { nombre: 'Leído', plural: 'Leídos', clases: 'bg-status-info/10 text-status-info' },
  REPLIED: { nombre: 'Respondido', plural: 'Respondidos', clases: 'bg-status-success/10 text-status-success' },
  ARCHIVED: { nombre: 'Archivado', plural: 'Archivados', clases: 'bg-surface-elevated text-text-secondary' },
}

export function EstadoDeMensaje({ status }: { status: MessageStatus }) {
  const { nombre, clases } = ESTADOS[status]
  return (
    <span className={`inline-flex shrink-0 px-2.5 py-1 text-xs font-medium rounded-full ${clases}`}>
      {nombre}
    </span>
  )
}
