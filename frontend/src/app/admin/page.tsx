import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Folder,
  Users,
  DollarSign,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2
} from 'lucide-react'
import { auth } from '@/lib/auth/auth'
import { QuickActions } from '@/components/admin/QuickActions'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { API_URL } from '@/services/api'

async function getStats(token?: string) {
  try {
    const response = await fetch(`${API_URL}/api/stats`, {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })

    if (!response.ok) return { error: response.status }

    return { data: await response.json() }
  } catch (error) {
    console.error('Error fetching stats:', error)
    return { error: 0 }
  }
}

function StatCard({
  title,
  value,
  icon: Icon,
  change,
  changeType,
  href
}: {
  title: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
  change?: string
  changeType?: 'positive' | 'negative' | 'neutral'
  href?: string
}) {
  const content = (
    <div className="bg-surface rounded-md p-4 sm:p-5 md:p-6 border border-border-subtle h-full shadow-card hover:border-brand-moss/40 transition-all duration-300 group">
      <div className="flex flex-col sm:flex-row items-start sm:items-end sm:justify-between gap-3 sm:gap-0">
        <div className="w-full sm:flex-1">
          <p className="text-xs sm:text-sm font-medium text-text-secondary truncate m-0">{title}</p>
          <p className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-text-primary mt-1 sm:mt-2 break-words m-0">{value}</p>
          {change && (
            <div className={`flex items-center gap-1 sm:gap-1.5 mt-2 sm:mt-3 text-xs sm:text-sm font-medium ${
              changeType === 'positive'
                ? 'text-status-success'
                : changeType === 'negative'
                  ? 'text-status-error'
                  : 'text-text-muted'
            }`}>
              {changeType === 'positive' && <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />}
              {changeType === 'negative' && <TrendingDown className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />}
              <span className="flex items-center line-clamp-2">{change}</span>
            </div>
          )}
        </div>
        <div className="p-2.5 sm:p-3 md:p-3.5 bg-surface-elevated border border-border-subtle rounded-sm text-brand-moss group-hover:scale-110 transition-transform duration-300 flex-shrink-0">
          <Icon className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
        </div>
      </div>
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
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

async function DashboardContent() {
  const session = await auth()
  const role = session?.user?.role

  if (role === 'EDITOR') {
    redirect('/admin/proyectos')
  }

  const { data: stats, error } = await getStats(getAccessToken(session))

  if (!stats) {
    return (
      <div className="space-y-12">
        <QuickActions role={role} />
        <AvisoDeCarga que="las estadísticas" status={error} />
      </div>
    )
  }
  const balance = stats.totalIncome - stats.totalExpenses

  return (
    <div className="space-y-12">
      {/* Acciones Rápidas al inicio de la vista */}
      <QuickActions role={role} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 py-4">
        <StatCard
          title="Proyectos Totales"
          value={stats.totalProjects}
          icon={Folder}
          change={`${stats.activeProjects} en desarrollo`}
          changeType="neutral"
          href="/admin/proyectos"
        />
        <StatCard
          title="Clientes"
          value={stats.totalClients}
          icon={Users}
          href="/admin/clientes"
        />
        <StatCard
          title="Ingresos Totales"
          value={formatCurrency(stats.totalIncome)}
          icon={DollarSign}
          change={`Balance: ${formatCurrency(balance)}`}
          changeType={balance >= 0 ? 'positive' : 'negative'}
          href="/admin/finanzas"
        />
        <StatCard
          title="Mensajes Pendientes"
          value={stats.pendingMessages}
          icon={MessageSquare}
          change={stats.pendingMessages > 0 ? 'Requieren atención' : 'Todo al día'}
          changeType={stats.pendingMessages > 0 ? 'negative' : 'positive'}
          href="/admin/mensajes"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 lg:gap-10">
        {/* Recent Projects */}
        <div className="bg-surface rounded-md border border-border-subtle shadow-card overflow-hidden">
          <div className="px-4 sm:px-6 md:px-8 py-3 sm:py-4 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="font-bold text-lg sm:text-xl text-text-primary font-display m-0">Proyectos Recientes</h3>
            <Link
              href="/admin/proyectos"
              className="min-w-fit text-xs sm:text-sm px-3 py-1.5 rounded-sm border border-border-subtle text-brand-moss hover:text-brand-moss-hover font-medium transition-colors"
            >
              Ver todos
            </Link>
          </div>
          <div className="divide-y divide-border-subtle">
            {stats.recentProjects.length > 0 ? (
              stats.recentProjects.map((project: {
                id: string
                title: string
                status: string
                client?: { name?: string }
                updatedAt: string | Date
              }) => (
                <Link
                  key={project.id}
                  href={`/admin/proyectos/${project.id}`}
                  className="w-full flex items-start flex-wrap md:items-center gap-y-2 gap-x-3 sm:gap-x-5 lg:gap-4 px-4 sm:px-6 md:px-8 py-5 hover:bg-surface-hover/50 transition-colors"
                >
                  <div className={`p-2 sm:p-2.5 rounded-full flex-shrink-0 ${
                    project.status === 'COMPLETED'
                      ? 'bg-status-success/15 text-status-success'
                      : project.status === 'IN_DEVELOPMENT'
                        ? 'bg-status-info/15 text-status-info'
                        : project.status === 'MAINTENANCE'
                          ? 'bg-status-warning/15 text-status-warning'
                          : 'bg-surface-elevated text-text-muted'
                  }`}>
                    {project.status === 'COMPLETED' ? (
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 w-full">
                    <p className="font-semibold text-text-primary truncate mb-1 text-sm sm:text-base w-full m-0">{project.title}</p>
                    <p className="text-xs sm:text-sm text-text-muted w-full truncate m-0">
                      {project.client?.name || 'Sin cliente'} • {formatDate(typeof project.updatedAt === 'string' ? new Date(project.updatedAt) : project.updatedAt)}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold border px-2.5 py-1 flex items-center justify-center rounded-sm flex-shrink-0 ${
                    project.status === 'COMPLETED'
                      ? 'bg-status-success/10 text-status-success border-status-success/30'
                      : project.status === 'IN_DEVELOPMENT'
                        ? 'bg-status-info/10 text-status-info border-status-info/30'
                        : project.status === 'MAINTENANCE'
                          ? 'bg-status-warning/10 text-status-warning border-status-warning/30'
                          : 'bg-surface-elevated text-text-secondary border-border-subtle'
                  }`}>
                    {project.status === 'COMPLETED'
                      ? 'Completado'
                      : project.status === 'IN_DEVELOPMENT'
                        ? 'En desarrollo'
                        : project.status === 'MAINTENANCE'
                          ? 'Mantenimiento'
                          : 'Pausado'}
                  </span>
                </Link>
              ))
            ) : (
              <div className="px-8 py-12 text-center">
                <div className="w-14 h-14 mx-auto mb-4 rounded-md bg-surface-elevated border border-border-subtle flex items-center justify-center">
                  <Folder className="w-7 h-7 text-text-muted" aria-hidden="true" />
                </div>
                <p className="text-text-secondary mb-2 m-0 text-sm">No hay proyectos todavía</p>
                <Link href="/admin/proyectos/nuevo" className="text-brand-moss hover:text-brand-moss-hover font-medium text-sm transition-colors">
                  Crear primer proyecto →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-surface rounded-md border border-border-subtle shadow-card overflow-hidden">
          <div className="px-4 sm:px-6 md:px-8 py-3 sm:py-4 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="font-bold text-lg sm:text-xl text-text-primary font-display m-0">Transacciones Recientes</h3>
            <Link
              href="/admin/finanzas"
              className="min-w-fit text-xs sm:text-sm px-3 py-1.5 rounded-sm border border-border-subtle text-brand-moss hover:text-brand-moss-hover font-medium transition-colors"
            >
              Ver todas
            </Link>
          </div>
          <div className="divide-y divide-border-subtle w-full">
            {stats.recentTransactions.length > 0 ? (
              stats.recentTransactions.map((transaction: {
                id: string
                type: string
                description: string
                amount: number
                date: string | Date
                client?: { name?: string }
                project?: { title?: string }
              }) => (
                <div
                  key={transaction.id}
                  className="w-full flex items-start flex-wrap md:items-center gap-y-2 md:flex-row gap-x-3 sm:gap-x-5 lg:gap-4 px-4 sm:px-6 md:px-8 py-5"
                >
                  <div className={`p-2 sm:p-2.5 rounded-sm flex-shrink-0 ${
                    transaction.type === 'INCOME' ? 'bg-status-success/15 text-status-success' : 'bg-status-error/15 text-status-error'
                  }`}>
                    {transaction.type === 'INCOME' ? (
                      <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 w-full">
                    <p className="font-semibold text-text-primary truncate text-sm sm:text-base mb-1 w-full m-0">{transaction.description}</p>
                    <p className="text-xs sm:text-sm text-text-muted w-full truncate m-0">
                      {transaction.client?.name || transaction.project?.title || 'General'} • {formatDate(typeof transaction.date === 'string' ? new Date(transaction.date) : transaction.date)}
                    </p>
                  </div>
                  <span className={`font-bold w-fit self-end md:self-auto text-sm sm:text-base flex-shrink-0 ${
                    transaction.type === 'INCOME' ? 'text-status-success' : 'text-status-error'
                  }`}>
                    {transaction.type === 'INCOME' ? '+' : '-'}{formatCurrency(transaction.amount)}
                  </span>
                </div>
              ))
            ) : (
              <div className="px-8 py-12 text-center">
                <div className="w-14 h-14 mx-auto mb-4 rounded-md bg-surface-elevated border border-border-subtle flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-text-muted" aria-hidden="true" />
                </div>
                <p className="text-text-secondary mb-2 m-0 text-sm">No hay transacciones todavía</p>
                <Link href="/admin/finanzas/nueva" className="text-brand-moss hover:text-brand-moss-hover font-medium text-sm transition-colors">
                  Registrar primera transacción →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-surface rounded-md p-6 border border-border-subtle animate-pulse">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="h-4 w-24 bg-surface-elevated rounded-sm" />
                <div className="h-8 w-16 bg-surface-elevated rounded-sm" />
              </div>
              <div className="p-4 bg-surface-elevated rounded-sm">
                <div className="w-6 h-6 bg-surface-hover rounded-sm" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <div>
      <div className="mb-6">
        <p className="text-text-secondary mt-1 m-0">Bienvenido al panel de administración de Folkode</p>
      </div>

      <Suspense fallback={<LoadingState />}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}