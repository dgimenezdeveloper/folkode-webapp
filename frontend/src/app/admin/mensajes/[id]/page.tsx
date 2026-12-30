import { MessageSquare } from 'lucide-react'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { auth } from '@/lib/auth/auth'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ContactMessage } from '@/lib/db/types'
import { formatDate, ZONA_ARGENTINA } from '@/lib/utils'
import { ApiError } from '@/services/api'
import { messageService } from '@/services/messages.service'
import { EstadoDeMensaje } from '../EstadoDeMensaje'
import CambiarEstado from './CambiarEstado'

const enlace = 'text-brand-moss hover:underline break-all'

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = getAccessToken(await auth())
  const encabezado = <PageHeader title="Mensaje" backHref="/admin/mensajes" backLabel="Volver a los mensajes" />

  let message: ContactMessage
  try {
    message = await messageService.getMessage(id, token)
  } catch (error) {
    console.error('Error fetching message:', error)
    const status = error instanceof ApiError ? error.status : undefined
    return (
      <div>
        {encabezado}
        {status === 404 ? (
          <EmptyState icon={MessageSquare} title="No encontramos ese mensaje" />
        ) : (
          <AvisoDeCarga que="los datos del mensaje" status={status} />
        )}
      </div>
    )
  }

  // El teléfono es texto libre: solo se enlaza si queda algún dígito para marcar.
  const numero = message.phone?.replace(/[^\d+]/g, '') ?? ''

  return (
    <div className="max-w-3xl">
      {encabezado}
      <article className="rounded-md border border-border-subtle bg-surface p-4 sm:p-4 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-display font-bold text-text-primary break-words min-w-0">{message.name}</h2>
          <EstadoDeMensaje status={message.status} />
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-text-secondary">Correo</dt>
            <dd>
              <a href={`mailto:${message.email}`} className={enlace}>{message.email}</a>
            </dd>
          </div>
          {message.phone && (
            <div>
              <dt className="text-text-secondary">Teléfono</dt>
              <dd>
                {/\d/.test(numero) ? (
                  <a href={`tel:${numero}`} className={enlace}>{message.phone}</a>
                ) : (
                  <span className="text-text-primary break-words">{message.phone}</span>
                )}
              </dd>
            </div>
          )}
          {message.company && (
            <div>
              <dt className="text-text-secondary">Empresa</dt>
              <dd className="text-text-primary break-words">{message.company}</dd>
            </div>
          )}
          <div>
            <dt className="text-text-secondary">Recibido</dt>
            <dd className="text-text-primary">{formatDate(message.createdAt, ZONA_ARGENTINA)}</dd>
          </div>
        </dl>
        <p className="mt-6 whitespace-pre-wrap break-words text-text-primary">{message.message}</p>
      </article>
      <CambiarEstado id={message.id} status={message.status} />
    </div>
  )
}
