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
let transaction;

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
    findUnique: jest.fn(async () => ({ id: 'c1', projects: [] })),
    create: jest.fn(async ({ data }) => data),
    update: jest.fn(async ({ data }) => data),
    delete: jest.fn(async () => ({ id: 'c1' })),
  };
  stub('client', client);

  transaction = {
    findMany: jest.fn(async () => []),
    findUnique: jest.fn(async () => ({ id: 't1' })),
    create: jest.fn(async ({ data }) => data),
    update: jest.fn(async ({ data }) => data),
    delete: jest.fn(async () => ({ id: 't1' })),
  };
  stub('transaction', transaction);
});

describe('errores generales (#215)', () => {
  it('una ruta inexistente responde 404 NOT_FOUND con formato uniforme [QA-B1]', async () => {
    const res = await req('/inexistente', { auth: false });
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    expect(await res.json()).toEqual({
      error: 'Ruta no encontrada',
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('un JSON malformado responde 400 INVALID_JSON [QA-M1]', async () => {
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email":',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: 'El cuerpo de la petición no es un JSON válido',
      code: 'INVALID_JSON',
      status: 400,
    });
  });
});

describe('POST /auth/login (#215)', () => {
  it('responde 401 INVALID_CREDENTIALS con formato uniforme si las credenciales fallan', async () => {
    stub('user', { findUnique: async () => null });
    const res = await req('/auth/login', {
      method: 'POST',
      body: { email: 'noexiste@folkode.com.ar', password: 'wrong' },
      auth: false,
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: 'Credenciales inválidas',
      code: 'INVALID_CREDENTIALS',
      status: 401,
    });
  });
});

describe('clientes (#215)', () => {
  it('lista ordenada por nombre [RV278-B1]', async () => {
    await req('/clients');
    expect(client.findMany.mock.calls[0][0].orderBy).toEqual({ name: 'asc' });
  });

  it('un PUT parcial no borra los campos omitidos [RV278-B2]', async () => {
    await req('/clients/c1', { method: 'PUT', body: { name: 'Nuevo' } });
    const { data } = client.update.mock.calls[0][0];
    expect(JSON.parse(JSON.stringify(data))).toEqual({ name: 'Nuevo' });
  });

  it('conserva el mensaje de nombre requerido con formato AppError [RV278-M5]', async () => {
    const res = await req('/clients', { method: 'POST', body: {} });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: 'El nombre es requerido',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });

  it('PUT a un cliente inexistente responde 404 CLIENT_NOT_FOUND', async () => {
    client.findUnique.mockResolvedValue(null);
    const res = await req('/clients/c_inexistente', {
      method: 'PUT',
      body: { name: 'Actualizado' },
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Cliente no encontrado',
      code: 'CLIENT_NOT_FOUND',
      status: 404,
    });
  });

  it('DELETE a un cliente inexistente responde 404 CLIENT_NOT_FOUND', async () => {
    client.findUnique.mockResolvedValue(null);
    const res = await req('/clients/c_inexistente', { method: 'DELETE' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Cliente no encontrado',
      code: 'CLIENT_NOT_FOUND',
      status: 404,
    });
  });

  it('DELETE a un cliente con proyectos responde 409 CLIENT_HAS_PROJECTS', async () => {
    client.findUnique.mockResolvedValue({
      id: 'c1',
      projects: [{ id: 'p1', title: 'Web' }],
    });
    const res = await req('/clients/c1', { method: 'DELETE' });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'No se puede eliminar el cliente porque tiene proyectos asociados',
      code: 'CLIENT_HAS_PROJECTS',
      status: 409,
    });
  });

  it('DELETE responde 409 CONFLICT si Prisma arroja P2003 por FK', async () => {
    const err = new Error('Foreign key constraint failed');
    err.code = 'P2003';
    client.delete.mockRejectedValue(err);

    const res = await req('/clients/c1', { method: 'DELETE' });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'No se puede eliminar porque tiene registros asociados',
      code: 'CONFLICT',
      status: 409,
    });
  });
});

describe('transacciones (#215)', () => {
  it('PUT a una transacción inexistente responde 404 TRANSACTION_NOT_FOUND', async () => {
    transaction.findUnique.mockResolvedValue(null);
    const res = await req('/transactions/t_inexistente', {
      method: 'PUT',
      body: { type: 'INCOME', amount: 100, description: 'Test' },
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Transacción no encontrada',
      code: 'TRANSACTION_NOT_FOUND',
      status: 404,
    });
  });

  it('DELETE a una transacción inexistente responde 404 TRANSACTION_NOT_FOUND', async () => {
    transaction.findUnique.mockResolvedValue(null);
    const res = await req('/transactions/t_inexistente', { method: 'DELETE' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Transacción no encontrada',
      code: 'TRANSACTION_NOT_FOUND',
      status: 404,
    });
  });

  it('mapea P2025 de Prisma a 404 NOT_FOUND si la transacción desaparece al actualizar', async () => {
    const err = new Error('Record to update not found');
    err.code = 'P2025';
    transaction.update.mockRejectedValue(err);

    const res = await req('/transactions/t1', {
      method: 'PUT',
      body: { type: 'INCOME', amount: 100, description: 'Test' },
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Recurso no encontrado',
      code: 'NOT_FOUND',
      status: 404,
    });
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
      sections: [
        { title: 'Uno', order: 2 },
        { title: 'Dos', order: 0 },
      ],
    });
    const { data } = project.create.mock.calls[0][0];
    expect(data.sections.create.map((s) => s.order)).toEqual([2, 0]);
  });

  it('registra el error original [RV278-M1]', async () => {
    const falla = new Error('base caída');
    project.create.mockRejectedValue(falla);
    const res = await crear(proyecto);
    expect(res.status).toBe(500);
    expect(console.error).toHaveBeenCalledWith(
      'Error al crear el proyecto:',
      falla,
    );
  });

  it('mapea P2003 a 409 CONFLICT si el clientId no existe [QA-B2]', async () => {
    const err = new Error('Foreign key constraint failed');
    err.code = 'P2003';
    project.create.mockRejectedValue(err);

    const res = await crear({ ...proyecto, clientId: 'c_inexistente' });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'Hace referencia a un registro asociado que no existe',
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('PUT a un proyecto inexistente responde 404 PROJECT_NOT_FOUND [QA-M2]', async () => {
    const res = await req('/projects/p_inexistente', {
      method: 'PUT',
      body: proyecto,
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Proyecto no encontrado',
      code: 'PROJECT_NOT_FOUND',
      status: 404,
    });
  });

  it('DELETE a un proyecto inexistente responde 404 PROJECT_NOT_FOUND [QA-M2]', async () => {
    const res = await req('/projects/p_inexistente', { method: 'DELETE' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Proyecto no encontrado',
      code: 'PROJECT_NOT_FOUND',
      status: 404,
    });
  });
});

describe('GET /stats [RV278-I2]', () => {
  it('responde 401 sin token', async () => {
    const res = await req('/stats', { auth: false });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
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
  ])('%s %s responde 400 con formato uniforme', async (method, url) => {
    const res = await req(url, { method });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });
});
