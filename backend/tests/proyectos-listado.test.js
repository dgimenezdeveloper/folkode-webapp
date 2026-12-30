import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

process.env.AUTH_SECRET = 'clave-de-prueba';

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

let server;
let base;
const listar = (query = '') =>
  fetch(`${base}/projects${query}`, {
    headers: { Authorization: `Bearer ${jwt.sign({ userId: 'u1' }, process.env.AUTH_SECRET)}` },
  });

let project;

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

beforeEach(() => {
  project = { count: jest.fn().mockResolvedValue(0), findMany: jest.fn().mockResolvedValue([]) };
  stub('project', project);
  stub('user', { findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: 'ADMIN' }) });
});

const consulta = () => project.findMany.mock.calls[0][0];

describe('GET /api/projects: fechas y orden en la base (#307)', () => {
  it('filtra por fecha de creación, con el día «to» completo, también al contar', async () => {
    expect((await listar('?from=2026-01-10&to=2026-01-20')).status).toBe(200);
    const createdAt = {
      gte: new Date('2026-01-10T00:00:00.000Z'),
      lte: new Date('2026-01-20T23:59:59.999Z'),
    };
    expect(consulta().where.createdAt).toEqual(createdAt);
    expect(project.count.mock.calls[0][0].where.createdAt).toEqual(createdAt);
  });

  it('ordena por actualización si no se pide otra cosa, con desempate por id', async () => {
    await listar();
    expect(consulta().orderBy).toEqual([{ updatedAt: 'desc' }, { id: 'asc' }]);
  });

  it.each([
    ['?sort=title', [{ title: 'asc' }]],
    ['?sort=status&order=desc', [{ status: 'desc' }]],
    ['?sort=clientName&order=desc', [{ client: { firstName: 'desc' } }, { client: { lastName: 'desc' } }]],
  ])('%s ordena todo el listado', async (query, esperado) => {
    await listar(query);
    expect(consulta().orderBy).toEqual([...esperado, { id: 'asc' }]);
  });

  it.each(['?from=ayer', '?to=2026-02-31', '?sort=password', '?order=arriba'])(
    'rechaza %s',
    async (query) => {
      const res = await listar(query);
      expect(res.status).toBe(400);
      expect((await res.json()).code).toBe('VALIDATION_ERROR');
      expect(project.findMany).not.toHaveBeenCalled();
    },
  );
});
