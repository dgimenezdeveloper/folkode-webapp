import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Folder,
  DollarSign,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  TriangleAlert,
  Scale
} from 'lucide-react'
import { auth } from '@/lib/auth/auth'
import { QuickActions } from '@/components/admin/QuickActions'
import { ActividadReciente } from '@/components/admin/ActividadReciente'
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
  href,
  className = ''
}: {
  title: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
  change?: string
  changeType?: 'positive' | 'negative' | 'warning' | 'neutral'
  href: string
  className?: string
}) {
  const color = {
    positive: 'text-status-success',
    negative: 'text-status-error',
    warning: 'text-status-warning',
    neutral: 'text-text-muted',
  }[changeType ?? 'neutral']
  return (
    <Link
      href={href}
      className={`group block min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-moss ${className}`}
    >
      <div className="bg-surface rounded-md p-3 sm:p-4 border border-border-subtle h-full shadow-card group-hover:border-brand-moss/40 group-active:bg-surface-elevated transition-colors">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs sm:text-sm font-medium text-text-secondary leading-snug m-0">{title}</p>
          <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-brand-moss" aria-hidden="true" />
        </div>
        <p className="text-lg sm:text-2xl font-display font-bold text-text-primary mt-2 mb-0 break-words">{value}</p>
        {change && (
          <div className={`flex items-start gap-1 mt-1 text-xs font-medium ${color}`}>
            {changeType === 'positive' && <TrendingUp className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />}
            {changeType === 'negative' && <TrendingDown className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />}
            {changeType === 'warning' && <TriangleAlert className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />}
            <span className="min-w-0 break-words">{change}</span>
          </div>
        )}
      </div>
    </Link>
  )
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0
  }).format(amount)
}

// `desde` es un día sin hora: se lee en UTC para que no retroceda al mes anterior.
function nombreDelMes(desde: string) {
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(desde))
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
      <div className="space-y-4">
        <AvisoDeCarga que="las estadísticas" status={error} />
        <QuickActions role={role} />
      </div>
    )
  }
  const { mes } = stats
  const nombreMes = nombreDelMes(mes.desde)
  const ingresos = formatCurrency(mes.ingresos)
  const gastos = formatCurrency(mes.gastos)
  // En el celular, desde los millones largos las dos columnas no alcanzan.
  const montosLargos = Math.max(ingresos.length, gastos.length) > 11
  const anchoDeMonto = `lg:col-span-2 ${montosLargos ? 'max-sm:col-span-2' : ''}`

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Acciones Rápidas al inicio de la vista */}
      <QuickActions role={role} />

      <section aria-labelledby="resumen-del-mes">
        <h2 id="resumen-del-mes" className="font-display font-bold text-base text-text-primary mt-0 mb-3">
          Resumen de {nombreMes}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 lg:gap-5">
          {mes.movimientos > 0 ? (
            <>
              <StatCard title="Ingresos" value={ingresos} icon={DollarSign} href="/admin/finanzas" className={anchoDeMonto} />
              <StatCard title="Gastos" value={gastos} icon={TrendingDown} href="/admin/finanzas" className={anchoDeMonto} />
              <StatCard
                title="Balance"
                value={formatCurrency(mes.balance)}
                icon={Scale}
                change={mes.balance >= 0 ? 'A favor' : 'En contra'}
                changeType={mes.balance >= 0 ? 'positive' : 'negative'}
                href="/admin/finanzas"
                className="max-lg:col-span-2 lg:col-span-2"
              />
            </>
          ) : (
            <p className="col-span-full m-0 rounded-md border border-border-subtle bg-surface p-4 text-sm text-text-secondary">
              Sin movimientos en {nombreMes}.{' '}
              <Link href="/admin/finanzas/nueva" className="font-medium text-brand-moss hover:text-brand-moss-hover underline">
                Cargar una transacción
              </Link>
            </p>
          )}
          <StatCard
            title="Proyectos activos"
            value={stats.activeProjects}
            icon={Folder}
            change="En desarrollo"
            href="/admin/proyectos"
            className="lg:col-span-3"
          />
          <StatCard
            title="Mensajes pendientes"
            value={stats.pendingMessages}
            icon={MessageSquare}
            change={stats.pendingMessages > 0 ? 'Requieren atención' : 'Todo al día'}
            changeType={stats.pendingMessages > 0 ? 'warning' : 'positive'}
            href="/admin/mensajes"
            className="lg:col-span-3"
          />
        </div>
      </section>

      {/* Recent Activity */}
      <ActividadReciente
        proyectos={
        <div className="bg-surface rounded-md border border-border-subtle shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-end md:justify-between gap-3">
            <h2 className="font-bold text-base text-text-primary font-display m-0 max-md:sr-only">Proyectos Recientes</h2>
            <Link
              href="/admin/proyectos"
              className="min-w-fit text-xs sm:text-sm px-3 py-1.5 rounded-sm border border-border-subtle text-brand-moss hover:text-brand-moss-hover font-medium transition-colors"
            >
              Ver todos
            </Link>
          </div>
          <div className="divide-y divide-border-subtle max-md:[&>*:nth-child(n+4)]:hidden">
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
                  className="w-full flex items-start flex-wrap md:items-center gap-y-2 gap-x-3 sm:gap-x-5 lg:gap-4 px-4 py-3 hover:bg-surface-hover/50 transition-colors"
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
              <div className="px-4 py-8 text-center">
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

        }
        transacciones={
        <div className="bg-surface rounded-md border border-border-subtle shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-end md:justify-between gap-3">
            <h2 className="font-bold text-base text-text-primary font-display m-0 max-md:sr-only">Transacciones Recientes</h2>
            <Link
              href="/admin/finanzas"
              className="min-w-fit text-xs sm:text-sm px-3 py-1.5 rounded-sm border border-border-subtle text-brand-moss hover:text-brand-moss-hover font-medium transition-colors"
            >
              Ver todas
            </Link>
          </div>
          <div className="divide-y divide-border-subtle max-md:[&>*:nth-child(n+4)]:hidden w-full">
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
                  className="w-full flex items-start flex-wrap md:items-center gap-y-2 md:flex-row gap-x-3 sm:gap-x-5 lg:gap-4 px-4 py-3"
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
              <div className="px-4 py-8 text-center">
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
        }
      />
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 lg:gap-5">
        {['lg:col-span-2', 'lg:col-span-2', 'max-lg:col-span-2 lg:col-span-2', 'lg:col-span-3', 'lg:col-span-3'].map((ancho, i) => (
          <div key={i} className={`${ancho} bg-surface rounded-md p-3 sm:p-4 border border-border-subtle animate-pulse space-y-3`}>
            <div className="h-4 w-20 bg-surface-elevated rounded-sm" />
            <div className="h-7 w-14 bg-surface-elevated rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <div>
      <div className="mb-4">
        <h1 className="sr-only">Panel de administración</h1>
        <p className="text-text-secondary mt-1 m-0">Bienvenido al panel de administración de Folkode</p>
      </div>

      <Suspense fallback={<LoadingState />}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}
