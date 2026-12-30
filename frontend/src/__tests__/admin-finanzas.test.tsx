/**
 * @jest-environment node
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FinancesPage from '@/app/admin/finanzas/page';
import { auth } from '@/lib/auth/auth';
import { TransactionType } from '@/lib/db/types';

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }));
jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: { accessToken: 'token-finanzas-212' },
    status: 'authenticated',
  }),
}));
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => {
  return function MockDeleteTransactionButton() {
    return null;
  };
});

function buscarTabla(nodo: React.ReactNode): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue;
    if (
      typeof hijo.type === 'function' &&
      hijo.type.name === 'TransactionsTable'
    ) {
      return hijo;
    }
    const dentro = buscarTabla(hijo.props.children);
    if (dentro) return dentro;
  }
}

describe('Página de Finanzas del Admin (#212, #229)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('solicita el resumen de estadísticas /api/stats con el Bearer token de la sesión y sin caché', async () => {
    (auth as jest.Mock).mockResolvedValue({
      accessToken: 'token-finanzas-212',
    });
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/stats')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            totalIncome: 50000,
            totalExpenses: 20000,
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => [],
      });
    });

    await FinancesPage({
      searchParams: Promise.resolve({}),
    });

    // Validamos que se envíe el token Y que no se cachee la respuesta
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/stats'),
      expect.objectContaining({
        cache: 'no-store',
        headers: { Authorization: 'Bearer token-finanzas-212' },
      }),
    );
  });

  it('pide las opciones de proyectos a /api/projects/options y las transacciones con filtros (#229)', async () => {
    (auth as jest.Mock).mockResolvedValue({
      accessToken: 'token-finanzas-229',
    });
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/stats')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ totalIncome: 0, totalExpenses: 0 }),
        });
      }
      if (typeof url === 'string' && url.includes('/api/projects/options')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => [{ id: 'p1', title: 'Geomuseo' }],
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => [],
      });
    });

    const pagina = await FinancesPage({
      searchParams: Promise.resolve({
        search: 'desarrollo',
        type: TransactionType.INCOME,
        projectId: 'p1',
        clientId: 'c1',
      }),
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/projects/options'),
      expect.objectContaining({
        cache: 'no-store',
        headers: { Authorization: 'Bearer token-finanzas-229' },
      }),
    );

    const tabla = buscarTabla(pagina)!;
    await (tabla.type as (props: unknown) => Promise<React.ReactElement>)(
      tabla.props,
    );

    const txCall = (global.fetch as jest.Mock).mock.calls.find(
      ([url]) => typeof url === 'string' && url.includes('/api/transactions'),
    );
    expect(txCall).toBeDefined();
    expect(txCall[0]).toMatch(
      /\/api\/transactions\?clientId=c1&projectId=p1&type=INCOME&search=desarrollo/,
    );
    expect((txCall[1].headers as Headers).get('authorization')).toBe(
      'Bearer token-finanzas-229',
    );
  });
});

describe('Columna Relacionado en Finanzas (#330)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  const renderizarTabla = async (transactionsData: unknown[]) => {
    (auth as jest.Mock).mockResolvedValue({
      accessToken: 'token-finanzas-330',
    });
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (typeof url === 'string') {
        if (url.includes('/api/stats')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ totalIncome: 0, totalExpenses: 0 }),
          });
        }
        if (url.includes('/api/projects/options') || url.includes('/api/clients')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [],
          });
        }
        if (url.includes('/api/transactions')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => transactionsData,
          });
        }
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => [],
      });
    });

    const pagina = await FinancesPage({
      searchParams: Promise.resolve({}),
    });
    const tabla = buscarTabla(pagina)!;
    const elemento = await (tabla.type as (props: unknown) => Promise<React.ReactElement>)(
      tabla.props,
    );
    return renderToStaticMarkup(elemento);
  };

  it('muestra el título del proyecto con enlace y el nombre del cliente separados cuando tiene ambas relaciones', async () => {
    const html = await renderizarTabla([
      {
        id: 'tx-1',
        type: TransactionType.INCOME,
        amount: 250000,
        description: 'Anticipo proyecto',
        date: new Date('2026-03-10'),
        projectId: 'proj-10',
        clientId: 'cli-20',
        project: { id: 'proj-10', title: 'Portal Folkode' },
        client: { id: 'cli-20', name: 'Empresa Alfa' },
      },
    ]);

    expect(html).toContain('href="/admin/proyectos/proj-10"');
    expect(html).toContain('Portal Folkode');
    expect(html).toContain('Empresa Alfa');
    expect(html).not.toContain('Portal FolkodeEmpresa Alfa');
    expect(html).not.toMatch(/>Proyecto</);
    expect(html).not.toMatch(/>Cliente</);
  });

  it('muestra solo el nombre del cliente cuando la transacción no tiene proyecto', async () => {
    const html = await renderizarTabla([
      {
        id: 'tx-2',
        type: TransactionType.INCOME,
        amount: 50000,
        description: 'Honorarios asesoría',
        date: new Date('2026-03-11'),
        projectId: null,
        clientId: 'cli-30',
        client: { id: 'cli-30', name: 'Laura Gómez' },
      },
    ]);

    expect(html).toContain('Laura Gómez');
    expect(html).not.toContain('/admin/proyectos/');
    expect(html).not.toMatch(/>Proyecto</);
    expect(html).not.toMatch(/>Cliente</);
  });

  it('muestra solo el proyecto con su enlace cuando no tiene cliente', async () => {
    const html = await renderizarTabla([
      {
        id: 'tx-3',
        type: TransactionType.EXPENSE,
        amount: 12000,
        description: 'Hosting mensual',
        date: new Date('2026-03-12'),
        projectId: 'proj-40',
        clientId: null,
        project: { id: 'proj-40', title: 'Radio GO' },
      },
    ]);

    expect(html).toContain('href="/admin/proyectos/proj-40"');
    expect(html).toContain('Radio GO');
    expect(html).not.toMatch(/>Cliente</);
  });

  it('muestra «—» cuando la transacción no tiene proyecto ni cliente', async () => {
    const html = await renderizarTabla([
      {
        id: 'tx-4',
        type: TransactionType.EXPENSE,
        amount: 8000,
        description: 'Insumos de oficina',
        date: new Date('2026-03-13'),
        projectId: null,
        clientId: null,
      },
    ]);

    expect(html).toContain('—');
  });

  it('incluye clases de ajuste (break-words y max-w-xs) para no romper la tabla ante nombres largos a 360 px', async () => {
    const html = await renderizarTabla([
      {
        id: 'tx-5',
        type: TransactionType.INCOME,
        amount: 100000,
        description: 'Pago sistema complejo',
        date: new Date('2026-03-14'),
        projectId: 'p-long',
        clientId: 'c-long',
        project: {
          id: 'p-long',
          title: 'ProyectoConUnTituloSuperLargoSinEspaciosDePrueba1234567890',
        },
        client: {
          id: 'c-long',
          name: 'ClienteConNombreExtremadamenteLargoSinEspaciosDePrueba1234567890',
        },
      },
    ]);

    expect(html).toContain('break-words');
    expect(html).toContain('max-w-xs');
    expect(html).toContain('ProyectoConUnTituloSuperLargoSinEspaciosDePrueba1234567890');
    expect(html).toContain('ClienteConNombreExtremadamenteLargoSinEspaciosDePrueba1234567890');
  });
});