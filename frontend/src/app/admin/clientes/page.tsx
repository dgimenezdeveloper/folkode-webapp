import { Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Plus, Search, Edit2, Mail, Phone, Users, ExternalLink } from 'lucide-react'
import DeleteClientButton from './DeleteClientButton'
import { clientService } from '@/services/client.service'
import { auth } from '@/lib/auth/auth'
import { ClientConNombre as Client, Project } from '@/lib/db/types'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { ApiError } from '@/services/api'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'

interface SearchParams {
  search?: string
}

type ClientRow = Client & {
  projects?: Pick<Project, 'id' | 'title'>[]
  transactions?: { id: string; amount: number }[]
}

async function ClientsTable({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth()
  const token = getAccessToken(session)

  let clients: ClientRow[] = []
  try {
    clients = await clientService.getClients(token, searchParams.search)
  } catch (error) {
    console.error("Error fetching clients:", error)
    return <AvisoDeCarga que="los clientes" status={error instanceof ApiError ? error.status : undefined} />
  }

  if (clients.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No hay clientes"
        description={
          searchParams.search
            ? 'No se encontraron clientes con los filtros aplicados'
            : 'Comienza agregando tu primer cliente'
        }
        action={{
          label: 'Agregar cliente',
          href: '/admin/clientes/nuevo',
          icon: Plus,
        }}
      />
    )
  }

  return (
    <DataTable<ClientRow>
      caption="Clientes"
      data={clients}
      keyExtractor={(client) => client.id}
      columns={[
        {
          key: 'client',
          header: 'Cliente',
          render: (client) => (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-moss/10 flex items-center justify-center flex-shrink-0">
                {client.avatar ? (
                  <Image
                    src={client.avatar}
                    alt={client.name}
                    width={40}
                    height={40}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-text-primary font-semibold">
                    {client.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p className="font-medium text-text-primary m-0">{client.name}</p>
                {client.company && (
                  <p className="text-sm text-text-muted m-0">{client.company}</p>
                )}
              </div>
            </div>
          ),
        },
        {
          key: 'contact',
          header: 'Contacto',
          render: (client) => (
            <div className="space-y-1">
              {client.email && (
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <Mail className="w-4 h-4 text-text-muted" aria-hidden="true" />
                  <a href={`mailto:${client.email}`} className="hover:text-brand-moss transition-colors">
                    {client.email}
                  </a>
                </div>
              )}
              {client.phone && (
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <Phone className="w-4 h-4 text-text-muted" aria-hidden="true" />
                  <a href={`tel:${client.phone}`} className="hover:text-brand-moss transition-colors">
                    {client.phone}
                  </a>
                </div>
              )}
            </div>
          ),
        },
        {
          key: 'projects',
          header: 'Proyectos',
          align: 'center',
          render: (client) => (
            <span className="inline-flex items-center justify-center w-8 h-8 bg-status-info/10 text-status-info rounded-full text-sm font-medium">
              {Array.isArray(client.projects) ? client.projects.length : 0}
            </span>
          ),
        },
        {
          key: 'transactions',
          header: 'Transacciones',
          align: 'center',
          render: (client) => (
            <span className="inline-flex items-center justify-center w-8 h-8 bg-status-success/10 text-status-success rounded-full text-sm font-medium">
              {Array.isArray(client.transactions) ? client.transactions.length : 0}
            </span>
          ),
        },
        {
          key: 'actions',
          header: 'Acciones',
          align: 'center',
          render: (client) => (
            <div className="flex items-center justify-center gap-2">
              {typeof client.website === 'string' && client.website && (
                <a
                  href={client.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-text-secondary hover:text-brand-moss hover:bg-surface-elevated rounded-sm transition-colors"
                  title="Sitio web"
                  aria-label={`Sitio web de ${client.name}`}
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
              <Link
                href={`/admin/clientes/${client.id}/editar`}
                className="p-2 text-text-secondary hover:text-status-info hover:bg-surface-elevated rounded-sm transition-colors"
                title="Editar"
                aria-label={`Editar cliente ${client.name}`}
              >
                <Edit2 className="w-4 h-4" aria-hidden="true" />
              </Link>
              <DeleteClientButton clientId={client.id} clientName={client.name} />
            </div>
          ),
        },
      ]}
    />
  )
}

function LoadingTable() {
  return <DataTable columns={[]} data={[]} keyExtractor={() => ''} isLoading />
}

export default async function ClientsPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Gestiona todos los clientes de Folkode"
      >
        <Link
          href="/admin/clientes/nuevo"
          className="btn btn-primary text-sm"
        >
          <Plus className="w-5 h-5" />
          Nuevo Cliente
        </Link>
      </PageHeader>

      {/* Search */}
      <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4 mb-6">
        <form className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
            <input
              type="text"
              name="search"
              aria-label="Buscar clientes"
              defaultValue={params.search}
              placeholder="Buscar clientes por nombre, email o empresa..."
              className="w-full pl-10 pr-4 py-2.5 bg-surface-elevated border border-border-subtle rounded-sm text-text-primary placeholder:text-text-muted focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-surface-elevated hover:bg-surface-hover text-text-primary border border-border-subtle rounded-sm transition-colors font-medium cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </div>

      <Suspense fallback={<LoadingTable />}>
        <ClientsTable searchParams={params} />
      </Suspense>
    </div>
  )
}
