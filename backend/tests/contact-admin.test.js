import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

// Gestión de los mensajes de contacto desde el panel (#227). El envío público se prueba en contact.test.js.
process.env.AUTH_SECRET ||= 'secreto-solo-para-pruebas';

let server;
let base;
let rol;
let contactMessage;

const mensaje = { id: 'm1', name: 'Ana', email: 'ana@ejemplo.com', message: 'Hola', status: 'PENDING' };

const pedir = (ruta, { method = 'GET', body, token = true } = {}) =>
  fetch(`${base}/contact${ruta}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${jwt.sign({ userId: 'u1' }, process.env.AUTH_SECRET)}` }),
    },
    body: body && JSON.stringify(body),
  });

const stub = (nombre, valor) =>
  Object.defineProperty(prisma, nombre, { value: valor, configurable: true });

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

beforeEach(() => {
  rol = 'ADMIN';
  stub('user', { findUnique: async () => ({ id: 'u1', role: rol }) });
  contactMessage = {
    findMany: jest.fn(async () => [mensaje]),
    findUnique: jest.fn(async ({ where }) => (where.id === 'm1' ? mensaje : null)),
    update: jest.fn(async ({ data }) => ({ ...mensaje, ...data })),
  };
  stub('contactMessage', contactMessage);
});

const rutas = [
  ['GET', ''],
  ['GET', '/m1'],
  ['PATCH', '/m1'],
];

describe('permisos de los mensajes (#227)', () => {
  it.each(rutas)('%s /contact%s sin token responde 401', async (method, ruta) => {
    const res = await pedir(ruta, { method, token: false, body: method === 'PATCH' ? { status: 'READ' } : undefined });
    expect(res.status).toBe(401);
    expect(contactMessage.update).not.toHaveBeenCalled();
  });

  it.each(['EDITOR', 'VIEWER'])('%s recibe 403 en las tres rutas', async (r) => {
    rol = r;
    for (const [method, ruta] of rutas) {
      const res = await pedir(ruta, { method, body: method === 'PATCH' ? { status: 'READ' } : undefined });
      expect(res.status).toBe(403);
    }
    expect(contactMessage.findMany).not.toHaveBeenCalled();
    expect(contactMessage.update).not.toHaveBeenCalled();
  });
});

describe('GET /api/contact (#227)', () => {
  it('sin filtro devuelve la bandeja, sin archivados, del más nuevo al más viejo', async () => {
    const res = await pedir('');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([mensaje]);
    expect(contactMessage.findMany).toHaveBeenCalledWith({
      where: { status: { not: 'ARCHIVED' } },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('filtra por estado', async () => {
    await pedir('?status=ARCHIVED');
    expect(contactMessage.findMany).toHaveBeenCalledWith({
      where: { status: 'ARCHIVED' },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('rechaza un estado que no existe', async () => {
    const res = await pedir('?status=BORRADO');
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('VALIDATION_ERROR');
    expect(contactMessage.findMany).not.toHaveBeenCalled();
  });

  it('responde 500 uniforme si falla la base', async () => {
    contactMessage.findMany.mockRejectedValueOnce(new Error('caída'));
    const res = await pedir('');
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('MESSAGE_LIST_ERROR');
  });
});

describe('GET /api/contact/:id (#227)', () => {
  it('devuelve el mensaje', async () => {
    const res = await pedir('/m1');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(mensaje);
  });

  it('responde 404 si no existe', async () => {
    const res = await pedir('/otro');
    expect(res.status).toBe(404);
    expect((await res.json()).code).toBe('MESSAGE_NOT_FOUND');
  });

  it('rechaza un id en blanco', async () => {
    const res = await pedir('/%20');
    expect(res.status).toBe(400);
    expect(contactMessage.findUnique).not.toHaveBeenCalled();
  });

  it('responde 500 uniforme si falla la base', async () => {
    contactMessage.findUnique.mockRejectedValueOnce(new Error('caída'));
    const res = await pedir('/m1');
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('MESSAGE_GET_ERROR');
  });
});

describe('PATCH /api/contact/:id (#227)', () => {
  it.each(['PENDING', 'READ', 'REPLIED', 'ARCHIVED'])('cambia el estado a %s', async (status) => {
    const res = await pedir('/m1', { method: 'PATCH', body: { status, message: 'no se edita' } });
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe(status);
    expect(contactMessage.update).toHaveBeenCalledWith({ where: { id: 'm1' }, data: { status } });
  });

  it.each([{}, { status: 'BORRADO' }, { status: 1 }])('rechaza %j', async (body) => {
    const res = await pedir('/m1', { method: 'PATCH', body });
    expect(res.status).toBe(400);
    expect(contactMessage.update).not.toHaveBeenCalled();
  });

  it('responde 404 si no existe', async () => {
    const res = await pedir('/otro', { method: 'PATCH', body: { status: 'READ' } });
    expect(res.status).toBe(404);
    expect(contactMessage.update).not.toHaveBeenCalled();
  });

  it('responde 500 uniforme si falla la base', async () => {
    contactMessage.update.mockRejectedValueOnce(new Error('caída'));
    const res = await pedir('/m1', { method: 'PATCH', body: { status: 'READ' } });
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('MESSAGE_UPDATE_ERROR');
  });
});
