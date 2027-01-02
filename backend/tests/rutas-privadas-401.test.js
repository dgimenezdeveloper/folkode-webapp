import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';

const RUTAS_PUBLICAS = new Set([
  'GET /api/health',
  'POST /api/auth/login',
  // Ingreso con huella (#359): la firma del dispositivo es la credencial.
  'POST /api/auth/passkeys/opciones-de-ingreso',
  'POST /api/auth/passkeys/ingresar',
  'POST /api/auth/passkeys/comprobar',
  'POST /api/contact',
  'GET /api/public/projects',
  'GET /api/public/projects/:slug',
  'GET /api/public/testimonials',
  'GET /api/public/team',
]);

function extraerPrefijo(regexp) {
  if (!regexp || regexp.fast_slash) return '';
  const fuente = regexp.source
    .replace(/^\^/, '')
    .replace(/\\\/\?\(\?=\\\/\|\$\)$/, '')
    .replace(/\\\//g, '/');
  return fuente === '/' ? '' : fuente;
}

function normalizarRuta(prefijo, subruta) {
  return `${prefijo}${subruta}`.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
}

function recolectarRutas(stack, prefijo = '') {
  const encontradas = [];

  for (const layer of stack) {
    if (layer.route) {
      const ruta = normalizarRuta(prefijo, layer.route.path);
      const metodos = Object.keys(layer.route.methods)
        .filter((m) => m !== '_all' && layer.route.methods[m])
        .map((m) => m.toUpperCase());

      for (const metodo of metodos) {
        encontradas.push({ metodo, ruta });
      }
    } else if (layer.name === 'router' && layer.handle?.stack) {
      const subPrefijo = `${prefijo}${extraerPrefijo(layer.regexp)}`;
      encontradas.push(...recolectarRutas(layer.handle.stack, subPrefijo));
    }
  }

  return encontradas;
}

const todasLasRutas = recolectarRutas(app._router.stack);
const rutasPrivadas = todasLasRutas.filter(
  ({ metodo, ruta }) => ruta.startsWith('/api') && !RUTAS_PUBLICAS.has(`${metodo} ${ruta}`),
);

let authSecretPrevio;

beforeAll(() => {
  authSecretPrevio = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = 'clave-secreta-rutas-401';
});

afterAll(() => {
  if (authSecretPrevio === undefined) delete process.env.AUTH_SECRET;
  else process.env.AUTH_SECRET = authSecretPrevio;
});

describe('Seguridad: todas las rutas /api no públicas exigen autenticación (#223)', () => {
  it('descubre todas las rutas privadas esperadas en app.js', () => {
    const firmas = rutasPrivadas.map(({ metodo, ruta }) => `${metodo} ${ruta}`).sort();
    // Piso mínimo, no lista exacta: cada ruta nueva se prueba abajo sin tener que anotarla acá.
    expect(firmas).toEqual(expect.arrayContaining([
      'DELETE /api/clients/:id',
      'DELETE /api/projects/:id',
      'DELETE /api/transactions/:id',
      'GET /api/clients',
      'GET /api/clients/:id',
      'GET /api/contact',
      'GET /api/contact/:id',
      'GET /api/projects',
      'GET /api/projects/:id',
      'GET /api/projects/options',
      'GET /api/stats',
      'GET /api/team',
      'GET /api/team/:id',
      'GET /api/testimonials',
      'GET /api/testimonials/:id',
      'GET /api/testimonials/options',
      'GET /api/transactions',
      'GET /api/transactions/:id',
      'PATCH /api/contact/:id',
      'POST /api/clients',
      'POST /api/projects',
      'POST /api/team',
      'POST /api/testimonials',
      'POST /api/transactions',
      'PUT /api/clients/:id',
      'PUT /api/projects/:id',
      'PUT /api/team/:id',
      'PUT /api/testimonials/:id',
      'PUT /api/transactions/:id',
    ]));
  });

  it.each(rutasPrivadas)(
    '$metodo $ruta sin token responde 401 UNAUTHORIZED',
    async ({ metodo, ruta }) => {
      const pathReal = ruta.replace(/:[^/]+/g, 'id-inexistente');
      const res = await request(app)[metodo.toLowerCase()](pathReal);

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        code: 'UNAUTHORIZED',
        status: 401,
      });
    },
  );

  it.each(rutasPrivadas)(
    '$metodo $ruta con token inválido responde 401 INVALID_TOKEN',
    async ({ metodo, ruta }) => {
      const pathReal = ruta.replace(/:[^/]+/g, 'id-inexistente');
      const res = await request(app)
        [metodo.toLowerCase()](pathReal)
        .set('Authorization', 'Bearer token-invalido');

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        code: 'INVALID_TOKEN',
        status: 401,
      });
    },
  );
});
