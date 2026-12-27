import { describe, it, expect, beforeAll, afterAll, afterEach, jest } from '@jest/globals';
import { Writable } from 'node:stream';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { crearLogger, resolverNivel } from '../src/lib/logger.js';

let server;
let base;

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());
afterEach(() => {
  delete prisma.$queryRaw;
});

const stubBase = (impl) =>
  Object.defineProperty(prisma, '$queryRaw', { value: impl, configurable: true });

describe('nivel del logger', () => {
  it('usa LOG_LEVEL cuando es un nivel válido', () => {
    expect(resolverNivel({ LOG_LEVEL: 'debug' })).toBe('debug');
  });
  it('ignora un LOG_LEVEL inválido y usa info', () => {
    expect(resolverNivel({ LOG_LEVEL: 'ruidoso' })).toBe('info');
  });
  it('queda en silent en test y en info por defecto', () => {
    expect(resolverNivel({ NODE_ENV: 'test' })).toBe('silent');
    expect(resolverNivel({})).toBe('info');
  });
});

describe('request id', () => {
  it('genera un id y lo devuelve en el header', async () => {
    stubBase(async () => [{ '?column?': 1 }]);
    const res = await fetch(`${base}/health`);
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('respeta un X-Request-Id válido del cliente', async () => {
    stubBase(async () => [{ '?column?': 1 }]);
    const res = await fetch(`${base}/health`, { headers: { 'X-Request-Id': 'abc-123' } });
    expect(res.headers.get('x-request-id')).toBe('abc-123');
  });

  it('descarta un X-Request-Id inválido y genera uno propio', async () => {
    stubBase(async () => [{ '?column?': 1 }]);
    const res = await fetch(`${base}/health`, { headers: { 'X-Request-Id': 'a b<script>' } });
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('incluye requestId en las respuestas de error y es el mismo del header', async () => {
    const res = await fetch(`${base}/clients`);
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.requestId).toBe(res.headers.get('x-request-id'));
  });
});

describe('logs con request id', () => {
  it('cada línea del logger del request lleva el reqId', async () => {
    const lineas = [];
    const salida = new Writable({
      write(chunk, _enc, cb) {
        lineas.push(JSON.parse(chunk.toString()));
        cb();
      },
    });
    const logger = crearLogger({ level: 'info' }, salida);
    const { contextoDeRequest } = await import('../src/lib/contexto.js');
    contextoDeRequest.run({ reqId: 'req-1' }, () => logger.info('hola'));
    expect(lineas[0]).toMatchObject({ msg: 'hola', reqId: 'req-1' });
  });
});

describe('GET /api/health', () => {
  it('responde 200 si la base contesta', async () => {
    const consulta = jest.fn(async () => [{ '?column?': 1 }]);
    stubBase(consulta);
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'ok' });
    expect(consulta).toHaveBeenCalledTimes(1);
  });

  it('responde 503 con el formato uniforme si la base falla', async () => {
    stubBase(async () => {
      throw new Error('connection refused');
    });
    const res = await fetch(`${base}/health`);
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body).toMatchObject({ code: 'DB_UNAVAILABLE', status: 503 });
    expect(body.requestId).toBe(res.headers.get('x-request-id'));
    expect(JSON.stringify(body)).not.toContain('connection refused');
  });

  it('responde 503 si la base no contesta a tiempo', async () => {
    stubBase(() => new Promise(() => {}));
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(503);
  }, 10000);
});
