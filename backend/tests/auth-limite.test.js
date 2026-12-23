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
});

const usuarioOriginal = Object.getOwnPropertyDescriptor(prisma, 'user');

afterEach(() => {
  if (usuarioOriginal) Object.defineProperty(prisma, 'user', usuarioOriginal);
  else delete prisma.user;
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

describe('quién queda bloqueado y por qué (#216)', () => {
  const login = (body) =>
    fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  const usuario = (findUnique) =>
    Object.defineProperty(prisma, 'user', { value: { findUnique }, configurable: true });

  const admin = async () => ({
    id: 'u-admin',
    email: 'admin@folkode.com.ar',
    password: await (await import('bcryptjs')).default.hash('clave-correcta', 4),
    role: 'ADMIN',
  });

  const fallar = async (email, veces = LIMITE_DE_LOGIN) => {
    for (let i = 0; i < veces; i++) await login({ email, password: 'clave-incorrecta' });
  };

  it('los fallos de un email no bloquean a otro que entra desde la misma IP [RV302-I2]', async () => {
    usuario(async () => null);
    await fallar('a@folkode.com.ar');
    const datos = await admin();
    usuario(async () => datos);

    const res = await login({ email: 'admin@folkode.com.ar', password: 'clave-correcta' });

    expect(res.status).toBe(200);
  });

  it('cambiar mayúsculas en el email no da intentos nuevos [RV302-I2]', async () => {
    usuario(async () => null);
    await fallar('admin@folkode.com.ar');

    const res = await login({ email: 'ADMIN@Folkode.com.ar', password: 'clave-incorrecta' });

    expect(res.status).toBe(429);
  });

  it('una caída de la base no cuenta como intento fallido [RV302-I3]', async () => {
    usuario(async () => {
      throw new Error('connect ECONNREFUSED');
    });
    await fallar('admin@folkode.com.ar');
    const datos = await admin();
    usuario(async () => datos);

    const res = await login({ email: 'admin@folkode.com.ar', password: 'clave-correcta' });

    expect(res.status).toBe(200);
  });
});
