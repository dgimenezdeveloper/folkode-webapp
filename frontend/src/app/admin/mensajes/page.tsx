import { Suspense } from 'react'
import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { auth } from '@/lib/auth/auth'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ContactMessage, MessageStatus } from '@/lib/db/types'
import { formatDate, ZONA_ARGENTINA } from '@/lib/utils'
import { ApiError } from '@/services/api'
import { messageService } from '@/services/messages.service'
import { ESTADOS, EstadoDeMensaje } from './EstadoDeMensaje'

const FILTROS: { nombre: string; status?: MessageStatus }[] = [
  { nombre: 'Bandeja' },
  ...Object.values(MessageStatus).map((status) => ({ nombre: ESTADOS[status].plural, status })),
]

async function MessagesList({ status }: { status?: MessageStatus }) {
  const token = getAccessToken(await auth())

  let messages: ContactMessage[]
  try {
    messages = await messageService.getMessages(token, status)
  } catch (error) {
    console.error('Error fetching messages:', error)
    return <AvisoDeCarga que="los mensajes" status={error instanceof ApiError ? error.status : undefined} />
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No hay mensajes"
        description={
          status
            ? 'No hay mensajes con este estado.'
            : 'Los envíos del formulario de contacto van a aparecer acá.'
        }
      />
    )
  }

  return (
    <ul className="space-y-3">
      {messages.map((message) => (
        <li key={message.id}>
          <Link
            href={`/admin/mensajes/${message.id}`}
            className="block rounded-md border border-border-subtle bg-surface p-4 shadow-card hover:bg-surface-hover transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-text-primary break-words">{message.name}</p>
                <p className="text-sm text-text-secondary break-all">{message.email}</p>
              </div>
              <EstadoDeMensaje status={message.status} />
            </div>
            <p className="mt-2 text-sm text-text-secondary line-clamp-2 break-words">{message.message}</p>
            <p className="mt-2 text-xs text-text-secondary">{formatDate(message.createdAt, ZONA_ARGENTINA)}</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const pedido = (await searchParams).status
  const status = Object.values(MessageStatus).find((s) => s === pedido)

  return (
    <div>
      <PageHeader title="Mensajes" description="Consultas recibidas desde el formulario de contacto" />

      <nav aria-label="Filtrar por estado" className="mb-6 flex flex-wrap gap-2">
        {FILTROS.map((filtro) => {
          const activo = filtro.status === status
          return (
            <Link
              key={filtro.nombre}
              aria-current={activo ? 'page' : undefined}
              href={filtro.status ? `/admin/mensajes?status=${filtro.status}` : '/admin/mensajes'}
              className={`px-3 py-2 text-sm font-medium rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-brand-moss ${
                activo
                  ? 'bg-brand-moss border-brand-moss text-text-inverse'
                  : 'border-border-default text-text-secondary hover:bg-surface-elevated'
              }`}
            >
              {filtro.nombre}
            </Link>
          )
        })}
      </nav>

      <Suspense key={status ?? 'bandeja'} fallback={<DataTable columns={[]} data={[]} keyExtractor={() => ''} isLoading />}>
        <MessagesList status={status} />
      </Suspense>
    </div>
  )
}
