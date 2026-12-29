import Link from 'next/link';
import { TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react';
import { auth } from '@/lib/auth/auth';
import { getAccessToken } from '@/lib/auth/getAccessToken';
import {
  transactionService,
  FinancialReportData,
} from '@/services/transactions.service';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable } from '@/components/admin/DataTable';
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga';
import { formatCurrency } from '@/lib/utils';
import { ExportReportsCsvButton } from './ExportReportsCsvButton';

interface SearchParams {
  from?: string;
  to?: string;
}

const esFechaValida = (valor?: string) =>
  // Date corre el 31 de febrero a marzo: solo vale si vuelve el mismo día.
  Boolean(
    valor &&
      /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
      new Date(`${valor}T00:00:00Z`).toJSON()?.startsWith(valor),
  );

export default async function FinancialReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const from = esFechaValida(params.from) ? params.from : undefined;
  const to = esFechaValida(params.to) ? params.to : undefined;

  const session = await auth();
  const token = getAccessToken(session);

  let reportData: FinancialReportData | null = null;
  let errorStatus: number | undefined;

  try {
    reportData = await transactionService.getReports(token, { from, to });
  } catch (err) {
    console.error('Error al obtener reportes:', err);
    errorStatus =
      err && typeof err === 'object' && 'status' in err
        ? (err as { status: number }).status
        : 500;
  }

  const hasActiveFilters = Boolean(from || to);

  return (
    <div>
      <PageHeader
        title="Reportes de Finanzas"
        description="Resumen de ingresos y egresos por mes, cliente y proyecto"
        backHref="/admin/finanzas"
        backLabel="Volver a finanzas"
      >
        {reportData && <ExportReportsCsvButton from={from} to={to} />}
      </PageHeader>

      {/* Filtros de Fecha */}
      <div className="bg-surface rounded-md shadow-card border border-border-subtle p-4 mb-6">
        <form
          key={JSON.stringify({ from, to })}
          className="flex flex-col sm:flex-row items-end gap-4"
        >
          <div className="flex-1 w-full sm:w-auto">
            <label
              htmlFor="filtro-from"
              className="block text-sm font-medium text-text-secondary mb-2"
            >
              Fecha desde
            </label>
            <div className="relative">
              <Calendar
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5"
                aria-hidden="true"
              />
              <input
                type="date"
                id="filtro-from"
                name="from"
                defaultValue={from}
                className="[color-scheme:dark] w-full pl-10 pr-4 py-2.5 bg-surface-elevated border border-border-subtle rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
            </div>
          </div>

          <div className="flex-1 w-full sm:w-auto">
            <label
              htmlFor="filtro-to"
              className="block text-sm font-medium text-text-secondary mb-2"
            >
              Fecha hasta
            </label>
            <div className="relative">
              <Calendar
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5"
                aria-hidden="true"
              />
              <input
                type="date"
                id="filtro-to"
                name="to"
                defaultValue={to}
                className="[color-scheme:dark] w-full pl-10 pr-4 py-2.5 bg-surface-elevated border border-border-subtle rounded-sm text-text-primary focus:ring-2 focus:ring-brand-moss focus:border-border-focus transition-colors"
              />
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              type="submit"
              className="px-6 py-2.5 bg-surface-elevated hover:bg-surface-hover text-text-primary border border-border-subtle rounded-sm transition-colors font-medium cursor-pointer"
            >
              Filtrar
            </button>
            {hasActiveFilters && (
              <Link
                href="/admin/finanzas/reportes"
                className="px-6 py-2.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border-subtle rounded-sm transition-colors font-medium inline-flex items-center justify-center text-center"
              >
                Limpiar
              </Link>
            )}
          </div>
        </form>
      </div>

      {errorStatus !== undefined || !reportData ? (
        <AvisoDeCarga que="los reportes de finanzas" status={errorStatus} />
      ) : (
        <div className="space-y-8">
          {/* Tarjetas de Resumen General */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface rounded-md shadow-card border border-border-subtle p-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-status-success/10 rounded-sm text-status-success">
                  <TrendingUp
                    className="w-6 h-6 text-status-success"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p className="text-sm text-text-secondary m-0">
                    Ingresos Totales
                  </p>
                  <p className="text-2xl font-bold font-display text-status-success m-0">
                    {formatCurrency(reportData.summary.totalIncome)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-md shadow-card border border-border-subtle p-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-status-error/10 rounded-sm text-status-error">
                  <TrendingDown
                    className="w-6 h-6 text-status-error"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <p className="text-sm text-text-secondary m-0">
                    Gastos Totales
                  </p>
                  <p className="text-2xl font-bold font-display text-status-error m-0">
                    {formatCurrency(reportData.summary.totalExpense)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-md shadow-card border border-border-subtle p-5">
              <div className="flex items-center gap-3">
                <div
                  className={`p-3 rounded-sm ${
                    reportData.summary.netBalance >= 0
                      ? 'bg-status-success/10 text-status-success'
                      : 'bg-status-warning/10 text-status-warning'
                  }`}
                >
                  <DollarSign className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm text-text-secondary m-0">
                    Balance Neto
                  </p>
                  <p
                    className={`text-2xl font-bold font-display m-0 ${
                      reportData.summary.netBalance >= 0
                        ? 'text-status-success'
                        : 'text-status-warning'
                    }`}
                  >
                    {formatCurrency(reportData.summary.netBalance)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Totales por Mes */}
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold font-display text-text-primary m-0">
              Totales por Mes
            </h2>
            <DataTable
              caption="Totales por Mes"
              data={reportData.byMonth}
              keyExtractor={(item) => item.month}
              emptyState={
                <p className="bg-surface rounded-md border border-border-subtle p-6 text-center text-text-muted m-0">
                  No hay transacciones registradas en este período.
                </p>
              }
              columns={[
                {
                  key: 'month',
                  header: 'Mes',
                  render: (item) => (
                    <span className="font-semibold text-text-primary">
                      {item.month}
                    </span>
                  ),
                },
                {
                  key: 'income',
                  header: 'Ingresos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-success font-medium">
                      +{formatCurrency(item.income)}
                    </span>
                  ),
                },
                {
                  key: 'expense',
                  header: 'Gastos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-error font-medium">
                      -{formatCurrency(item.expense)}
                    </span>
                  ),
                },
                {
                  key: 'balance',
                  header: 'Balance',
                  align: 'right',
                  render: (item) => (
                    <span
                      className={`font-bold ${
                        item.balance >= 0
                          ? 'text-status-success'
                          : 'text-status-warning'
                      }`}
                    >
                      {formatCurrency(item.balance)}
                    </span>
                  ),
                },
              ]}
            />
          </section>

          {/* 2. Totales por Cliente */}
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold font-display text-text-primary m-0">
              Totales por Cliente
            </h2>
            <DataTable
              caption="Totales por Cliente"
              data={reportData.byClient}
              keyExtractor={(item, index) =>
                item.clientId ?? `cliente-${index}`
              }
              emptyState={
                <p className="bg-surface rounded-md border border-border-subtle p-6 text-center text-text-muted m-0">
                  No hay clientes con transacciones en este período.
                </p>
              }
              columns={[
                {
                  key: 'clientName',
                  header: 'Cliente',
                  render: (item) => (
                    <span className="font-semibold text-text-primary">
                      {item.clientName}
                    </span>
                  ),
                },
                {
                  key: 'income',
                  header: 'Ingresos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-success font-medium">
                      +{formatCurrency(item.income)}
                    </span>
                  ),
                },
                {
                  key: 'expense',
                  header: 'Gastos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-error font-medium">
                      -{formatCurrency(item.expense)}
                    </span>
                  ),
                },
                {
                  key: 'balance',
                  header: 'Balance',
                  align: 'right',
                  render: (item) => (
                    <span
                      className={`font-bold ${
                        item.balance >= 0
                          ? 'text-status-success'
                          : 'text-status-warning'
                      }`}
                    >
                      {formatCurrency(item.balance)}
                    </span>
                  ),
                },
              ]}
            />
          </section>

          {/* 3. Totales por Proyecto */}
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold font-display text-text-primary m-0">
              Totales por Proyecto
            </h2>
            <DataTable
              caption="Totales por Proyecto"
              data={reportData.byProject}
              keyExtractor={(item, index) =>
                item.projectId ?? `proyecto-${index}`
              }
              emptyState={
                <p className="bg-surface rounded-md border border-border-subtle p-6 text-center text-text-muted m-0">
                  No hay proyectos con transacciones en este período.
                </p>
              }
              columns={[
                {
                  key: 'projectTitle',
                  header: 'Proyecto',
                  render: (item) => (
                    <span className="font-semibold text-text-primary">
                      {item.projectTitle}
                    </span>
                  ),
                },
                {
                  key: 'income',
                  header: 'Ingresos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-success font-medium">
                      +{formatCurrency(item.income)}
                    </span>
                  ),
                },
                {
                  key: 'expense',
                  header: 'Gastos',
                  align: 'right',
                  render: (item) => (
                    <span className="text-status-error font-medium">
                      -{formatCurrency(item.expense)}
                    </span>
                  ),
                },
                {
                  key: 'balance',
                  header: 'Balance',
                  align: 'right',
                  render: (item) => (
                    <span
                      className={`font-bold ${
                        item.balance >= 0
                          ? 'text-status-success'
                          : 'text-status-warning'
                      }`}
                    >
                      {formatCurrency(item.balance)}
                    </span>
                  ),
                },
              ]}
            />
          </section>
        </div>
      )}
    </div>
  );
}
