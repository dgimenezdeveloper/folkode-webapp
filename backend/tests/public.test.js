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
import http from 'node:http';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { almacenDePublico } from '../src/middlewares/rateLimit.js';

let server;
let base;

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/public`;
});

afterAll(() => server.close());

describe('Endpoints Públicos para la Landing (#226)', () => {
  let projectMock;
  let testimonialMock;
  let teamMemberMock;

  beforeEach(() => {
    almacenDePublico?.resetAll?.();
    projectMock = {
      findMany: jest.fn(async () => []),
      findUnique: jest.fn(async () => null),
    };
    testimonialMock = {
      findMany: jest.fn(async () => []),
    };
    teamMemberMock = {
      findMany: jest.fn(async () => []),
    };

    stub('project', projectMock);
    stub('testimonial', testimonialMock);
    stub('teamMember', teamMemberMock);
  });

  afterEach(() => {
    delete prisma.project;
    delete prisma.testimonial;
    delete prisma.teamMember;
  });

  describe('Caché HTTP condicional y rate limit [RV226-I1][RV226-I4][RV226-M4]', () => {
    it('emite Cache-Control público en respuestas 200', async () => {
      const res = await fetch(`${base}/projects`);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toBe(
        'public, max-age=120, stale-while-revalidate=240',
      );
    });

    it('emite Cache-Control no-store en respuestas de error 400 y 404', async () => {
      const res400 = await fetch(`${base}/projects?featured=invalido`);
      expect(res400.status).toBe(400);
      expect(res400.headers.get('cache-control')).toBe('no-store');

      projectMock.findUnique.mockResolvedValueOnce(null);
      const res404 = await fetch(`${base}/projects/no-existe`);
      expect(res404.status).toBe(404);
      expect(res404.headers.get('cache-control')).toBe('no-store');
    });

    it('emite Cache-Control no-store en errores 500 del servidor', async () => {
      projectMock.findMany.mockRejectedValueOnce(new Error('DB caída'));
      const res500 = await fetch(`${base}/projects`);
      expect(res500.status).toBe(500);
      expect(res500.headers.get('cache-control')).toBe('no-store');
    });

    it('responde a peticiones HEAD con Cache-Control público', async () => {
      const res = await fetch(`${base}/projects`, { method: 'HEAD' });
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('public');
    });
  });

  // Sin `node:http`, `fetch` agrega `Cache-Control: no-cache` y Express no responde 304.
  describe('Revalidación (#226)', () => {
    const pedir = (headers = {}) =>
      new Promise((resolve, reject) => {
        http
          .get(`${base}/team`, { headers }, (res) => {
            res.resume();
            res.on('end', () => resolve(res));
          })
          .on('error', reject);
      });

    it('mantiene el Cache-Control público en el 304', async () => {
      const primera = await pedir();
      const segunda = await pedir({ 'If-None-Match': primera.headers.etag });

      expect(segunda.statusCode).toBe(304);
      expect(segunda.headers['cache-control']).toBe(
        'public, max-age=120, stale-while-revalidate=240',
      );
    });
  });

  describe('Proyección completa y respuesta 200 (#226)', () => {
    const imagenes = {
      select: { id: true, url: true, alt: true, order: true },
      orderBy: { order: 'asc' },
    };
    const proyecto = {
      id: true,
      title: true,
      slug: true,
      description: true,
      shortDesc: true,
      category: true,
      status: true,
      featured: true,
      demoUrl: true,
      liveUrl: true,
      githubUrl: true,
      technologies: true,
      createdAt: true,
      updatedAt: true,
      images: imagenes,
    };

    it('listado de proyectos', async () => {
      const filas = [{ id: 'p1', slug: 'geomuseo' }];
      projectMock.findMany.mockResolvedValueOnce(filas);
      const res = await fetch(`${base}/projects`);

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(filas);
      expect(projectMock.findMany.mock.calls[0][0].select).toEqual(proyecto);
    });

    it('detalle de un proyecto', async () => {
      const fila = { id: 'p1', slug: 'geomuseo' };
      projectMock.findUnique.mockResolvedValueOnce(fila);
      const res = await fetch(`${base}/projects/geomuseo`);

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(fila);
      expect(projectMock.findUnique.mock.calls[0][0].select).toEqual({
        ...proyecto,
        sections: expect.any(Object),
      });
    });

    it('testimonios', async () => {
      const filas = [{ id: 't1', client: { name: 'Ana' } }];
      testimonialMock.findMany.mockResolvedValueOnce(filas);
      const res = await fetch(`${base}/testimonials`);

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(filas);
      expect(testimonialMock.findMany.mock.calls[0][0].select).toEqual({
        id: true,
        content: true,
        rating: true,
        featured: true,
        createdAt: true,
        client: { select: { name: true, company: true, avatar: true } },
      });
    });

    it('equipo', async () => {
      const filas = [{ id: 'm1', name: 'Ana' }];
      teamMemberMock.findMany.mockResolvedValueOnce(filas);
      const res = await fetch(`${base}/team`);

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual(filas);
    });
  });

  describe('GET /api/public/projects [RV226-B1][RV226-I2][RV226-I3]', () => {
    it('verifica que Prisma recibe un select estricto sin include ni datos sensibles', async () => {
      await fetch(`${base}/projects`);
      expect(projectMock.findMany).toHaveBeenCalledTimes(1);

      const queryArgs = projectMock.findMany.mock.calls[0][0];
      expect(queryArgs.include).toBeUndefined();
      expect(queryArgs.select).toBeDefined();

      // Proyección raíz: no debe solicitar clientId ni transactions
      expect(queryArgs.select.clientId).toBeUndefined();
      expect(queryArgs.select.transactions).toBeUndefined();

      // La API pública no expone datos del cliente de un proyecto
      expect(queryArgs.select.client).toBeUndefined();

      // Proyección anidada de imágenes: solo id, url, alt, order
      expect(queryArgs.select.images).toEqual({
        select: {
          id: true,
          url: true,
          alt: true,
          order: true,
        },
        orderBy: { order: 'asc' },
      });

      // Orden por defecto
      expect(queryArgs.orderBy).toEqual([
        { featured: 'desc' },
        { updatedAt: 'desc' },
      ]);
    });

    it.each([
      ['true', true],
      ['1', true],
      ['false', false],
      ['0', false],
    ])(
      'acepta featured=%s y lo transforma a booleano %s',
      async (param, esperado) => {
        await fetch(`${base}/projects?featured=${param}`);
        expect(projectMock.findMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { featured: esperado },
          }),
        );
      },
    );

    it('rechaza featured inválido con 400 y mensaje en español [RV226-I2]', async () => {
      const res = await fetch(`${base}/projects?featured=invalido`);
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('VALIDATION_ERROR');
      expect(body.details[0].message).toBe(
        'featured inválido (debe ser true, false, 1 o 0)',
      );
    });

    it('responde 500 con código PUBLIC_PROJECTS_ERROR si falla la base', async () => {
      projectMock.findMany.mockRejectedValueOnce(
        new Error('Fallo de conexión'),
      );
      const res = await fetch(`${base}/projects`);
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        code: 'PUBLIC_PROJECTS_ERROR',
        status: 500,
      });
    });
  });

  describe('GET /api/public/projects/:slug [RV226-B1][RV226-I3]', () => {
    it('verifica que Prisma recibe select para el detalle con secciones y sin campos sensibles', async () => {
      projectMock.findUnique.mockResolvedValueOnce({
        id: 'p1',
        title: 'Geomuseo',
        slug: 'geomuseo',
      });
      await fetch(`${base}/projects/geomuseo`);

      expect(projectMock.findUnique).toHaveBeenCalledTimes(1);
      const queryArgs = projectMock.findUnique.mock.calls[0][0];

      expect(queryArgs.where).toEqual({ slug: 'geomuseo' });
      expect(queryArgs.include).toBeUndefined();
      expect(queryArgs.select.clientId).toBeUndefined();
      expect(queryArgs.select.transactions).toBeUndefined();
      expect(queryArgs.select.client).toBeUndefined();
      expect(queryArgs.select.sections).toEqual({
        select: {
          id: true,
          key: true,
          title: true,
          description: true,
          order: true,
          images: true,
          subsections: {
            select: {
              id: true,
              key: true,
              title: true,
              description: true,
              images: true,
              order: true,
            },
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      });
    });

    it('responde 404 PROJECT_NOT_FOUND si el slug no existe', async () => {
      projectMock.findUnique.mockResolvedValueOnce(null);
      const res = await fetch(`${base}/projects/no-existe`);
      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        code: 'PROJECT_NOT_FOUND',
        status: 404,
      });
    });

    it('responde 400 VALIDATION_ERROR si el slug solo tiene espacios', async () => {
      const res = await fetch(`${base}/projects/%20%20`);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({
        code: 'VALIDATION_ERROR',
        status: 400,
      });
      expect(projectMock.findUnique).not.toHaveBeenCalled();
    });

    it('responde 500 con código PUBLIC_PROJECT_GET_ERROR si la base falla', async () => {
      projectMock.findUnique.mockRejectedValueOnce(
        new Error('Fallo de conexión'),
      );
      const res = await fetch(`${base}/projects/geomuseo`);
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        code: 'PUBLIC_PROJECT_GET_ERROR',
        status: 500,
      });
    });
  });

  describe('GET /api/public/testimonials [RV226-B1][RV226-I2][RV226-I3]', () => {
    it('verifica que Prisma recibe select estricto sin clientId, emails, teléfonos ni notas', async () => {
      await fetch(`${base}/testimonials`);
      expect(testimonialMock.findMany).toHaveBeenCalledTimes(1);

      const queryArgs = testimonialMock.findMany.mock.calls[0][0];
      expect(queryArgs.include).toBeUndefined();
      expect(queryArgs.select.clientId).toBeUndefined();
      expect(queryArgs.select.client).toEqual({
        select: {
          name: true,
          company: true,
          avatar: true,
        },
      });
      expect(queryArgs.where).toEqual({ active: true });
      expect(queryArgs.orderBy).toEqual([
        { order: 'asc' },
        { featured: 'desc' },
        { createdAt: 'desc' },
        { id: 'asc' },
      ]);
    });

    it.each([
      ['true', true],
      ['1', true],
      ['false', false],
      ['0', false],
    ])(
      'acepta featured=%s y filtra testimonios por %s',
      async (param, esperado) => {
        await fetch(`${base}/testimonials?featured=${param}`);
        expect(testimonialMock.findMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { active: true, featured: esperado },
          }),
        );
      },
    );

    it('rechaza featured inválido con mensaje en español', async () => {
      const res = await fetch(`${base}/testimonials?featured=abc`);
      expect(res.status).toBe(400);
      expect((await res.json()).details[0].message).toBe(
        'featured inválido (debe ser true, false, 1 o 0)',
      );
    });

    it('responde 500 con código PUBLIC_TESTIMONIALS_ERROR si la base falla', async () => {
      testimonialMock.findMany.mockRejectedValueOnce(
        new Error('Fallo de base'),
      );
      const res = await fetch(`${base}/testimonials`);
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        code: 'PUBLIC_TESTIMONIALS_ERROR',
        status: 500,
      });
    });
  });

  describe('GET /api/public/team [RV226-B1][RV226-I3]', () => {
    it('verifica que Prisma filtra active=true, ordena por order asc y no expone active', async () => {
      await fetch(`${base}/team`);
      expect(teamMemberMock.findMany).toHaveBeenCalledTimes(1);

      const queryArgs = teamMemberMock.findMany.mock.calls[0][0];
      expect(queryArgs.include).toBeUndefined();
      expect(queryArgs.where).toEqual({ active: true });
      expect(queryArgs.orderBy).toEqual({ order: 'asc' });
      expect(queryArgs.select).toEqual({
        id: true,
        name: true,
        role: true,
        bio: true,
        image: true,
        order: true,
        github: true,
        linkedin: true,
        twitter: true,
      });
      expect(queryArgs.select.active).toBeUndefined();
    });

    it('responde 500 con código PUBLIC_TEAM_ERROR si la base falla', async () => {
      teamMemberMock.findMany.mockRejectedValueOnce(new Error('Fallo de base'));
      const res = await fetch(`${base}/team`);
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        code: 'PUBLIC_TEAM_ERROR',
        status: 500,
      });
    });
  });
});
