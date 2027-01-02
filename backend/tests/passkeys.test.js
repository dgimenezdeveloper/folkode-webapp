import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { almacenesDeHuella, LIMITE_DE_CLAVE_AL_ACTIVAR } from '../src/middlewares/rateLimit.js';
import { correnLasPruebasConBase, prepararBaseDePruebas, limpiarBase, crearUsuarioDePrueba } from './helpers/db.js';
import { crearAutenticador } from './helpers/autenticador.js';

const conBase = correnLasPruebasConBase() ? describe : describe.skip;
const CLAVE = 'clave-larga-de-prueba';
const DIA = 24 * 60 * 60;

conBase('entrar con huella, rostro o PIN (#359)', () => {
  let server;
  let base;
  let previo;
  let usuario;
  let token;

  const pedir = async (ruta, { metodo = 'POST', body, sesion, origen } = {}) => {
    const res = await fetch(base + ruta, {
      method: metodo,
      headers: {
        'content-type': 'application/json',
        ...(sesion ? { authorization: `Bearer ${sesion}` } : {}),
        ...(origen ? { origin: origen } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  const opcionesDeRegistro = (sesion = token, password = CLAVE) =>
    pedir('/auth/passkeys/opciones-de-registro', { sesion, body: { password } });
  const opcionesDeIngreso = async (body = {}) => (await pedir('/auth/passkeys/opciones-de-ingreso', { body })).body;
  const activar = async (celular = crearAutenticador(), sesion = token) => {
    const { body: opciones } = await opcionesDeRegistro(sesion);
    const res = await pedir('/auth/passkeys', {
      sesion,
      body: { nombre: 'Celular de prueba', respuesta: celular.registrar(opciones) },
    });
    return { celular, res };
  };
  const ingresar = (respuesta) => pedir('/auth/passkeys/ingresar', { body: { respuesta } });
  const listar = (sesion = token) => pedir('/auth/passkeys', { metodo: 'GET', sesion });

  beforeAll(() => {
    prepararBaseDePruebas();
    previo = { ...process.env };
    process.env.AUTH_SECRET = 'clave-de-prueba';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    delete process.env.PANEL_URL;
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}/api`;
  }, 60000);

  afterAll(async () => {
    process.env = previo;
    server.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await limpiarBase();
    await prisma.webAuthnChallenge.deleteMany();
    await Promise.all(almacenesDeHuella.map((a) => a.resetAll()));
    usuario = await crearUsuarioDePrueba({ email: 'huella@example.com', password: CLAVE });
    token = (await pedir('/auth/login', { body: { email: usuario.email, password: CLAVE } })).body.token;
  });

  it('la sesión dura 21 días y el ingreso no expone datos internos', async () => {
    const res = await pedir('/auth/login', { body: { email: usuario.email, password: CLAVE } });
    const { exp, iat } = jwt.decode(res.body.token);
    expect(exp - iat).toBe(21 * DIA);
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('tokenVersion');
  });

  it('un token anterior, sin versión, sigue valiendo', async () => {
    const viejo = jwt.sign({ userId: usuario.id, role: 'ADMIN' }, 'clave-de-prueba');
    expect((await listar(viejo)).status).toBe(200);
  });

  it('activa un celular y entra con él, sin correo ni contraseña', async () => {
    const { celular, res } = await activar();
    expect(res.status).toBe(201);
    expect(res.body).toEqual(expect.objectContaining({ id: celular.id, nombre: 'Celular de prueba' }));

    const opciones = await opcionesDeIngreso();
    expect(opciones).toEqual(expect.objectContaining({ userVerification: 'required', rpId: 'localhost' }));
    const ingreso = await ingresar(celular.firmar(opciones));
    expect(ingreso.status).toBe(200);
    expect(ingreso.body.user.email).toBe(usuario.email);
    expect((await listar(ingreso.body.token)).body).toHaveLength(1);
    expect((await listar()).body[0].usadoEn).not.toBeNull();
  });

  it('para desbloquear pide solo la llave de ese celular', async () => {
    const { celular } = await activar();
    const opciones = await opcionesDeIngreso({ credentialId: celular.id });
    expect(opciones.allowCredentials.map((c) => c.id)).toEqual([celular.id]);
  });

  it('pide la contraseña actual para activar, y limita los intentos', async () => {
    const mala = await opcionesDeRegistro(token, 'otra');
    expect(mala.status).toBe(403);
    expect(mala.body.code).toBe('WRONG_PASSWORD');
    for (let i = 1; i < LIMITE_DE_CLAVE_AL_ACTIVAR; i++) await opcionesDeRegistro(token, 'otra');
    expect((await opcionesDeRegistro()).status).toBe(429);
  });

  it('sin sesión no se puede activar, listar ni dar de baja', async () => {
    expect((await opcionesDeRegistro(null)).status).toBe(401);
    expect((await listar(null)).status).toBe(401);
    expect((await pedir('/auth/passkeys/x', { metodo: 'DELETE' })).status).toBe(401);
  });

  it('VIEWER no puede activar un celular', async () => {
    await prisma.user.update({ where: { id: usuario.id }, data: { role: 'VIEWER' } });
    expect((await opcionesDeRegistro()).status).toBe(403);
  });

  it('cada desafío sirve una sola vez', async () => {
    const { celular } = await activar();
    const respuesta = celular.firmar(await opcionesDeIngreso());
    expect((await ingresar(respuesta)).status).toBe(200);
    expect((await ingresar(respuesta)).status).toBe(401);
  });

  it('rechaza un desafío vencido', async () => {
    const { celular } = await activar();
    const respuesta = celular.firmar(await opcionesDeIngreso());
    await prisma.webAuthnChallenge.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await ingresar(respuesta)).status).toBe(401);
  });

  it('un desafío de registro no sirve para entrar', async () => {
    const { celular } = await activar();
    const { body: registro } = await opcionesDeRegistro();
    expect((await ingresar(celular.firmar({ challenge: registro.challenge, rpId: 'localhost' }))).status).toBe(401);
  });

  it.each([
    ['desde otro sitio', { desde: 'https://otro.example.com' }],
    ['sin verificar a la persona', { verificado: false }],
  ])('rechaza el ingreso %s', async (_caso, opciones) => {
    const { celular } = await activar();
    expect((await ingresar(celular.firmar(await opcionesDeIngreso(), opciones))).status).toBe(401);
  });

  it('no registra un celular que no verificó a la persona', async () => {
    const celular = crearAutenticador();
    const { body: opciones } = await opcionesDeRegistro();
    const res = await pedir('/auth/passkeys', {
      sesion: token,
      body: { nombre: 'x', respuesta: celular.registrar(opciones, { verificado: false }) },
    });
    expect(res.status).toBe(400);
    expect((await listar()).body).toHaveLength(0);
  });

  it('nadie ve ni da de baja el celular de otra cuenta', async () => {
    const { celular } = await activar();
    await crearUsuarioDePrueba({ email: 'otra@example.com', password: CLAVE });
    const ajeno = (await pedir('/auth/login', { body: { email: 'otra@example.com', password: CLAVE } })).body.token;
    expect((await listar(ajeno)).body).toHaveLength(0);
    expect((await pedir(`/auth/passkeys/${celular.id}`, { metodo: 'DELETE', sesion: ajeno })).status).toBe(404);
    expect((await listar()).body).toHaveLength(1);
  });

  it('dar de baja cierra las sesiones abiertas y ese celular ya no entra', async () => {
    const { celular } = await activar();
    const otraSesion = (await ingresar(celular.firmar(await opcionesDeIngreso()))).body.token;

    expect((await pedir(`/auth/passkeys/${celular.id}`, { metodo: 'DELETE', sesion: token })).status).toBe(204);

    expect((await listar(token)).status).toBe(401);
    expect((await listar(otraSesion)).status).toBe(401);
    const ingreso = await ingresar(celular.firmar(await opcionesDeIngreso()));
    expect(ingreso.status).toBe(401);
    expect(ingreso.body.code).toBe('UNKNOWN_PASSKEY');
  });

  it('cerrar todas las sesiones corta las propias y deja el celular activado (#366)', async () => {
    const { celular } = await activar();
    const otraSesion = (await ingresar(celular.firmar(await opcionesDeIngreso()))).body.token;
    await crearUsuarioDePrueba({ email: 'otra@example.com', password: CLAVE });
    const ajena = (await pedir('/auth/login', { body: { email: 'otra@example.com', password: CLAVE } })).body.token;

    expect((await pedir('/auth/cerrar-sesiones', { sesion: token })).status).toBe(204);

    expect((await listar(token)).status).toBe(401);
    expect((await listar(otraSesion)).status).toBe(401);
    expect((await listar(ajena)).status).toBe(200);
    expect((await ingresar(celular.firmar(await opcionesDeIngreso()))).status).toBe(200);
  });

  const comprobar = (respuesta) => pedir('/auth/passkeys/comprobar', { body: { respuesta } });

  it('desbloquear comprueba la huella sin entregar una sesión (#366)', async () => {
    const { celular } = await activar();
    const firma = celular.firmar(await opcionesDeIngreso());
    expect(await comprobar(firma)).toEqual({ status: 204, body: null });
    expect((await comprobar(firma)).status).toBe(401);
    await pedir(`/auth/passkeys/${celular.id}`, { metodo: 'DELETE', sesion: token });
    expect((await comprobar(celular.firmar(await opcionesDeIngreso()))).body.code).toBe('UNKNOWN_PASSKEY');
  });

  it('los fallos desde un origen no bloquean la llave para los demás (#366)', async () => {
    const { celular } = await activar();
    const desde = async (ip, respuesta) =>
      (await fetch(`${base}/auth/passkeys/comprobar`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
        body: JSON.stringify({ respuesta }),
      })).status;
    const previoProxy = app.get('trust proxy');
    app.set('trust proxy', 1);
    try {
      const mala = async () => celular.firmar(await opcionesDeIngreso(), { verificado: false });
      for (let i = 0; i < 10; i += 1) await desde('203.0.113.1', await mala());
      expect(await desde('203.0.113.1', await mala())).toBe(429);
      expect(await desde('203.0.113.2', celular.firmar(await opcionesDeIngreso()))).toBe(204);
    } finally {
      app.set('trust proxy', previoProxy);
    }
  });

  it('sin la clave del servidor el ingreso con huella responde error (#366)', async () => {
    const { celular } = await activar();
    const firma = celular.firmar(await opcionesDeIngreso());
    const clave = process.env.AUTH_SECRET;
    delete process.env.AUTH_SECRET;
    try {
      const res = await ingresar(firma);
      expect(res.status).toBe(500);
      expect(res.body.code).toBe('AUTH_CONFIG_ERROR');
    } finally {
      process.env.AUTH_SECRET = clave;
    }
  });
});
