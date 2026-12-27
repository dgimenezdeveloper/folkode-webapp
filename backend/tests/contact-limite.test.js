import { jest, describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { LIMITE_DE_CONTACTO } from '../src/middlewares/rateLimit.js';

// Sin clave no hay aviso por correo (#314): ninguna prueba sale a la red.
delete process.env.BREVO_API_KEY;

let server;
let base;
const create = jest.fn(async () => ({ id: 'm1' }));

beforeAll(() => {
  Object.defineProperty(prisma, 'contactMessage', { value: { create }, configurable: true });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
afterAll(() => server.close());

describe('límite de envíos de contacto por IP (#213)', () => {
  it(`el envío ${LIMITE_DE_CONTACTO + 1} en un minuto responde 429 y no se guarda`, async () => {
    const enviar = () =>
      fetch(`${base}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Ana', email: 'ana@ejemplo.com', message: 'Mensaje de prueba largo.' }),
      });

    for (let i = 0; i < LIMITE_DE_CONTACTO; i++) {
      expect((await enviar()).status).toBe(201);
    }
    const res = await enviar();
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ code: 'RATE_LIMIT', status: 429 });
    expect(create).toHaveBeenCalledTimes(LIMITE_DE_CONTACTO);
  });
});
