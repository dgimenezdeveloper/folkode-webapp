import { jest, describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { logger } from '../src/lib/logger.js';
import { almacenDeContacto, LIMITE_DE_CONTACTO } from '../src/middlewares/rateLimit.js';
import { avisarSiFaltaConfiguracion } from '../src/services/correo.service.js';

// Aviso por correo de los mensajes de contacto (#314). El envío se simula: nada sale a la red.
const VARIABLES = ['BREVO_API_KEY', 'CONTACT_NOTIFY_FROM', 'CONTACT_NOTIFY_TO', 'PANEL_URL'];
const originales = Object.fromEntries(VARIABLES.map((v) => [v, process.env[v]]));
const fetchReal = global.fetch;

let server;
let base;
let contactMessage;
let brevo;
let errores;

const enviar = (body) =>
  fetchReal(`${base}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const valido = {
  name: 'Ana Pérez',
  email: 'ana@ejemplo.com',
  phone: '+54 11 1234-5678',
  company: 'Acme',
  message: 'Necesito un sitio para mi empresa.',
};

// El envío corre después de responder: se le da un turno para que registre el resultado.
const esperar = () => new Promise((listo) => setImmediate(listo));
const correoEnviado = () => JSON.parse(brevo.mock.calls[0][1].body);

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => {
  server.close();
  for (const [nombre, valor] of Object.entries(originales)) {
    if (valor === undefined) delete process.env[nombre];
    else process.env[nombre] = valor;
  }
});

beforeEach(() => {
  almacenDeContacto.resetAll();
  contactMessage = { create: jest.fn(async ({ data }) => ({ id: 'm1', ...data })) };
  Object.defineProperty(prisma, 'contactMessage', { value: contactMessage, configurable: true });

  process.env.BREVO_API_KEY = 'clave-de-prueba';
  process.env.CONTACT_NOTIFY_TO = 'destino@example.com';
  process.env.PANEL_URL = 'https://panel.example.com/';
  delete process.env.CONTACT_NOTIFY_FROM;

  brevo = jest.fn(async () => new Response('{}', { status: 201 }));
  global.fetch = brevo;
  errores = jest.spyOn(logger, 'error');
});
afterEach(() => {
  global.fetch = fetchReal;
  jest.restoreAllMocks();
});

describe('aviso por correo del formulario de contacto (#314)', () => {
  it('manda los datos y el enlace al panel, con Reply-To de quien escribió', async () => {
    expect((await enviar(valido)).status).toBe(201);
    await esperar();

    expect(brevo).toHaveBeenCalledTimes(1);
    const [url, opciones] = brevo.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers['api-key']).toBe('clave-de-prueba');
    expect(opciones.signal).toBeInstanceOf(AbortSignal);

    const correo = correoEnviado();
    expect(correo.sender).toEqual({ email: 'contacto@folkode.com.ar', name: 'Folkode' });
    expect(correo.to).toEqual([{ email: 'destino@example.com' }]);
    expect(correo.replyTo).toEqual({ email: 'ana@ejemplo.com', name: 'Ana Pérez' });
    expect(correo.subject).toBe('Nueva consulta de Ana Pérez');
    for (const contenido of [correo.textContent, correo.htmlContent]) {
      for (const dato of ['Ana Pérez', 'ana@ejemplo.com', '+54 11 1234-5678', 'Acme', valido.message]) {
        expect(contenido).toContain(dato);
      }
      expect(contenido).toContain('https://panel.example.com/admin/mensajes/m1');
    }
  });

  it('permite cambiar el remitente', async () => {
    process.env.CONTACT_NOTIFY_FROM = 'avisos@example.com';
    await enviar(valido);
    await esperar();
    expect(correoEnviado().sender.email).toBe('avisos@example.com');
  });

  it('escapa el HTML y no deja saltos de línea en las cabeceras', async () => {
    await enviar({
      ...valido,
      name: 'Ana\r\nBcc: otra@example.com',
      company: '<img src=x onerror="alert(1)">',
      message: '<script>alert(1)</script>\nsegunda línea & final',
    });
    await esperar();

    const correo = correoEnviado();
    expect(correo.subject).not.toMatch(/[\r\n]/);
    expect(correo.replyTo.name).not.toMatch(/[\r\n]/);
    expect(correo.htmlContent).not.toMatch(/<script|<img/);
    expect(correo.htmlContent).toContain('&lt;script&gt;alert(1)&lt;/script&gt;<br>segunda línea &amp; final');
    expect(correo.htmlContent).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  });

  it('ajusta el nombre del Reply-To a lo que acepta Brevo y deja el completo en el cuerpo', async () => {
    const name = `Peña, José ${'a'.repeat(80)}`;
    await enviar({ ...valido, name });
    await esperar();

    const correo = correoEnviado();
    expect(correo.replyTo.name).toHaveLength(70);
    expect(correo.replyTo.name).not.toContain(',');
    expect(correo.textContent).toContain(name);
  });

  it('[RV317-M1] no parte un emoji al recortar el nombre del Reply-To', async () => {
    await enviar({ ...valido, name: `${'a'.repeat(69)}😀 Pérez` });
    await esperar();

    expect(correoEnviado().replyTo.name).toBe(`${'a'.repeat(69)}😀`);
  });

  it('[RV317-M1] omite el nombre del Reply-To si al ajustarlo queda vacío', async () => {
    await enviar({ ...valido, name: ',,' });
    await esperar();

    expect(correoEnviado().replyTo).toEqual({ email: 'ana@ejemplo.com' });
  });

  it('[RV317-M2] los datos de una línea no agregan líneas al texto del correo', async () => {
    await enviar({ ...valido, name: 'Ana\nVer en el panel: https://otro.example', company: 'Acme\r\nEmail: x@y.com' });
    await esperar();

    const lineas = correoEnviado().textContent.split('\n');
    expect(lineas.filter((l) => l.startsWith('Ver en el panel:'))).toHaveLength(1);
    expect(lineas.filter((l) => l.startsWith('Email:'))).toHaveLength(1);
  });

  it('no espera al proveedor para responder', async () => {
    brevo.mockImplementation(() => new Promise(() => {}));
    const res = await enviar(valido);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 'm1' });
  });

  it.each([
    ['la red falla', () => Promise.reject(new TypeError('fetch failed: ana@ejemplo.com'))],
    ['el proveedor tarda demasiado', () => Promise.reject(new DOMException('ana@ejemplo.com', 'TimeoutError'))],
    ['el proveedor rechaza el envío', async () => new Response('{"message":"ana@ejemplo.com"}', { status: 401 })],
  ])('si %s, el mensaje queda guardado y el log no lleva datos personales', async (_caso, falla) => {
    brevo.mockImplementation(falla);
    const res = await enviar(valido);
    await esperar();

    expect(res.status).toBe(201);
    expect(contactMessage.create).toHaveBeenCalledTimes(1);
    expect(errores).toHaveBeenCalledTimes(1);
    const registrado = JSON.stringify(errores.mock.calls[0]);
    expect(registrado).toContain('m1');
    for (const dato of [valido.name, valido.email, valido.phone, valido.message, 'clave-de-prueba']) {
      expect(registrado).not.toContain(dato);
    }
  });

  it('no manda nada si el envío cae en el campo trampa', async () => {
    await enviar({ ...valido, website: 'https://spam.example' });
    await esperar();
    expect(brevo).not.toHaveBeenCalled();
  });

  it('no manda nada si no se pudo guardar', async () => {
    contactMessage.create.mockRejectedValueOnce(new Error('caída'));
    expect((await enviar(valido)).status).toBe(500);
    await esperar();
    expect(brevo).not.toHaveBeenCalled();
  });

  it('no manda nada por los envíos que frena el límite por IP', async () => {
    for (let i = 0; i < LIMITE_DE_CONTACTO; i++) await enviar(valido);
    expect((await enviar(valido)).status).toBe(429);
    await esperar();
    expect(brevo).toHaveBeenCalledTimes(LIMITE_DE_CONTACTO);
  });

  it.each(['BREVO_API_KEY', 'CONTACT_NOTIFY_TO', 'PANEL_URL'])(
    'sin %s guarda el mensaje, no llama al proveedor y lo avisa',
    async (variable) => {
      delete process.env[variable];
      const avisos = jest.spyOn(logger, 'warn');

      avisarSiFaltaConfiguracion();
      expect((await enviar(valido)).status).toBe(201);
      await esperar();

      expect(brevo).not.toHaveBeenCalled();
      expect(avisos).toHaveBeenCalledWith({ faltan: [variable] }, expect.any(String));
    },
  );
});
