import {
  jest,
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
import {
  LIMITE_DE_LOGIN,
  almacenDeLogin,
} from '../src/middlewares/rateLimit.js';

let server;
let base;
let authSecretPrevio;

beforeAll(() => {
  authSecretPrevio = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = 'clave-de-prueba';
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => {
  if (authSecretPrevio === undefined) {
    delete process.env.AUTH_SECRET;
  } else {
    process.env.AUTH_SECRET = authSecretPrevio;
  }
  server.close();
});

beforeEach(() => {
  almacenDeLogin.resetAll();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('límite de intentos de login por IP (#216)', () => {
  const login = (body) =>
    fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it(`el intento fallido ${LIMITE_DE_LOGIN + 1} en 15 minutos responde 429`, async () => {
    Object.defineProperty(prisma, 'user', {
      value: { findUnique: jest.fn(async () => null) },
      configurable: true,
    });

    const intentoFallido = () =>
      login({ email: 'admin@folkode.com.ar', password: 'clave-incorrecta' });

    for (let i = 0; i < LIMITE_DE_LOGIN; i++) {
      const res = await intentoFallido();
      expect(res.status).toBe(401);
    }

    const resBloqueado = await intentoFallido();
    expect(resBloqueado.status).toBe(429);
    const cuerpo = await resBloqueado.json();
    expect(cuerpo).toMatchObject({
      code: 'RATE_LIMIT',
      status: 429,
    });
    expect(cuerpo.error).toMatch(/Demasiados intentos fallidos/i);
  });

  it('los logins exitosos no se cuentan como intentos fallidos', async () => {
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.default.hash('clave-correcta', 10);

    Object.defineProperty(prisma, 'user', {
      value: {
        findUnique: jest.fn(async () => ({
          id: 'u-admin',
          email: 'admin@folkode.com.ar',
          password: hash,
          role: 'ADMIN',
        })),
      },
      configurable: true,
    });

    for (let i = 0; i < LIMITE_DE_LOGIN + 2; i++) {
      const res = await login({
        email: 'admin@folkode.com.ar',
        password: 'clave-correcta',
      });
      expect(res.status).toBe(200);
    }
  });
});
