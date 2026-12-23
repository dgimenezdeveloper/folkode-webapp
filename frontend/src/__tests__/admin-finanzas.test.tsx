/**
 * @jest-environment node
 */
import FinancesPage from '@/app/admin/finanzas/page';
import { auth } from '@/lib/auth/auth';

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

describe('Página de Finanzas del Admin (#212)', () => {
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
});
