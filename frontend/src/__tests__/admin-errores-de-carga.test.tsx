/**
 * @jest-environment node
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AdminDashboard from '@/app/admin/page';
import FinancesPage from '@/app/admin/finanzas/page';
import { auth } from '@/lib/auth/auth';

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }));
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }));
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => () => null);

type Componente = (props: unknown) => Promise<React.ReactElement>;

// Busca en el árbol un componente asíncrono por nombre para renderizarlo aparte.
function buscar(
  nodo: React.ReactNode,
  nombre: string,
): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue;
    if (typeof hijo.type === 'function' && hijo.type.name === nombre)
      return hijo;
    const dentro = buscar(hijo.props.children, nombre);
    if (dentro) return dentro;
  }
}

const html = async (elemento: React.ReactElement) =>
  renderToStaticMarkup(await (elemento.type as Componente)(elemento.props));

const responder = (status: number, cuerpo: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => cuerpo }) as Response;

const finanzas = () => FinancesPage({ searchParams: Promise.resolve({}) });
const panel = () => html(buscar(AdminDashboard(), 'DashboardContent')!);

describe('avisos de error en panel y finanzas (#212)', () => {
  beforeEach(() => {
    (auth as jest.Mock).mockResolvedValue({ accessToken: 'token' });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('el panel avisa la falta de permisos y no muestra montos en cero', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(403));

    const salida = await panel();

    expect(salida).toContain('role="alert"');
    expect(salida).toContain('No tenés permisos');
    expect(salida).not.toContain('Ingresos Totales');
  });

  it('el panel avisa si el backend no responde', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('fetch failed'));

    expect(await panel()).toContain('No se pudieron cargar las estadísticas');
  });

  it('finanzas avisa si fallan las estadísticas y los filtros', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(500));

    const salida = renderToStaticMarkup(await finanzas());

    expect(salida).toContain('No se pudieron cargar las estadísticas');
    expect(salida).toContain('No se pudieron cargar los filtros');
    expect(salida).not.toContain('Balance');
  });

  it('la tabla avisa el error y no dice que no hay transacciones', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(403));

    const salida = await html(buscar(await finanzas(), 'TransactionsTable')!);

    expect(salida).toContain('No tenés permisos');
    expect(salida).not.toContain('No hay transacciones');
  });

  it('con la sesión vencida pide volver a entrar y no habla de permisos', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(401));

    const salida = await panel();

    expect(salida).toContain('Tu sesión venció');
    expect(salida).not.toContain('permisos');
  });

  it('los filtros también avisan la falta de permisos', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(403));

    expect(renderToStaticMarkup(await finanzas())).toContain(
      'No tenés permisos para ver los filtros',
    );
  });

  it('los filtros piden con token, sin caché y los proyectos livianos sin paginar (#229)', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(200, []));

    await finanzas();

    const conSesion = {
      cache: 'no-store',
      headers: { Authorization: 'Bearer token' },
    };
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/projects\/options$/),
      conSesion,
    );
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/clients$/),
      conSesion,
    );
  });

  it('sin sesión no manda la cabecera Authorization', async () => {
    (auth as jest.Mock).mockResolvedValue(null);
    global.fetch = jest.fn().mockResolvedValue(responder(401));

    await finanzas();

    for (const [, opciones] of (global.fetch as jest.Mock).mock.calls)
      expect(opciones.headers).toEqual({});
  });
});

describe('contraste de finanzas sobre el fondo oscuro (#212)', () => {
  it('el encabezado es claro y los filtros escriben oscuro sobre blanco [RV301-M6]', async () => {
    (auth as jest.Mock).mockResolvedValue({ accessToken: 'token' });
    global.fetch = jest.fn().mockResolvedValue(responder(200, []));

    const salida = renderToStaticMarkup(await finanzas());

    expect(salida).toMatch(/<h1 class="[^"]*text-text-primary/);
    expect(salida).toContain(
      '<p class="text-text-secondary text-sm mt-1 m-0">',
    );
    const campos = salida.match(/<(input|select)[^>]*>/g)!;
    expect(campos).toHaveLength(4);
    for (const campo of campos) expect(campo).toContain('text-gray-900');
    expect(campos[0]).toContain('placeholder:text-gray-500');
  });
});
