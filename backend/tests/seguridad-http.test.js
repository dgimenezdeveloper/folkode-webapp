import express from 'express';
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
} from '@jest/globals';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { corsMiddleware, leerCorsOrigins } from '../src/middlewares/cors.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';

let server;
let base;

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => server.close());

// El health check no puede depender de que haya un PostgreSQL levantado.
beforeEach(() => {
  Object.defineProperty(prisma, '$queryRaw', { value: async () => [], configurable: true });
});

afterEach(() => {
  delete prisma.$queryRaw;
});

describe('Utilidad leerCorsOrigins (#216)', () => {
  it('quita las barras finales de cada origen [RV302-M1]', () => {
    expect(leerCorsOrigins('https://www.folkode.com.ar/, http://localhost:3000//')).toEqual([
      'https://www.folkode.com.ar',
      'http://localhost:3000',
    ]);
  });

  it('usa http://localhost:3000 por defecto si no se define variable o está vacía', () => {
    expect(leerCorsOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(leerCorsOrigins('')).toEqual(['http://localhost:3000']);
    expect(leerCorsOrigins('   ')).toEqual(['http://localhost:3000']);
    expect(leerCorsOrigins(' , , ')).toEqual(['http://localhost:3000']);
  });

  it('separa orígenes por comas y recorta espacios', () => {
    const origenes = leerCorsOrigins(
      ' http://localhost:3000 , https://folkode.com.ar ',
    );
    expect(origenes).toEqual([
      'http://localhost:3000',
      'https://folkode.com.ar',
    ]);
  });
});

describe('Cabeceras de seguridad y Helmet (#216)', () => {
  it('no expone la cabecera X-Powered-By', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.headers.get('x-powered-by')).toBeNull();
  });

  it('incluye las cabeceras de seguridad de Helmet', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('SAMEORIGIN');
  });
});

describe('Control de acceso CORS con lista blanca (#216)', () => {
  it('rechaza un origen no permitido con 403 y código CORS_ERROR', async () => {
    const res = await fetch(`${base}/health`, {
      headers: { Origin: 'http://origen-no-autorizado.com' },
    });

    expect(res.status).toBe(403);
    const cuerpo = await res.json();
    expect(cuerpo).toMatchObject({
      code: 'CORS_ERROR',
      status: 403,
    });
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('permite un origen autorizado y responde con la cabecera adecuada', async () => {
    const res = await fetch(`${base}/health`, {
      headers: { Origin: 'http://localhost:3000' },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:3000',
    );
  });

  it('maneja peticiones preflight OPTIONS según la lista blanca', async () => {
    const permitido = await fetch(`${base}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:3000',
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(permitido.status).toBe(204);
    expect(permitido.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:3000',
    );

    const rechazado = await fetch(`${base}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://origen-no-autorizado.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(rechazado.status).toBe(403);
    expect(rechazado.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('permite peticiones sin cabecera Origin (herramientas locales, SSR)', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
  });

  it('aplica orígenes personalizados configurados mediante leerCorsOrigins', async () => {
    const customApp = express();
    customApp.use(corsMiddleware(leerCorsOrigins('https://folkode.com.ar')));
    customApp.get('/ping', (_req, res) => res.json({ ok: true }));
    customApp.use(errorHandler);

    const customServer = customApp.listen(0);
    const customBase = `http://127.0.0.1:${customServer.address().port}`;

    try {
      const ok = await fetch(`${customBase}/ping`, {
        headers: { Origin: 'https://folkode.com.ar' },
      });
      expect(ok.status).toBe(200);
      expect(ok.headers.get('access-control-allow-origin')).toBe(
        'https://folkode.com.ar',
      );

      const bloqueado = await fetch(`${customBase}/ping`, {
        headers: { Origin: 'http://localhost:3000' },
      });
      expect(bloqueado.status).toBe(403);
      expect(await bloqueado.json()).toMatchObject({
        code: 'CORS_ERROR',
        status: 403,
      });
    } finally {
      await new Promise((resolve) => customServer.close(resolve));
    }
  });
});

describe('Límite de cuerpo JSON express.json ({ limit: "100kb" }) (#216)', () => {
  it('rechaza con 413 si el cuerpo excede los 100kb', async () => {
    const cargaGrande = { data: 'a'.repeat(1024 * 105) }; // ~105 KB
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cargaGrande),
    });

    expect(res.status).toBe(413);
    const cuerpo = await res.json();
    expect(cuerpo).toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      status: 413,
    });
  });
});
