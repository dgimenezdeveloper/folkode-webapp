import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { LIMITE_DE_CONTACTO, almacenDeContacto } from '../src/middlewares/rateLimit.js';

// Formulario de contacto público (#213). El límite por IP se prueba en contact-limite.test.js,
// que tiene su propia instancia del limitador.
// Sin clave no hay aviso por correo (#314): ninguna prueba sale a la red.
delete process.env.BREVO_API_KEY;

let server;
let base;
let contactMessage;

const enviar = (body) =>
  fetch(`${base}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const valido = {
  name: 'Ana Pérez',
  email: 'ana@ejemplo.com',
  message: 'Necesito un sitio para mi empresa.',
};

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

beforeEach(() => {
  almacenDeContacto.resetAll();
  contactMessage = { create: jest.fn(async ({ data }) => ({ id: 'm1', status: 'PENDING', ...data })) };
  Object.defineProperty(prisma, 'contactMessage', { value: contactMessage, configurable: true });
});

describe('POST /api/contact (#213)', () => {
  it('guarda un envío válido, sin token, con teléfono y empresa', async () => {
    const res = await enviar({ ...valido, phone: '+54 11 1234-5678', company: 'Acme' });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 'm1' });
    expect(contactMessage.create).toHaveBeenCalledWith({
      data: { ...valido, phone: '+54 11 1234-5678', company: 'Acme' },
    });
  });

  it('rechaza datos inválidos con el detalle por campo y no guarda', async () => {
    const res = await enviar({ name: 'A', email: 'no-es-email', message: 'corto' });
    expect(res.status).toBe(400);
    const cuerpo = await res.json();
    expect(cuerpo.code).toBe('VALIDATION_ERROR');
    expect(cuerpo.details.map((d) => d.field).sort()).toEqual(['email', 'message', 'name']);
    expect(contactMessage.create).not.toHaveBeenCalled();
  });

  it('ignora en silencio los envíos que completan el campo trampa', async () => {
    const res = await enviar({ ...valido, website: 'https://spam.example' });
    expect(res.status).toBe(201);
    expect(contactMessage.create).not.toHaveBeenCalled();
  });

  it('responde 500 uniforme si falla la base', async () => {
    contactMessage.create.mockRejectedValueOnce(new Error('caída'));
    const res = await enviar(valido);
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: 'No se pudo enviar el mensaje', code: 'CONTACT_ERROR' });
  });

  it('cada prueba arranca con el límite en cero, así que se pueden sumar casos sin arrastrar el 429 [RV286-M2]', async () => {
    for (let i = 0; i < LIMITE_DE_CONTACTO; i++) {
      expect((await enviar(valido)).status).toBe(201);
    }
  });
});
