// Tipos del modelo de datos (#225): dinero como Decimal y arreglos nativos.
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

process.env.AUTH_SECRET = 'clave-de-prueba';

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

let server;
let base;
const req = (url, { method = 'GET', body } = {}) =>
  fetch(base + url, {
    method,
    headers: {
      Authorization: `Bearer ${jwt.sign({ userId: 'u1' }, process.env.AUTH_SECRET)}`,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  stub('user', { findUnique: async () => ({ id: 'u1', role: 'ADMIN' }) });
});

describe('dinero como Decimal (#225)', () => {
  it('serializa un Decimal como número en el JSON de la API', () => {
    const json = JSON.stringify({ amount: new Prisma.Decimal('1234.50') });
    expect(json).toBe('{"amount":1234.5}');
  });

  it('las transacciones salen con amount numérico', async () => {
    stub('transaction', {
      findMany: async () => [{ id: 't1', amount: new Prisma.Decimal('250000.10') }],
    });
    const res = await req('/transactions');
    expect((await res.json())[0].amount).toBe(250000.1);
  });

  it('los totales de /stats suman sin errores de redondeo', async () => {
    const sumas = { INCOME: '0.10', EXPENSE: '0.20' };
    stub('project', { count: async () => 0, findMany: async () => [] });
    stub('client', { count: async () => 0 });
    stub('contactMessage', { count: async () => 0 });
    stub('transaction', {
      findMany: async () => [],
      aggregate: async ({ where }) => ({
        _sum: { amount: new Prisma.Decimal(sumas[where.type]) },
      }),
    });
    const res = await req('/stats');
    const json = await res.json();
    expect(json.totalIncome).toBe(0.1);
    expect(json.totalExpenses).toBe(0.2);
  });

  it('rechaza un monto que no entra en Decimal(12,2) con 400', async () => {
    stub('transaction', { create: jest.fn() });
    const res = await req('/transactions', {
      method: 'POST',
      body: { type: 'INCOME', amount: 10_000_000_000, description: 'x' },
    });
    expect(res.status).toBe(400);
    expect((await res.json()).details[0].field).toBe('amount');
  });
});

describe('arreglos nativos en proyectos (#225)', () => {
  const proyecto = {
    title: 'Sitio',
    slug: 'sitio',
    description: 'Descripción',
    category: 'WEB',
    status: 'COMPLETED',
  };
  let project;
  beforeEach(() => {
    project = {
      findUnique: jest.fn(async () => null),
      create: jest.fn(async ({ data }) => data),
    };
    stub('project', project);
  });
  const crear = (body) => req('/projects', { method: 'POST', body });

  it('guarda technologies e images de secciones como arreglos, sin JSON.stringify', async () => {
    await crear({
      ...proyecto,
      technologies: ['React', 'Node.js'],
      sections: [{ title: 'Uno', images: ['https://x.test/a.png'] }],
    });
    const { data } = project.create.mock.calls[0][0];
    expect(data.technologies).toEqual(['React', 'Node.js']);
    expect(data.sections.create[0].images).toEqual(['https://x.test/a.png']);
  });

  it('usa arreglos vacíos por defecto', async () => {
    await crear({ ...proyecto, sections: [{ title: 'Uno' }] });
    const { data } = project.create.mock.calls[0][0];
    expect(data.technologies).toEqual([]);
    expect(data.sections.create[0].images).toEqual([]);
  });

  it('rechaza technologies que no sea un arreglo de textos', async () => {
    const res = await crear({ ...proyecto, technologies: '["React"]' });
    expect(res.status).toBe(400);
    expect((await res.json()).details[0].field).toBe('technologies');
  });

  it('rechaza images de sección que no sea un arreglo de textos', async () => {
    const res = await crear({
      ...proyecto,
      sections: [{ title: 'Uno', images: '[]' }],
    });
    expect(res.status).toBe(400);
  });
});
