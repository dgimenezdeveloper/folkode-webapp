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
