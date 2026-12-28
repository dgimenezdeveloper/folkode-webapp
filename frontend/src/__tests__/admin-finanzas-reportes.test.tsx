import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FinancialReportsPage from '@/app/admin/finanzas/reportes/page';
import { ExportReportsCsvButton } from '@/app/admin/finanzas/reportes/ExportReportsCsvButton';
import { auth } from '@/lib/auth/auth';
import { transactionService } from '@/services/transactions.service';
import { ToastProvider } from '@/components/admin/Toast';

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }));
jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: { accessToken: 'token-test' },
    status: 'authenticated',
  }),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

const mockReportData = {
  summary: {
    totalIncome: 300000,
    totalExpense: 50000,
    netBalance: 250000,
  },
  byMonth: [
    { month: '2026-01', income: 200000, expense: 30000, balance: 170000 },
    { month: '2026-02', income: 100000, expense: 20000, balance: 80000 },
  ],
  byClient: [
    {
      clientId: 'c1',
      clientName: 'Cliente A',
      income: 300000,
      expense: 0,
      balance: 300000,
    },
    {
      clientId: null,
      clientName: 'Sin cliente',
      income: 0,
      expense: 50000,
      balance: -50000,
    },
  ],
  byProject: [
    {
      projectId: 'p1',
      projectTitle: 'Proyecto Alfa',
      income: 300000,
      expense: 0,
      balance: 300000,
    },
    {
      projectId: null,
      projectTitle: 'Sin proyecto',
      income: 0,
      expense: 50000,
      balance: -50000,
    },
  ],
};

describe('Página de Reportes de Finanzas (/admin/finanzas/reportes) (#245)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    (auth as jest.Mock).mockResolvedValue({ accessToken: 'token-test' });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockReportData,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza encabezado, tarjetas de balance y tablas por mes, cliente y proyecto', async () => {
    const page = await FinancialReportsPage({
      searchParams: Promise.resolve({}),
    });
    render(page);

    expect(
      screen.getByRole('heading', { level: 1, name: /reportes de finanzas/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /volver a finanzas/i }),
    ).toHaveAttribute('href', '/admin/finanzas');

    // Totales de resumen formateados en ARS
    expect(screen.getByText('Ingresos Totales')).toBeInTheDocument();
    expect(screen.getByText('Gastos Totales')).toBeInTheDocument();
    expect(screen.getByText('Balance Neto')).toBeInTheDocument();

    // Encabezados de las tres tablas
    expect(
      screen.getByRole('heading', { level: 2, name: 'Totales por Mes' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Totales por Cliente' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Totales por Proyecto' }),
    ).toBeInTheDocument();

    // Datos renderizados
    expect(screen.getByText('2026-01')).toBeInTheDocument();
    expect(screen.getByText('Cliente A')).toBeInTheDocument();
    expect(screen.getByText('Proyecto Alfa')).toBeInTheDocument();
  });

  it('solicita la API con los filtros de fecha de la URL y el Bearer token', async () => {
    await FinancialReportsPage({
      searchParams: Promise.resolve({ from: '2026-01-01', to: '2026-03-31' }),
    });

    const reportCall = (global.fetch as jest.Mock).mock.calls.find(
      ([url]) =>
        typeof url === 'string' && url.includes('/api/transactions/reports'),
    );

    expect(reportCall).toBeDefined();
    expect(reportCall[0]).toContain('from=2026-01-01&to=2026-03-31');
    expect((reportCall[1].headers as Headers).get('authorization')).toBe(
      'Bearer token-test',
    );
  });

  it('muestra aviso de error si la API responde con fallo', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    });

    const page = await FinancialReportsPage({
      searchParams: Promise.resolve({}),
    });
    render(page);

    expect(screen.getByRole('alert')).toHaveTextContent(
      /no se pudieron cargar los reportes/i,
    );
  });
});

describe('Botón de Exportación a CSV (#245)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ejecuta la descarga del archivo CSV con el token de sesión', async () => {
    const exportSpy = jest
      .spyOn(transactionService, 'exportReportsCsv')
      .mockResolvedValue('BOM;CSV_DATA');

    const createObjectURL = jest.fn(() => 'blob:mock-url');
    const revokeObjectURL = jest.fn();
    window.URL.createObjectURL = createObjectURL;
    window.URL.revokeObjectURL = revokeObjectURL;

    render(
      <ToastProvider>
        <ExportReportsCsvButton from="2026-01-01" to="2026-01-31" />
      </ToastProvider>,
    );

    const boton = screen.getByRole('button', { name: /exportar csv/i });
    fireEvent.click(boton);

    await waitFor(() => {
      expect(exportSpy).toHaveBeenCalledWith('token-test', {
        from: '2026-01-01',
        to: '2026-01-31',
      });
      expect(createObjectURL).toHaveBeenCalled();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });
  });
});
