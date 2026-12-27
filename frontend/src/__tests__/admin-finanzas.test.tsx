/**
 * @jest-environment node
 */
import React from 'react';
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
