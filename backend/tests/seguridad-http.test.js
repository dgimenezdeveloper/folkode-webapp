import { jest, describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { app } from '../src/app.js';
import { leerCorsOrigins } from '../src/middlewares/cors.js';

let server;
let base;

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => server.close());

describe('Utilidad leerCorsOrigins (#216)', () => {
  it('usa http://localhost:3000 por defecto si no se define variable', () => {
    expect(leerCorsOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(leerCorsOrigins('')).toEqual(['http://localhost:3000']);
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

  it('permite peticiones sin cabecera Origin (herramientas locales, SSR)', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
  });
});

describe('Límite de cuerpo JSON express.json ({ limit: "100kb" }) (#216)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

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
