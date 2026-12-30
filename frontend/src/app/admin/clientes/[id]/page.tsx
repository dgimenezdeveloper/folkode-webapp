import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  Edit2,
  Mail,
  Phone,
  Globe,
  Briefcase,
  Calendar,
  Folder
} from 'lucide-react'
import { auth } from '@/lib/auth/auth'
import { clientService } from '@/services/client.service'
import DeleteClientButton from '../DeleteClientButton'
import { ClientConNombre as Client } from '@/lib/db/types'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClientDetailPage({ params }: PageProps) {
  const { id } = await params
  const session = await auth()
  const token = getAccessToken(session)

  let client: (Client & {
    projects?: { id: string; title: string; category: string }[]
    transactions?: { id: string; description: string; date: string | Date; type: 'INCOME' | 'EXPENSE'; amount: number }[]
  }) | null = null

  try {
    client = await clientService.getClientById(id, token)
  } catch (error) {
    console.error('Error fetching client:', error)
    // Solo un 404 es «no existe»; cualquier otra falla se avisa como error.
    const status = error instanceof ApiError ? error.status : undefined
    if (status !== 404) {
      return <AvisoDeCarga que="los datos del cliente" status={status} />
    }
  }

  if (!client) {
    notFound()
  }

  const formatDate = (date: Date | string) => {
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date(date))
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
        <div className="flex items-start gap-4">
          <Link
            href="/admin/clientes"
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded-sm border border-border-subtle transition-colors mt-1"
            aria-label="Volver a clientes"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-moss/10 border border-brand-moss/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {client.avatar ? (
                <Image
                  src={client.avatar}
                  alt={client.name}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-brand-moss font-semibold text-xl">
                  {client.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-text-primary m-0">{client.name}</h1>
              {client.company && (
                <p className="text-text-secondary mt-1 flex items-center gap-2 m-0">
                  <Briefcase className="w-4 h-4 text-text-muted" aria-hidden="true" />
                  <span>{client.company}</span>
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 ml-auto sm:ml-0 mt-2 sm:mt-0">
          <Link
            href={`/admin/clientes/${client.id}/editar`}
            className="inline-flex items-center gap-2 px-4 py-2 text-text-primary bg-surface-elevated border border-border-subtle rounded-sm hover:bg-surface-hover transition-colors font-medium text-sm"
          >
            <Edit2 className="w-4 h-4" aria-hidden="true" />
            <span>Editar</span>
          </Link>
          <DeleteClientButton clientId={client.id} clientName={client.name} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Notes */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle">
            <div className="px-4 py-5 border-b border-border-subtle">
              <h2 className="text-base font-display font-semibold text-text-primary m-0">Notas sobre el cliente</h2>
            </div>
            <div className="px-4 py-5">
              {client.notes ? (
                <p className="text-text-secondary whitespace-pre-wrap leading-relaxed m-0">{client.notes}</p>
              ) : (
                <p className="text-text-muted italic m-0">No hay notas registradas para este cliente.</p>
              )}
            </div>
          </div>

          {/* Projects associated */}
          {client.projects && client.projects.length > 0 && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle">
              <div className="px-4 py-5 border-b border-border-subtle">
                <h2 className="text-base font-display font-semibold text-text-primary m-0">
                  Proyectos asociados ({client.projects.length})
                </h2>
              </div>
              <div className="divide-y divide-border-subtle">
                {client.projects.map((project: { id: string; title: string; category: string }) => (
                  <div key={project.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-status-info/10 text-status-info rounded-sm">
                        <Folder className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-medium text-text-primary m-0">{project.title}</h3>
                        <p className="text-sm text-text-muted m-0">{project.category}</p>
                      </div>
                    </div>
                    <Link
                      href={`/admin/proyectos/${project.id}`}
                      className="px-3 py-1.5 text-sm font-medium text-brand-moss bg-brand-moss/10 border border-brand-moss/20 rounded-sm hover:bg-brand-moss/20 transition-colors"
                    >
                      Ver proyecto
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Contact Info */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle">
            <div className="p-4 border-b border-border-subtle">
              <h2 className="text-base font-display font-semibold text-text-primary m-0">Contacto</h2>
            </div>
            <div className="p-4 space-y-4">
              {client.email && (
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-surface-elevated border border-border-subtle rounded-sm text-text-muted">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-text-muted font-medium m-0">Email</p>
                    <a href={`mailto:${client.email}`} className="text-sm font-medium text-brand-moss hover:underline">
                      {client.email}
                    </a>
                  </div>
                </div>
              )}
              {client.phone && (
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-surface-elevated border border-border-subtle rounded-sm text-text-muted">
                    <Phone className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-text-muted font-medium m-0">Teléfono</p>
                    <a href={`tel:${client.phone}`} className="text-sm font-medium text-brand-moss hover:underline">
                      {client.phone}
                    </a>
                  </div>
                </div>
              )}
              {client.website && (
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-surface-elevated border border-border-subtle rounded-sm text-text-muted">
                    <Globe className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-text-muted font-medium m-0">Sitio web</p>
                    <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-moss hover:underline">
                      {client.website}
                    </a>
                  </div>
                </div>
              )}
              {!client.email && !client.phone && !client.website && (
                <p className="text-sm text-text-muted italic text-center py-2 m-0">
                  No hay información de contacto.
                </p>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-surface rounded-md shadow-card border border-border-subtle">
            <div className="p-4 border-b border-border-subtle">
              <h2 className="text-base font-display font-semibold text-text-primary m-0">Resumen</h2>
            </div>
            <div className="p-4 space-y-5">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-surface-elevated border border-border-subtle rounded-sm text-brand-moss">
                  <Calendar className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm text-text-muted m-0">Cliente desde</p>
                  <p className="font-medium text-text-primary mt-0.5 m-0">{client.createdAt ? formatDate(client.createdAt) : '-'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Transactions */}
          {client.transactions && client.transactions.length > 0 && (
            <div className="bg-surface rounded-md shadow-card border border-border-subtle">
              <div className="p-4 border-b border-border-subtle">
                <h2 className="text-base font-display font-semibold text-text-primary m-0">Últimas transacciones</h2>
              </div>
              <div className="divide-y divide-border-subtle">
                {client.transactions.slice(0, 5).map((transaction: { id: string; description: string; date: string | Date; type: 'INCOME' | 'EXPENSE'; amount: number }) => (
                  <div key={transaction.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-text-primary truncate max-w-[120px] m-0">{transaction.description}</p>
                      <p className="text-xs text-text-muted mt-0.5 m-0">{formatDate(transaction.date)}</p>
                    </div>
                    <span className={`font-semibold text-sm ${transaction.type === 'INCOME' ? 'text-status-success' : 'text-status-error'}`}>
                      {transaction.type === 'INCOME' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </span>
                  </div>
                ))}
              </div>
              {client.transactions.length > 5 && (
                <div className="p-3 border-t border-border-subtle">
                  <Link
                    href={`/admin/finanzas?clientId=${client.id}`}
                    className="block text-center text-sm text-brand-moss font-medium hover:underline"
                  >
                    Ver todo
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
