import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

process.env.AUTH_SECRET = 'clave-de-prueba';

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

let server;
let base;
const token = () => jwt.sign({ userId: 'u1' }, process.env.AUTH_SECRET);
const req = (url, { method = 'GET', body, auth = true } = {}) =>
  fetch(base + url, {
    method,
    headers: {
      ...(auth && { Authorization: `Bearer ${token()}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });

let client;

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  stub('user', { findUnique: async () => ({ id: 'u1', role: 'ADMIN' }) });
  client = {
    findMany: jest.fn(async () => []),
    findUnique: jest.fn(async () => ({ id: 'c1' })),
    create: jest.fn(async ({ data }) => data),
    update: jest.fn(async ({ data }) => data),
  };
  stub('client', client);
});

describe('clientes', () => {
  it('lista ordenada por nombre [RV278-B1]', async () => {
    await req('/clients');
    expect(client.findMany.mock.calls[0][0].orderBy).toEqual({ name: 'asc' });
  });

  it('un PUT parcial no borra los campos omitidos [RV278-B2]', async () => {
    await req('/clients/c1', { method: 'PUT', body: { name: 'Nuevo' } });
    const { data } = client.update.mock.calls[0][0];
    expect(JSON.parse(JSON.stringify(data))).toEqual({ name: 'Nuevo' });
  });

  it('conserva el mensaje de nombre requerido [RV278-M5]', async () => {
    const res = await req('/clients', { method: 'POST', body: {} });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'El nombre es requerido' });
  });
});

const proyecto = {
  title: 'Sitio',
  slug: 'sitio',
  description: 'Descripción',
  category: 'WEB',
  status: 'COMPLETED',
};

describe('proyectos', () => {
  let project;
  beforeEach(() => {
    project = {
      findUnique: jest.fn(async () => null),
      create: jest.fn(async ({ data }) => data),
    };
    stub('project', project);
  });
  const crear = (body) => req('/projects', { method: 'POST', body });

  it('guarda los textos sin espacios sobrantes [RV278-I1]', async () => {
    await crear({ ...proyecto, title: '  Sitio  ', slug: ' sitio ' });
    const { data } = project.create.mock.calls[0][0];
    expect([data.title, data.slug]).toEqual(['Sitio', 'sitio']);
  });

  it('acepta una sección sin descripción [RV278-I4]', async () => {
    await crear({ ...proyecto, sections: [{ title: 'Uno' }] });
    const { data } = project.create.mock.calls[0][0];
    expect(data.sections.create[0].description).toBe('');
  });

  it('respeta el orden 0 de una sección [RV278-M3]', async () => {
    await crear({
      ...proyecto,
      sections: [{ title: 'Uno', order: 2 }, { title: 'Dos', order: 0 }],
    });
    const { data } = project.create.mock.calls[0][0];
    expect(data.sections.create.map((s) => s.order)).toEqual([2, 0]);
  });

  it('registra el error original [RV278-M1]', async () => {
    const falla = new Error('base caída');
    project.create.mockRejectedValue(falla);
    const res = await crear(proyecto);
    expect(res.status).toBe(500);
    expect(console.error).toHaveBeenCalledWith('Error al crear el proyecto:', falla);
  });
});

describe('GET /stats [RV278-I2]', () => {
  it('responde 401 sin token', async () => {
    const res = await req('/stats', { auth: false });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
  });

  it('responde 200 a un ADMIN', async () => {
    stub('project', { count: async () => 0, findMany: async () => [] });
    stub('client', { count: async () => 0 });
    stub('transaction', {
      aggregate: async () => ({ _sum: { amount: null } }),
      findMany: async () => [],
    });
    stub('contactMessage', { count: async () => 0 });
    expect((await req('/stats')).status).toBe(200);
  });
});

describe('pedidos sin cuerpo [RV278-M2]', () => {
  it.each([
    ['POST', '/auth/login'],
    ['POST', '/clients'],
    ['PUT', '/clients/c1'],
    ['POST', '/transactions'],
    ['PUT', '/transactions/t1'],
  ])('%s %s responde 400', async (method, url) => {
    expect((await req(url, { method })).status).toBe(400);
  });
});
