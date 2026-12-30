import { Suspense } from 'react'
import Link from 'next/link'
import {
  Plus,
  Search,
  Edit2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  BarChart3,
} from 'lucide-react'
import { TransactionType, Transaction, Project, ClientConNombre as Client } from '@/lib/db/types'
import DeleteTransactionButton from './DeleteTransactionButton'
import { transactionService } from '@/services/transactions.service'
import { auth } from '@/lib/auth/auth'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { API_URL, ApiError } from '@/services/api'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { PageHeader } from '@/components/admin/PageHeader'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { FiltrosPlegables } from '@/components/admin/FiltrosPlegables'

interface SearchParams {
  search?: string
  type?: TransactionType
  projectId?: string
  clientId?: string
  from?: string
  to?: string
}

async function getFilterData(token?: string) {
  try {
    const [projectsRes, clientsRes] = await Promise.all([
      fetch(`${API_URL}/api/projects/options`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }),
      fetch(`${API_URL}/api/clients`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
    ])

    const fallo = [projectsRes, clientsRes].find((res) => !res.ok)
    if (fallo) return { projects: [], clients: [], error: fallo.status }

    const projectsData = await projectsRes.json()
    const clientsData = await clientsRes.json()

    const projects = Array.isArray(projectsData) ? projectsData : (projectsData.data || [])
    const clients = Array.isArray(clientsData) ? clientsData : (clientsData.data || [])

    return { projects, clients }
  } catch {
    return { projects: [], clients: [], error: 0 }
  }
}

async function getSummary(token?: string) {
  try {
    const res = await fetch(`${API_URL}/api/stats`, {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
    if (!res.ok) return { error: res.status }
    const data = await res.json()
    const income = data.totalIncome || 0
    const expenses = data.totalExpenses || 0
    return { income, expenses, balance: income - expenses }
  } catch {
    return { error: 0 }
  }
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0
  }).format(amount)
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(date))
}

type TransactionWithRelations = Transaction & { project?: Project; client?: Client };

async function TransactionsTable({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth()
  const token = getAccessToken(session)

  let transactions: TransactionWithRelations[] = []
  try {
    const res = await transactionService.getTransactions(token, {
      clientId: searchParams.clientId,
      projectId: searchParams.projectId,
      type: searchParams.type,
      search: searchParams.search,
      from: searchParams.from,
      to: searchParams.to,
    })
    transactions = (Array.isArray(res) ? res : res.data) as TransactionWithRelations[]
  } catch (error) {
    console.error("Error fetching transactions:", error)
    return <AvisoDeCarga que="las transacciones" status={error instanceof ApiError ? error.status : undefined} />
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={DollarSign}
        title="No hay transacciones"
        description={
          searchParams.search || searchParams.type || searchParams.clientId || searchParams.projectId ||
          searchParams.from || searchParams.to
            ? 'No se encontraron transacciones con los filtros aplicados'
            : 'Comienza registrando tu primera transacción'
        }
        action={{
          label: 'Nueva transacción',
          href: '/admin/finanzas/nueva',
          icon: Plus,
        }}
      />
    )
  }

  return (
    <DataTable<TransactionWithRelations>
      tarjetas
      caption="Transacciones"
      data={transactions}
      keyExtractor={(transaction) => transaction.id}
      columns={[
        {
          key: 'description',
          header: 'Descripción',
          render: (transaction) => (
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-sm ${transaction.type === 'INCOME' ? 'bg-status-success/10' : 'bg-status-error/10'}`}>
                {transaction.type === 'INCOME' ? (
                  <TrendingUp className="w-5 h-5 text-status-success" aria-label="Ingreso" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-status-error" aria-label="Gasto" />
                )}
              </div>
              <p className="font-medium text-text-primary m-0">{transaction.description}</p>
            </div>
          ),
        },
        {
          key: 'date',
          header: 'Fecha',
          render: (transaction) => (
            <div className="flex items-center gap-2 text-text-secondary">
              <Calendar className="w-4 h-4 text-text-muted" aria-hidden="true" />
              {formatDate(transaction.date)}
            </div>
          ),
        },
        {
          key: 'related',
          header: 'Relacionado',
          render: (transaction) => {
            const projectTitle =
              transaction.project?.title ||
              (transaction.projectId ? 'Proyecto' : null)
            const clientName =
              transaction.client?.name ||
              (transaction.clientId ? 'Cliente' : null)
            const projectId = transaction.projectId || transaction.project?.id

            return (
              <div className="text-sm space-y-0.5 min-w-0 max-w-xs break-words">
                {projectId && projectTitle && (
                  <Link
                    href={`/admin/proyectos/${projectId}`}
                    className="text-brand-moss hover:underline block break-words"
                  >
                    {projectTitle}
                  </Link>
                )}
                {clientName && (
                  <span className="text-text-secondary block break-words">
                    {clientName}
                  </span>
                )}
                {!projectTitle && !clientName && (
                  <span className="text-text-muted">—</span>
                )}
              </div>
            )
          },
        },
        {
          key: 'category',
          header: 'Categoría',
          render: (transaction) =>
            transaction.category ? (
              <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-full bg-surface-elevated text-text-secondary border border-border-subtle">
                {transaction.category}
              </span>
            ) : (
              <span className="text-text-muted">—</span>
            ),
        },
        {
          key: 'amount',
          header: 'Monto',
          align: 'right',
          render: (transaction) => (
            <span className={`font-semibold ${transaction.type === 'INCOME' ? 'text-status-success' : 'text-status-error'}`}>
              {transaction.type === 'INCOME' ? '+' : '-'}{formatCurrency(transaction.amount)}
            </span>
          ),
        },
        {
          key: 'actions',
          header: 'Acciones',
          align: 'center',
          render: (transaction) => (
            <div className="flex items-center justify-center gap-2">
              <Link
                href={`/admin/finanzas/${transaction.id}/editar`}
                className="p-2 text-text-secondary hover:text-status-info hover:bg-surface-elevated rounded-sm transition-colors"
                title="Editar"
                aria-label={`Editar transacción ${transaction.description}`}
              >
                <Edit2 className="w-4 h-4" aria-hidden="true" />
              </Link>
              <DeleteTransactionButton
                transactionId={transaction.id}
                transactionDescription={transaction.description}
              />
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

export default async function FinancesPage({
  searchParams
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const session = await auth()
  const token = getAccessToken(session)

  const [filterData, summary] = await Promise.all([
    getFilterData(token),
    getSummary(token)
  ])

  // Con la sesión vencida falla todo: alcanza con un aviso.
  if (filterData.error === 401 || summary.error === 401) {
    return <AvisoDeCarga que="las finanzas" status={401} />
  }

  const hasActiveFilters = Boolean(
    params.search || params.type || params.projectId || params.clientId || params.from || params.to
  )

  return (
    <div>
      <PageHeader
        title="Finanzas"
        description="Gestiona los ingresos y gastos de Folkode"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/finanzas/reportes"
            className="btn btn-sm btn-outline"
          >
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            <span>Reportes</span>
          </Link>
          <Link
            href="/admin/finanzas/nueva"
            className="btn btn-sm btn-primary"
          >
            <Plus className="w-5 h-5" />
            <span>Nueva Transacción</span>
          </Link>
        </div>
      </PageHeader>

      {filterData.error !== undefined && <AvisoDeCarga que="los filtros" status={filterData.error} />}
      {summary.error !== undefined ? (
        <AvisoDeCarga que="las estadísticas" status={summary.error} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-status-success/10 rounded-sm text-status-success">
                <TrendingUp className="w-5 h-5 text-status-success" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm text-text-secondary m-0">Ingresos</p>
                <p className="text-xl font-bold text-status-success m-0">{formatCurrency(summary.income)}</p>
              </div>
            </div>
          </div>
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-status-error/10 rounded-sm text-status-error">
                <TrendingDown className="w-5 h-5 text-status-error" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm text-text-secondary m-0">Gastos</p>
                <p className="text-xl font-bold text-status-error m-0">{formatCurrency(summary.expenses)}</p>
              </div>
            </div>
          </div>
          <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-sm ${summary.balance >= 0 ? 'bg-status-success/10 text-status-success' : 'bg-status-warning/10 text-status-warning'}`}>
                <DollarSign className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm text-text-secondary m-0">Balance</p>
                <p className={`text-xl font-bold m-0 ${summary.balance >= 0 ? 'text-status-success' : 'text-status-warning'}`}>
                  {formatCurrency(summary.balance)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4 mb-4">
        <FiltrosPlegables
          activos={[params.search, params.type, params.projectId, params.clientId, params.from || params.to].filter(Boolean).length}
        >
        {/* La clave recrea los campos al cambiar los filtros: «Limpiar filtros» navega sin recargar. */}
        <form key={JSON.stringify(params)} className="flex flex-col md:flex-row md:flex-wrap gap-4">
          {/* El rango de fechas todavía no tiene campos: se conserva el de la URL. */}
          {params.from && <input type="hidden" name="from" value={params.from} />}
          {params.to && <input type="hidden" name="to" value={params.to} />}
          <div className="flex-1 md:min-w-64 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden="true" />
            <input
              type="text"
              name="search"
              aria-label="Buscar transacciones"
              defaultValue={params.search}
              placeholder="Buscar transacciones..."
              className="campo pl-10"
            />
          </div>
          <select
            name="type"
            aria-label="Filtrar por tipo"
            defaultValue={params.type}
            className="campo md:w-auto"
          >
            <option value="" className="bg-surface-elevated text-text-primary">Todos los tipos</option>
            <option value="INCOME" className="bg-surface-elevated text-text-primary">Ingresos</option>
            <option value="EXPENSE" className="bg-surface-elevated text-text-primary">Gastos</option>
          </select>
          <select
            name="projectId"
            aria-label="Filtrar por proyecto"
            defaultValue={params.projectId}
            className="campo md:w-auto"
          >
            <option value="" className="bg-surface-elevated text-text-primary">Todos los proyectos</option>
            {(filterData.projects as Array<{ id: string, title: string }>).map((project) => (
              <option key={project.id} value={project.id} className="bg-surface-elevated text-text-primary">{project.title}</option>
            ))}
          </select>
          <select
            name="clientId"
            aria-label="Filtrar por cliente"
            defaultValue={params.clientId}
            className="campo md:w-auto"
          >
            <option value="" className="bg-surface-elevated text-text-primary">Todos los clientes</option>
            {(filterData.clients as Array<{ id: string, name: string }>).map((client) => (
              <option key={client.id} value={client.id} className="bg-surface-elevated text-text-primary">{client.name}</option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2.5 bg-surface-elevated hover:bg-surface-hover text-text-primary border border-border-subtle rounded-sm transition-colors font-medium cursor-pointer"
          >
            Aplicar filtros
          </button>
          {hasActiveFilters && (
            <Link
              href="/admin/finanzas"
              className="px-4 py-2.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border-subtle rounded-sm transition-colors font-medium inline-flex items-center justify-center text-center"
            >
              Limpiar filtros
            </Link>
          )}
        </form>
        </FiltrosPlegables>
      </div>

      <Suspense fallback={<LoadingTable />}>
        <TransactionsTable searchParams={params} />
      </Suspense>
    </div>
  )
}