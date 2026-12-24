import { Suspense } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Edit2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { TransactionType, Transaction, Project, Client } from '@/lib/db/types';
import DeleteTransactionButton from './DeleteTransactionButton';
import { transactionService } from '@/services/transactions.service';
import { auth } from '@/lib/auth/auth';
import { getAccessToken } from '@/lib/auth/getAccessToken';
import { API_URL, ApiError } from '@/services/api';
import { DataTable } from '@/components/admin/DataTable';
import { EmptyState } from '@/components/admin/EmptyState';
import { PageHeader } from '@/components/admin/PageHeader';
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga';

interface SearchParams {
  search?: string;
  type?: TransactionType | 'INCOME' | 'EXPENSE';
  projectId?: string;
  clientId?: string;
  from?: string;
  to?: string;
}

async function getFilterData(token?: string) {
  try {
    const [projectsRes, clientsRes] = await Promise.all([
      fetch(`${API_URL}/api/projects/options`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }),
      fetch(`${API_URL}/api/clients`, {
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }),
    ]);

    const fallo = [projectsRes, clientsRes].find((res) => !res.ok);
    if (fallo) return { projects: [], clients: [], error: fallo.status };

    const projectsData = await projectsRes.json();
    const clientsData = await clientsRes.json();

    const projects = Array.isArray(projectsData)
      ? projectsData
      : projectsData.data || [];
    const clients = Array.isArray(clientsData)
      ? clientsData
      : clientsData.data || [];

    return { projects, clients };
  } catch {
    return { projects: [], clients: [], error: 0 };
  }
}

async function getSummary(token?: string) {
  try {
    const res = await fetch(`${API_URL}/api/stats`, {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return { error: res.status };
    const data = await res.json();
    const income = data.totalIncome || 0;
    const expenses = data.totalExpenses || 0;
    return { income, expenses, balance: income - expenses };
  } catch {
    return { error: 0 };
  }
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

type TransactionWithRelations = Transaction & {
  project?: Project;
  client?: Client;
};

async function TransactionsTable({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  const token = getAccessToken(session);

  let transactions: TransactionWithRelations[] = [];
  try {
    const res = await transactionService.getTransactions(token, {
      clientId: searchParams.clientId,
      projectId: searchParams.projectId,
      type: searchParams.type,
      search: searchParams.search,
      from: searchParams.from,
      to: searchParams.to,
    });

    transactions = (
      Array.isArray(res) ? res : res.data
    ) as TransactionWithRelations[];
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return (
      <AvisoDeCarga
        que="las transacciones"
        status={error instanceof ApiError ? error.status : undefined}
      />
    );
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={DollarSign}
        title="No hay transacciones"
        description={
          searchParams.search ||
          searchParams.type ||
          searchParams.clientId ||
          searchParams.projectId ||
          searchParams.from ||
          searchParams.to
            ? 'No se encontraron transacciones con los filtros aplicados'
            : 'Comienza registrando tu primera transacción'
        }
        action={{
          label: 'Nueva transacción',
          href: '/admin/finanzas/nueva',
          icon: Plus,
        }}
      />
    );
  }

  return (
    <DataTable<TransactionWithRelations>
      caption="Transacciones"
      data={transactions}
      keyExtractor={(transaction) => transaction.id}
      columns={[
        {
          key: 'description',
          header: 'Descripción',
          render: (transaction) => (
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-sm ${transaction.type === 'INCOME' ? 'bg-status-success/10' : 'bg-status-error/10'}`}
              >
                {transaction.type === 'INCOME' ? (
                  <TrendingUp
                    className="w-5 h-5 text-status-success"
                    aria-label="Ingreso"
                  />
                ) : (
                  <TrendingDown
                    className="w-5 h-5 text-status-error"
                    aria-label="Gasto"
                  />
                )}
              </div>
              <p className="font-medium text-text-primary">
                {transaction.description}
              </p>
            </div>
          ),
        },
        {
          key: 'date',
          header: 'Fecha',
          render: (transaction) => (
            <div className="flex items-center gap-2 text-text-secondary">
              <Calendar
                className="w-4 h-4 text-text-muted"
                aria-hidden="true"
              />
              {formatDate(transaction.date)}
            </div>
          ),
        },
        {
          key: 'related',
          header: 'Relacionado',
          render: (transaction) => (
            <div className="text-sm">
              {transaction.projectId && (
                <Link
                  href={`/admin/proyectos/${transaction.projectId}`}
                  className="text-brand-moss hover:underline"
                >
                  Proyecto
                </Link>
              )}
              {transaction.clientId && (
                <span className="text-text-secondary">Cliente</span>
              )}
              {!transaction.projectId && !transaction.clientId && (
                <span className="text-text-muted">—</span>
              )}
            </div>
          ),
        },
        {
          key: 'category',
          header: 'Categoría',
          render: (transaction) =>
            transaction.category ? (
              <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-full bg-surface-elevated text-text-secondary">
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
            <span
              className={`font-semibold ${transaction.type === 'INCOME' ? 'text-status-success' : 'text-status-error'}`}
            >
              {transaction.type === 'INCOME' ? '+' : '-'}
              {formatCurrency(transaction.amount)}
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
  );
}

function LoadingTable() {
  return <DataTable columns={[]} data={[]} keyExtractor={() => ''} isLoading />;
}

export default async function FinancesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const session = await auth();
  const token = getAccessToken(session);

  const [filterData, summary] = await Promise.all([
    getFilterData(token),
    getSummary(token),
  ]);

  // Con la sesión vencida falla todo: alcanza con un aviso.
  if (filterData.error === 401 || summary.error === 401) {
    return <AvisoDeCarga que="las finanzas" status={401} />;
  }

  const hasActiveFilters = Boolean(
    params.search || params.type || params.projectId || params.clientId,
  );

  return (
    <div>
      <PageHeader
        title="Finanzas"
        description="Gestiona los ingresos y gastos de Folkode"
      >
        <Link href="/admin/finanzas/nueva" className="btn btn-primary text-sm">
          <Plus className="w-5 h-5" />
          Nueva Transacción
        </Link>
      </PageHeader>

      {filterData.error !== undefined && (
        <AvisoDeCarga que="los filtros" status={filterData.error} />
      )}
      {summary.error !== undefined ? (
        <AvisoDeCarga que="las estadísticas" status={summary.error} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Ingresos</p>
                <p className="text-xl font-bold text-green-600">
                  {formatCurrency(summary.income)}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <TrendingDown className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Gastos</p>
                <p className="text-xl font-bold text-red-600">
                  {formatCurrency(summary.expenses)}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${summary.balance >= 0 ? 'bg-blue-100' : 'bg-orange-100'}`}
              >
                <DollarSign
                  className={`w-5 h-5 ${summary.balance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}
                />
              </div>
              <div>
                <p className="text-sm text-gray-500">Balance</p>
                <p
                  className={`text-xl font-bold ${summary.balance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}
                >
                  {formatCurrency(summary.balance)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
        <form className="flex flex-col md:flex-row md:flex-wrap gap-4">
          <div className="flex-1 md:min-w-64 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              name="search"
              defaultValue={params.search}
              placeholder="Buscar transacciones..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-brand-petrol focus:border-brand-petrol transition-colors"
            />
          </div>
          <select
            name="type"
            defaultValue={params.type}
            className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-brand-petrol focus:border-brand-petrol transition-colors"
          >
            <option value="">Todos los tipos</option>
            <option value="INCOME">Ingresos</option>
            <option value="EXPENSE">Gastos</option>
          </select>
          <select
            name="projectId"
            defaultValue={params.projectId}
            className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-brand-petrol focus:border-brand-petrol transition-colors"
          >
            <option value="">Todos los proyectos</option>
            {(filterData.projects as Array<{ id: string; title: string }>).map(
              (project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ),
            )}
          </select>
          <select
            name="clientId"
            defaultValue={params.clientId}
            className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-brand-petrol focus:border-brand-petrol transition-colors"
          >
            <option value="">Todos los clientes</option>
            {(filterData.clients as Array<{ id: string; name: string }>).map(
              (client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ),
            )}
          </select>
          <button
            type="submit"
            className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium cursor-pointer"
          >
            Filtrar
          </button>
          {hasActiveFilters && (
            <Link
              href="/admin/finanzas"
              className="px-4 py-2.5 text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors font-medium inline-flex items-center justify-center text-center"
            >
              Limpiar filtros
            </Link>
          )}
        </form>
      </div>

      <Suspense fallback={<LoadingTable />}>
        <TransactionsTable searchParams={params} />
      </Suspense>
    </div>
  );
}
