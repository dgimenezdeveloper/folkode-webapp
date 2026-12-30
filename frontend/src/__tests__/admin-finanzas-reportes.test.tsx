import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import FinancialReportsPage from '@/app/admin/finanzas/reportes/page';
import { ExportReportsCsvButton } from '@/app/admin/finanzas/reportes/ExportReportsCsvButton';
import { auth } from '@/lib/auth/auth';
import { transactionService } from '@/services/transactions.service';
import { ToastProvider } from '@/components/admin/Toast';
import { cerrarSesionVencida } from '@/lib/auth/cerrarSesionVencida';

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }));
jest.mock('@/lib/auth/cerrarSesionVencida', () => ({ cerrarSesionVencida: jest.fn() }));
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

    // Cada dato está además en las tarjetas del celular: acá se miran las tablas.
    const tablas = screen.getAllByRole('table').map((t) => within(t));
    const enTabla = (texto: string) => tablas.flatMap((t) => t.queryAllByText(texto));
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
    expect(enTabla('2026-01')).toHaveLength(1);
    expect(enTabla('Cliente A')).toHaveLength(1);
    expect(enTabla('Proyecto Alfa')).toHaveLength(1);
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
    const archivo = new Blob(['\uFEFFMes;Ingresos'], { type: 'text/csv' });
    const exportSpy = jest
      .spyOn(transactionService, 'exportReportsCsv')
      .mockResolvedValue(archivo);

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
      // Se descarga el archivo tal como llegó, con su BOM.
      expect(createObjectURL).toHaveBeenCalledWith(archivo);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  it('avisa si la exportación falla y deja el botón habilitado', async () => {
    jest.spyOn(transactionService, 'exportReportsCsv').mockRejectedValue(new Error('500'));
    render(
      <ToastProvider>
        <ExportReportsCsvButton />
      </ToastProvider>,
    );
    const boton = screen.getByRole('button', { name: /exportar csv/i });
    fireEvent.click(boton);

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo exportar el reporte a CSV');
    await waitFor(() => expect(boton).toBeEnabled());
  });

  it('nombra el archivo con la fecha de Argentina', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'queueMicrotask', 'nextTick', 'setImmediate'] });
    jest.setSystemTime(new Date('2026-03-16T01:30:00.000Z'));
    jest.spyOn(transactionService, 'exportReportsCsv').mockResolvedValue(new Blob(['x']));
    window.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    window.URL.revokeObjectURL = jest.fn();
    const nombres: string[] = [];
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      nombres.push(this.download);
    });
    render(
      <ToastProvider>
        <ExportReportsCsvButton />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /exportar csv/i }));

    await waitFor(() => expect(nombres).toEqual(['reporte-finanzas-2026-03-15.csv']));
    jest.useRealTimers();
  });
});

describe('exportReportsCsv (#245)', () => {
  const responder = (respuesta: object) => {
    global.fetch = jest.fn().mockResolvedValue(respuesta);
  };
  beforeEach(() => jest.clearAllMocks());

  it('devuelve los bytes del servidor sin decodificarlos, para no perder el BOM', async () => {
    const archivo = new Blob(['x']);
    responder({ ok: true, status: 200, blob: async () => archivo, text: async () => 'x' });
    await expect(transactionService.exportReportsCsv('t')).resolves.toBe(archivo);
  });

  it('cierra la sesión vencida ante un 401 con token', async () => {
    responder({ ok: false, status: 401 });
    await expect(transactionService.exportReportsCsv('t')).rejects.toThrow('401');
    expect(cerrarSesionVencida).toHaveBeenCalled();
  });
});

describe('Vista de reportes: casos de borde (#245)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    (auth as jest.Mock).mockResolvedValue({ accessToken: 'token-test' });
  });
  afterEach(() => jest.restoreAllMocks());

  const mostrar = async (respuesta: object, params = {}) => {
    global.fetch = jest.fn().mockResolvedValue(respuesta);
    render(
      <ToastProvider>{await FinancialReportsPage({ searchParams: Promise.resolve(params) })}</ToastProvider>,
    );
    return global.fetch as jest.Mock;
  };
  const vacio = {
    ok: true,
    status: 200,
    json: async () => ({ ...mockReportData, byMonth: [], byClient: [], byProject: [] }),
  };

  it.each(['2026-02-31', '2026-13-01'])('no manda a la API una fecha que no existe: %s', async (from) => {
    const api = await mostrar(vacio, { from });
    expect(api.mock.calls[0][0]).not.toContain('from=');
  });

  it('sin reporte no ofrece exportar', async () => {
    await mostrar({ ok: false, status: 500, json: async () => ({}) });
    expect(screen.queryByRole('button', { name: /exportar csv/i })).not.toBeInTheDocument();
  });

  it('los avisos sin datos van en una caja y los títulos quedan separados de su tabla', async () => {
    await mostrar(vacio);
    expect(screen.getByText('No hay transacciones registradas en este período.')).toHaveClass(
      'bg-surface',
      'border',
      'rounded-md',
    );
    for (const titulo of screen.getAllByRole('heading', { level: 2 })) {
      expect(titulo.parentElement).toHaveClass('flex', 'flex-col', 'gap-3');
    }
  });
});
