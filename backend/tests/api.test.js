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
import { almacenDeLogin } from '../src/middlewares/rateLimit.js';
import { logger } from '../src/lib/logger.js';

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
  almacenDeLogin?.resetAll?.();
  jest.spyOn(logger, 'error').mockImplementation(() => {});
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
    count: jest.fn(async () => 0),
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
      requestId: expect.any(String),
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
      requestId: expect.any(String),
    });
  });
});

describe('DELETE /clients/:id (#185)', () => {
  it('borra el cliente y responde 204', async () => {
    const res = await req('/clients/c1', { method: 'DELETE' });
    expect(res.status).toBe(204);
    expect(client.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });
  });

  it('con testimonios responde 409 CLIENT_HAS_TESTIMONIALS y no 500', async () => {
    client.delete.mockRejectedValueOnce(
      Object.assign(new Error('fk'), { code: 'P2003' }),
    );
    const res = await req('/clients/c1', { method: 'DELETE' });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      code: 'CLIENT_HAS_TESTIMONIALS',
      status: 409,
    });
  });

  it('un cliente inexistente sigue respondiendo 404', async () => {
    client.findUnique.mockResolvedValueOnce(null);
    const res = await req('/clients/nope', { method: 'DELETE' });
    expect(res.status).toBe(404);
  });
});

describe('POST /auth/login (#214 / #215)', () => {
  it('responde 400 VALIDATION_ERROR si email no es string (evita HTTP 500)', async () => {
    const res = await req('/auth/login', {
      method: 'POST',
      body: { email: { injection: true }, password: '123' },
      auth: false,
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
      ]),
    });
  });

  it('responde 400 VALIDATION_ERROR si falta contraseña o email', async () => {
    const res = await req('/auth/login', {
      method: 'POST',
      body: {},
      auth: false,
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.code).toBe('VALIDATION_ERROR');
    expect(json.details.length).toBeGreaterThanOrEqual(2);
  });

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
      requestId: expect.any(String),
    });
  });
});

describe('clientes (#214 / #215)', () => {
  it('lista ordenada por nombre [RV278-B1]', async () => {
    await req('/clients');
    expect(client.findMany.mock.calls[0][0].orderBy).toEqual([{ firstName: 'asc' }, { lastName: 'asc' }]);
  });

  it('un PUT parcial no borra los campos omitidos [RV278-B2]', async () => {
    await req('/clients/c1', { method: 'PUT', body: { firstName: 'Nuevo', lastName: 'Apellido' } });
    const { data } = client.update.mock.calls[0][0];
    expect(JSON.parse(JSON.stringify(data))).toEqual({ firstName: 'Nuevo', lastName: 'Apellido' });
  });

  it('responde 400 VALIDATION_ERROR con details cuando falta el nombre requerido [RV278-M5]', async () => {
    const res = await req('/clients', { method: 'POST', body: {} });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      details: expect.arrayContaining([
        expect.objectContaining({
          field: 'firstName',
          message: 'El nombre es requerido',
        }),
      ]),
    });
  });

  it('sanea el id con espacios al consultar por id [RV284-I1]', async () => {
    await req('/clients/%20%20c1%20%20');
    expect(client.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'c1' } }),
    );
  });

  it('actualiza un cliente usando req.validated.id sin pasar id en el cuerpo [RV284-I1]', async () => {
    await req('/clients/%20%20c1%20%20', {
      method: 'PUT',
      body: { firstName: 'Cliente', lastName: 'Actualizado' },
    });
    expect(client.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'c1' },
        data: { firstName: 'Cliente', lastName: 'Actualizado' },
      }),
    );
  });

  it('PUT a un cliente inexistente responde 404 CLIENT_NOT_FOUND', async () => {
    client.findUnique.mockResolvedValue(null);
    const res = await req('/clients/c_inexistente', {
      method: 'PUT',
      body: { firstName: 'Cliente', lastName: 'Actualizado' },
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Cliente no encontrado',
      code: 'CLIENT_NOT_FOUND',
      status: 404,
      requestId: expect.any(String),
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
      requestId: expect.any(String),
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
      requestId: expect.any(String),
    });
  });

  it('DELETE responde 409 CLIENT_HAS_TESTIMONIALS si Prisma arroja P2003 por FK', async () => {
    const err = new Error('Foreign key constraint failed');
    err.code = 'P2003';
    client.delete.mockRejectedValue(err);

    const res = await req('/clients/c1', { method: 'DELETE' });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'No se puede eliminar un cliente que tiene testimonios',
      code: 'CLIENT_HAS_TESTIMONIALS',
      status: 409,
      requestId: expect.any(String),
    });
  });
});

describe('transacciones (#214 / #215)', () => {
  it('falla con 400 VALIDATION_ERROR si type no es INCOME ni EXPENSE', async () => {
    const res = await req('/transactions', {
      method: 'POST',
      body: { type: 'INVALID_TYPE', amount: 100, description: 'Servicios' },
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: expect.arrayContaining([
        expect.objectContaining({ field: 'type' }),
      ]),
    });
  });

  it('falla con 400 VALIDATION_ERROR si amount es string no numérico o <= 0', async () => {
    const resNaN = await req('/transactions', {
      method: 'POST',
      body: { type: 'INCOME', amount: 'abc', description: 'Servicios' },
    });
    expect(resNaN.status).toBe(400);
    expect((await resNaN.json()).code).toBe('VALIDATION_ERROR');

    const resZero = await req('/transactions', {
      method: 'POST',
      body: { type: 'INCOME', amount: 0, description: 'Servicios' },
    });
    expect(resZero.status).toBe(400);
    expect((await resZero.json()).code).toBe('VALIDATION_ERROR');
  });

  it('falla con 400 VALIDATION_ERROR si date es una fecha inválida', async () => {
    const res = await req('/transactions', {
      method: 'POST',
      body: {
        type: 'INCOME',
        amount: 50,
        description: 'Venta',
        date: 'fecha-falsa',
      },
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: expect.arrayContaining([
        expect.objectContaining({ field: 'date' }),
      ]),
    });
  });

  it('crea la transacción usando req.validated con valores correctos', async () => {
    const res = await req('/transactions', {
      method: 'POST',
      body: { type: 'INCOME', amount: '250.75', description: 'Honorarios' },
    });
    expect(res.status).toBe(201);
    expect(transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'INCOME',
          amount: 250.75,
          description: 'Honorarios',
        }),
      }),
    );
  });

  it('sanea el id con espacios y actualiza transacción con req.validated.id [RV284-I1]', async () => {
    const res = await req('/transactions/%20%20t1%20%20', {
      method: 'PUT',
      body: { type: 'EXPENSE', amount: 300, description: 'Servidor VPS' },
    });
    expect(res.status).toBe(200);
    expect(transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 't1' },
        data: expect.not.objectContaining({ id: expect.anything() }),
      }),
    );
  });

  it('elimina transacción saneando id desde req.validated.id [RV284-I1]', async () => {
    const res = await req('/transactions/%20%20t1%20%20', { method: 'DELETE' });
    expect(res.status).toBe(204);
    expect(transaction.delete).toHaveBeenCalledWith({ where: { id: 't1' } });
  });

  it('filtra transacciones validando query params [RV284-M2]', async () => {
    await req('/transactions?clientId=%20c1%20&projectId=%20p1%20');
    expect(transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clientId: 'c1', projectId: 'p1' },
      }),
    );
  });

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
      requestId: expect.any(String),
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
      requestId: expect.any(String),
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
      requestId: expect.any(String),
    });
  });

  it('filtra transacciones por type, search y rango de fechas en Prisma (#229)', async () => {
    await req(
      '/transactions?type=INCOME&search=hosting&from=2026-01-01&to=2026-03-31',
    );
    expect(transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          type: 'INCOME',
          OR: [
            { description: { contains: 'hosting', mode: 'insensitive' } },
            { category: { contains: 'hosting', mode: 'insensitive' } },
          ],
          date: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        },
      }),
    );
  });

  it('devuelve estructura paginada con total y metadatos cuando se solicita page o limit (#229)', async () => {
    transaction.count.mockResolvedValueOnce(25);
    transaction.findMany.mockResolvedValueOnce([
      { id: 'tx-1', amount: 500, description: 'Pago' },
    ]);

    const res = await req('/transactions?page=2&limit=10');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      data: [{ id: 'tx-1', amount: 500, description: 'Pago' }],
      pagination: {
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      },
    });
    expect(transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
      }),
    );
  });
});

describe('errores uniformes y casos de borde de clientes y transacciones [RV284-M2][RV284-M3]', () => {
  it('login válido pasa el email recortado a Prisma [RV284-M3]', async () => {
    const findUnique = jest.fn(async () => null);
    stub('user', { findUnique });
    const res = await req('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email: '  ana@folkode.com  ', password: 'x' },
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'ana@folkode.com' },
    });
  });

  it('cliente inexistente responde 404 con el formato uniforme [RV284-M2]', async () => {
    client.findUnique.mockResolvedValue(null);
    const res = await req('/clients/nope');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Cliente no encontrado',
      code: 'CLIENT_NOT_FOUND',
      status: 404,
      requestId: expect.any(String),
    });
  });

  it('transacción inexistente responde 404 con el formato uniforme [RV284-M2]', async () => {
    transaction.findUnique.mockResolvedValue(null);
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const res = await req('/transactions/nope', {
        method,
        body:
          method === 'PUT'
            ? { type: 'INCOME', amount: 1, description: 'd' }
            : undefined,
      });
      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        code: 'TRANSACTION_NOT_FOUND',
        status: 404,
      });
    }
  });

  it('un clientId o projectId inexistente responde 400 y no 500 [RV284-M2]', async () => {
    transaction.create.mockRejectedValue(
      Object.assign(new Error('fk'), { code: 'P2003' }),
    );
    const res = await req('/transactions', {
      method: 'POST',
      body: { type: 'INCOME', amount: 1, description: 'd', clientId: 'x' },
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      code: 'INVALID_REFERENCE',
      status: 400,
    });
  });

  it('un error inesperado responde 500 con código y sin detalles internos [RV284-M2]', async () => {
    client.findMany.mockRejectedValue(new Error('boom con datos internos'));
    const res = await req('/clients');
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json).toMatchObject({ code: 'CLIENT_LIST_ERROR', status: 500 });
    expect(JSON.stringify(json)).not.toContain('boom');
  });

  it('PUT de transacción con body inválido responde 400 y no escribe [RV284-M3]', async () => {
    const res = await req('/transactions/t1', {
      method: 'PUT',
      body: { type: 'OTRO', amount: -1 },
    });
    expect(res.status).toBe(400);
    expect(transaction.update).not.toHaveBeenCalled();
  });

  it('GET y DELETE con :id de solo espacios responden 400 [RV284-M3]', async () => {
    for (const [url, method] of [
      ['/clients/%20%20', 'GET'],
      ['/clients/%20%20', 'DELETE'],
      ['/transactions/%20%20', 'GET'],
      ['/transactions/%20%20', 'DELETE'],
    ]) {
      const res = await req(url, { method });
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
    }
  });

  it('POST de cliente con email, website o avatar inválidos responde 400 con un detalle por campo [RV284-M3]', async () => {
    const res = await req('/clients', {
      method: 'POST',
      body: { firstName: 'A', lastName: 'B', email: 'x', website: 'y', avatar: 'z' },
    });
    expect(res.status).toBe(400);
    const { details } = await res.json();
    expect(details.map((d) => d.field).sort()).toEqual([
      'avatar',
      'email',
      'website',
    ]);
    expect(client.create).not.toHaveBeenCalled();
  });

  it('los campos opcionales con solo espacios se guardan como null [RV284-M3]', async () => {
    await req('/clients', {
      method: 'POST',
      body: { firstName: 'A', lastName: 'B', phone: '   ', company: '  ', notes: ' ' },
    });
    const { data } = client.create.mock.calls[0][0];
    expect(data).toMatchObject({ phone: null, company: null, notes: null });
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
    expect(logger.error).toHaveBeenCalledWith(
      { err: falla },
      'Error al crear el proyecto',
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
      requestId: expect.any(String),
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
      requestId: expect.any(String),
    });
  });

  it('DELETE a un proyecto inexistente responde 404 PROJECT_NOT_FOUND [QA-M2]', async () => {
    const res = await req('/projects/p_inexistente', { method: 'DELETE' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: 'Proyecto no encontrado',
      code: 'PROJECT_NOT_FOUND',
      status: 404,
      requestId: expect.any(String),
    });
  });

  describe('GET /api/projects/options (#229)', () => {
    it('obtiene únicamente id, title y clientId de todos los proyectos ordenados por título', async () => {
      project.findMany = jest.fn(async () => [
        { id: 'p-1', title: 'Andet', clientId: 'c-1' },
        { id: 'p-2', title: 'Geomuseo', clientId: null },
      ]);

      const res = await req('/projects/options');
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([
        { id: 'p-1', title: 'Andet', clientId: 'c-1' },
        { id: 'p-2', title: 'Geomuseo', clientId: null },
      ]);
      expect(project.findMany).toHaveBeenCalledWith({
        select: { id: true, title: true, clientId: true },
        orderBy: { title: 'asc' },
      });
    });

    it('no es interceptado por la ruta /:id con id="options"', async () => {
      project.findMany = jest.fn(async () => [{ id: 'p-1', title: 'Andet' }]);
      project.findUnique = jest.fn();

      const res = await req('/projects/options');
      expect(res.status).toBe(200);
      expect(project.findUnique).not.toHaveBeenCalled();
    });

    it('requiere autenticación y responde 401 si falta el token', async () => {
      const res = await req('/projects/options', { auth: false });
      expect(res.status).toBe(401);
      expect((await res.json()).code).toBe('UNAUTHORIZED');
    });

    it('rechaza a usuarios con rol VIEWER con 403 FORBIDDEN', async () => {
      stub('user', {
        findUnique: async () => ({ id: 'u_viewer', role: 'VIEWER' }),
      });
      const res = await req('/projects/options');
      expect(res.status).toBe(403);
      expect((await res.json()).code).toBe('FORBIDDEN');
    });

    it('responde 500 PROJECT_OPTIONS_ERROR si falla la base', async () => {
      project.findMany = jest
        .fn()
        .mockRejectedValue(new Error('Fallo de conexión'));
      const res = await req('/projects/options');
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        code: 'PROJECT_OPTIONS_ERROR',
        status: 500,
      });
    });
  });
});

describe('GET /stats (#212)', () => {
  const mockStatsValidas = () => {
    stub('project', {
      count: jest.fn(async () => 0),
      findMany: jest.fn(async () => []),
    });
    stub('client', {
      count: jest.fn(async () => 0),
    });
    stub('transaction', {
      aggregate: jest.fn(async () => ({ _sum: { amount: null } })),
      findMany: jest.fn(async () => []),
    });
    stub('contactMessage', {
      count: jest.fn(async () => 0),
    });
  };

  afterEach(() => {
    // Restaurar los stubs para que no afecten a las pruebas siguientes
    stub('project', {
      findUnique: jest.fn(async () => null),
      create: jest.fn(async ({ data }) => data),
    });
    stub('client', client);
    stub('transaction', transaction);
  });

  it('responde 401 UNAUTHORIZED con formato uniforme si se consulta sin token', async () => {
    const res = await req('/stats', { auth: false });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({
      error: 'No autorizado',
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });

  it('responde 401 INVALID_TOKEN si el token es inválido o malformado', async () => {
    const res = await fetch(base + '/stats', {
      headers: { Authorization: 'Bearer token-invalido-o-expirado' },
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({
      error: 'Token inválido o expirado',
      code: 'INVALID_TOKEN',
      status: 401,
    });
  });

  it('responde 403 FORBIDDEN si el usuario autenticado tiene rol VIEWER', async () => {
    stub('user', {
      findUnique: async () => ({ id: 'u_viewer', role: 'VIEWER' }),
    });
    const res = await req('/stats');
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({
      error: 'No tiene permisos',
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('responde 200 OK con estadísticas a un usuario con rol ADMIN', async () => {
    stub('user', {
      findUnique: async () => ({ id: 'u_admin', role: 'ADMIN' }),
    });
    mockStatsValidas();
    const res = await req('/stats');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveProperty('totalProjects');
    expect(data).toHaveProperty('totalIncome');
  });

  it('responde 403 a un EDITOR: las finanzas son solo de ADMIN (#212, #222)', async () => {
    stub('user', {
      findUnique: async () => ({ id: 'u_editor', role: 'EDITOR' }),
    });
    mockStatsValidas();
    const res = await req('/stats');
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'FORBIDDEN', status: 403 });
  });

  it('responde 500 STATS_FETCH_ERROR con AppError si el servicio de stats arroja un error', async () => {
    stub('user', {
      findUnique: async () => ({ id: 'u_admin', role: 'ADMIN' }),
    });
    // Mockeamos la base con una única función que rechaza sin provocar llamadas paralelas sin capturar
    stub('project', {
      count: jest.fn(async () => {
        throw new Error('Fallo de conexión a la base');
      }),
      findMany: jest.fn(async () => []),
    });
    stub('client', { count: jest.fn(async () => 0) });
    stub('transaction', {
      aggregate: jest.fn(async () => ({ _sum: { amount: null } })),
      findMany: jest.fn(async () => []),
    });
    stub('contactMessage', { count: jest.fn(async () => 0) });

    const res = await req('/stats');
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({
      error: 'Error al obtener estadísticas',
      code: 'STATS_FETCH_ERROR',
      status: 500,
    });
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

describe('hallazgos de la revisión del #300 (#215)', () => {
  it('un código de Prisma sin traducción no llega a la respuesta [RV300-I3]', async () => {
    client.findMany.mockRejectedValue(
      Object.assign(new Error('The table `public.Client` does not exist'), { code: 'P2021' }),
    );

    const res = await req('/clients');

    expect(await res.json()).toMatchObject({ error: 'Error al obtener clientes', code: 'CLIENT_LIST_ERROR', status: 500 });
  });

  it('la falta de AUTH_SECRET responde AUTH_CONFIG_ERROR [RV300-M5]', async () => {
    const secreto = process.env.AUTH_SECRET;
    const bcrypt = (await import('bcryptjs')).default;
    const password = await bcrypt.hash('clave-de-prueba', 4);
    stub('user', { findUnique: async () => ({ id: 'u1', email: 'a@folkode.com.ar', role: 'ADMIN', password }) });
    delete process.env.AUTH_SECRET;
    try {
      const res = await req('/auth/login', {
        method: 'POST',
        body: { email: 'a@folkode.com.ar', password: 'clave-de-prueba' },
        auth: false,
      });
      expect((await res.json()).code).toBe('AUTH_CONFIG_ERROR');
    } finally {
      process.env.AUTH_SECRET = secreto;
    }
  });

  it('para borrar un cliente pide como mucho un proyecto [RV300-M6]', async () => {
    await req('/clients/c1', { method: 'DELETE' });

    expect(client.findUnique.mock.calls[0][0].include).toEqual({ projects: { select: { id: true }, take: 1 } });
  });

  it('si la base falla al autenticar responde 500 y no 401 [RV300-M8]', async () => {
    stub('user', { findUnique: async () => { throw new Error('connect ECONNREFUSED'); } });

    const res = await req('/clients');

    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('AUTH_ERROR');
  });
});

describe('token ilegible (#215)', () => {
  it('un token cuyo contenido no es JSON responde 401 y no 500', async () => {
    const parte = (texto) => Buffer.from(texto).toString('base64url');
    const token = `${parte('{"alg":"HS256","typ":"JWT"}')}.${parte('no-json')}.firma`;

    const res = await fetch(`${base}/clients`, { headers: { Authorization: `Bearer ${token}` } });

    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe('INVALID_TOKEN');
  });
});

describe('GET /stats: errores y totales (#212)', () => {
  const bases = (aggregate, count = async () => 0) => {
    stub('project', { count, findMany: async () => [] });
    stub('client', { count: async () => 0 });
    stub('transaction', { aggregate, findMany: async () => [] });
    stub('contactMessage', { count: async () => 0 });
  };

  it('un error de Prisma sin traducción responde STATS_FETCH_ERROR [RV301-I1]', async () => {
    bases(async () => {
      throw Object.assign(new Error('The table does not exist'), { code: 'P2021' });
    });

    const res = await req('/stats');

    expect(await res.json()).toMatchObject({ error: 'Error al obtener estadísticas', code: 'STATS_FETCH_ERROR' });
  });

  it('pide ingresos y egresos en paralelo y no los cruza [RV301-M4]', async () => {
    let primeraTandaTerminada = false;
    const egresosPedidosDespues = [];
    bases(
      async ({ where }) => {
        // Los totales del mes (#333) también suman, con filtro de fecha.
        if (where.type === 'EXPENSE' && !where.date) egresosPedidosDespues.push(primeraTandaTerminada);
        return { _sum: { amount: where.type === 'INCOME' ? 300 : 100 } };
      },
      () => new Promise((listo) => setImmediate(() => { primeraTandaTerminada = true; listo(0); })),
    );

    const data = await (await req('/stats')).json();

    expect(data).toMatchObject({ totalIncome: 300, totalExpenses: 100 });
    expect(egresosPedidosDespues).toEqual([false]);
  });
});
