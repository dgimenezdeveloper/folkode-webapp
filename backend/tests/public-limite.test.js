import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { LIMITE_DE_PUBLICO } from '../src/middlewares/rateLimit.js';

let server;
let base;

beforeAll(() => {
  Object.defineProperty(prisma, 'teamMember', {
    value: { findMany: async () => [] },
    configurable: true,
  });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/public`;
});
afterAll(() => server.close());

describe('límite de la API pública por IP (#226)', () => {
  it(`la petición ${LIMITE_DE_PUBLICO + 1} en un minuto responde 429 sin caché`, async () => {
    for (let i = 0; i < LIMITE_DE_PUBLICO; i++) {
      expect((await fetch(`${base}/team`)).status).toBe(200);
    }
    const res = await fetch(`${base}/team`);
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ code: 'RATE_LIMIT', status: 429 });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
