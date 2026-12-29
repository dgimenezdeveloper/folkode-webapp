import {
  jest,
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
} from '@jest/globals';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

process.env.AUTH_SECRET = 'secreto-pruebas-reportes';

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

let server;
let base;
let transactionStub;

const tokenAdmin = () =>
  jwt.sign({ userId: 'u_admin' }, process.env.AUTH_SECRET);
const tokenEditor = () =>
  jwt.sign({ userId: 'u_editor' }, process.env.AUTH_SECRET);

const pedir = (query = '', { token = tokenAdmin(), headers = {} } = {}) =>
  fetch(`${base}/transactions/reports${query}`, {
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
  });

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => server.close());

beforeEach(() => {
  stub('user', {
    findUnique: jest.fn(async ({ where }) => {
      if (where.id === 'u_admin') return { id: 'u_admin', role: 'ADMIN' };
      if (where.id === 'u_editor') return { id: 'u_editor', role: 'EDITOR' };
      return null;
    }),
  });

  transactionStub = {
    findMany: jest.fn(async () => []),
  };
  stub('transaction', transactionStub);
});

describe('GET /api/transactions/reports — Seguridad y Control de Acceso (#245)', () => {
  it('responde 401 UNAUTHORIZED si no se envía token', async () => {
    const res = await pedir('', { token: null });
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe('UNAUTHORIZED');
  });

  it('responde 403 FORBIDDEN si el rol es EDITOR o inferior', async () => {
    const res = await pedir('', { token: tokenEditor() });
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('FORBIDDEN');
  });

  it('la ruta /reports no es interceptada por /:id con id="reports"', async () => {
    const res = await pedir('');
    expect(res.status).toBe(200);
    expect(transactionStub.findMany).toHaveBeenCalled();
  });
});

describe('GET /api/transactions/reports — Validación de Parámetros (#245)', () => {
  it.each([
    ['?from=fecha-invalida', 'from'],
    ['?to=2026-02-31', 'to'],
    ['?format=xml', 'format'],
  ])(
    'rechaza parámetro inválido %s con 400 VALIDATION_ERROR',
    async (query, campo) => {
      const res = await pedir(query);
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('VALIDATION_ERROR');
      expect(body.details[0].field).toBe(campo);
    },
  );
});

describe('GET /api/transactions/reports — Agregación y Cálculos (#245)', () => {
  it('calcula totales por mes, cliente y proyecto con precisión Decimal', async () => {
    transactionStub.findMany.mockResolvedValueOnce([
      {
        id: 'tx1',
        type: 'INCOME',
        amount: new Prisma.Decimal('100000.50'),
        date: new Date('2026-01-10T14:00:00Z'),
        clientId: 'c1',
        projectId: 'p1',
        client: { id: 'c1', name: 'Empresa Alfa' },
        project: { id: 'p1', title: 'Portal Web' },
      },
      {
        id: 'tx2',
        type: 'EXPENSE',
        amount: new Prisma.Decimal('20000.25'),
        date: new Date('2026-01-20T10:00:00Z'),
        clientId: 'c1',
        projectId: 'p1',
        client: { id: 'c1', name: 'Empresa Alfa' },
        project: { id: 'p1', title: 'Portal Web' },
      },
      {
        id: 'tx3',
        type: 'INCOME',
        amount: new Prisma.Decimal('50000.00'),
        date: new Date('2026-02-05T12:00:00Z'),
        clientId: null,
        projectId: null,
        client: null,
        project: null,
      },
    ]);

    const res = await pedir('?from=2026-01-01&to=2026-02-28');
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.summary).toEqual({
      totalIncome: 150000.5,
      totalExpense: 20000.25,
      netBalance: 130000.25,
    });

    expect(data.byMonth).toEqual([
      {
        month: '2026-01',
        income: 100000.5,
        expense: 20000.25,
        balance: 80000.25,
      },
      { month: '2026-02', income: 50000, expense: 0, balance: 50000 },
    ]);

    expect(data.byClient).toEqual([
      {
        clientId: 'c1',
        clientName: 'Empresa Alfa',
        income: 100000.5,
        expense: 20000.25,
        balance: 80000.25,
      },
      {
        clientId: null,
        clientName: 'Sin cliente',
        income: 50000,
        expense: 0,
        balance: 50000,
      },
    ]);

    expect(data.byProject).toEqual([
      {
        projectId: 'p1',
        projectTitle: 'Portal Web',
        income: 100000.5,
        expense: 20000.25,
        balance: 80000.25,
      },
      {
        projectId: null,
        projectTitle: 'Sin proyecto',
        income: 50000,
        expense: 0,
        balance: 50000,
      },
    ]);

    // Verifica que el filtro de fechas abarque el día 'to' completo hasta 23:59:59.999Z
    const queryArgs = transactionStub.findMany.mock.calls[0][0];
    expect(queryArgs.where.date.gte).toEqual(
      new Date('2026-01-01T00:00:00.000Z'),
    );
    expect(queryArgs.where.date.lte).toEqual(
      new Date('2026-02-28T23:59:59.999Z'),
    );
  });
});

describe('GET /api/transactions/reports — Exportación a CSV (#245)', () => {
  it('emite archivo CSV con formato ARS y cabeceras correctas', async () => {
    transactionStub.findMany.mockResolvedValueOnce([
      {
        id: 'tx1',
        type: 'INCOME',
        amount: new Prisma.Decimal('150000.00'),
        date: new Date('2026-03-15T15:00:00Z'),
        clientId: 'c1',
        projectId: 'p1',
        client: { id: 'c1', name: 'Acme Corp, S.A.' },
        project: { id: 'p1', title: 'Sistema "ERP"' },
      },
    ]);

    const res = await pedir('?format=csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toMatch(
      /attachment; filename="reporte-finanzas-\d{4}-\d{2}-\d{2}\.csv"/,
    );

    // Inspección de bytes en crudo: debe iniciar con los 3 bytes UTF-8 BOM (0xEF, 0xBB, 0xBF)
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes[0]).toBe(0xef);
    expect(bytes[1]).toBe(0xbb);
    expect(bytes[2]).toBe(0xbf);

    const csvText = new TextDecoder('utf-8').decode(bytes);

    // Debe contener las secciones clave
    expect(csvText).toContain('# RESUMEN GENERAL');
    expect(csvText).toContain('# TOTALES POR MES');
    expect(csvText).toContain('# TOTALES POR CLIENTE');
    expect(csvText).toContain('# TOTALES POR PROYECTO');

    // Debe escapar campos con comas y comillas correctamente
    expect(csvText).toContain('"Acme Corp, S.A."');
    expect(csvText).toContain('"Sistema ""ERP"""');

    // Montos formateados en ARS con es-AR ($ y separador de miles/decimales)
    expect(csvText).toMatch(/\$\s?150\.000/);
  });
});

const movimiento = (datos = {}) => ({
  id: 'tx',
  type: 'INCOME',
  amount: new Prisma.Decimal('1000.00'),
  date: new Date('2026-03-15T00:00:00.000Z'),
  clientId: 'c1',
  projectId: 'p1',
  client: { id: 'c1', name: 'Cliente' },
  project: { id: 'p1', title: 'Proyecto' },
  ...datos,
});

const csvDe = async (...movimientos) => {
  transactionStub.findMany.mockResolvedValueOnce(movimientos);
  return (await pedir('?format=csv')).text();
};

describe('GET /api/transactions/reports — casos de borde (#245)', () => {
  it('el día 1 pertenece a su mes, aunque en Argentina todavía sea el anterior', async () => {
    transactionStub.findMany.mockResolvedValueOnce([
      movimiento({ date: new Date('2026-02-01T00:00:00.000Z') }),
    ]);
    const { byMonth } = await (await pedir('')).json();
    expect(byMonth.map((m) => m.month)).toEqual(['2026-02']);
  });

  it.each(['=1+1', '+54 11', '-cmd', '@SUM(A1)', '\tx'])(
    'neutraliza el texto que Excel leería como fórmula: %j',
    async (nombre) => {
      const csv = await csvDe(
        movimiento({ client: { id: 'c1', name: nombre }, project: { id: 'p1', title: nombre } }),
      );
      expect(csv).toContain(`'${nombre}`);
      expect(csv.split('\r\n').filter((l) => l.startsWith(nombre))).toEqual([]);
    },
  );

  it('no altera los importes negativos', async () => {
    const csv = await csvDe(movimiento({ type: 'EXPENSE' }));
    expect(csv).toMatch(/;"-\$\s?1\.000,00"/);
  });

  it('separa las columnas con punto y coma, el separador de Excel en es-AR', async () => {
    const csv = await csvDe(movimiento({ client: { id: 'c1', name: 'Uno; Dos' } }));
    expect(csv).toContain('Mes;Ingresos;Gastos;Balance');
    expect(csv).toContain('"Uno; Dos";');
  });

  it('nombra el archivo con la fecha de Argentina', async () => {
    jest.useFakeTimers({
      now: new Date('2026-03-16T01:30:00.000Z'),
      doNotFake: [
        'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame',
        'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate',
        'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
      ],
    });
    try {
      const res = await pedir('?format=csv');
      expect(res.headers.get('content-disposition')).toContain('reporte-finanzas-2026-03-15.csv');
    } finally {
      jest.useRealTimers();
    }
  });

  it('ordena clientes y proyectos con las reglas del español', async () => {
    const espia = jest.spyOn(String.prototype, 'localeCompare');
    transactionStub.findMany.mockResolvedValueOnce([
      movimiento(),
      movimiento({ clientId: 'c2', projectId: 'p2', client: { id: 'c2', name: 'Ñandú' }, project: { id: 'p2', title: 'Ñ' } }),
    ]);
    await pedir('');
    const locales = espia.mock.calls.map(([, locale]) => locale);
    espia.mockRestore();
    expect(locales.filter((l) => l === 'es-AR').length).toBeGreaterThanOrEqual(2);
  });
});
