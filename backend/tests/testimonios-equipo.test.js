import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { almacenDeLogin, almacenDePublico } from '../src/middlewares/rateLimit.js';
import {
  prepararBaseDePruebas,
  limpiarBase,
  crearUsuarioDePrueba,
  correnLasPruebasConBase,
} from './helpers/db.js';

// Testimonios y equipo en el admin (#228).
(correnLasPruebasConBase() ? describe : describe.skip)('Testimonios y equipo', () => {
  jest.setTimeout(30_000);
  let tokens;
  let secretoPrevio;

  beforeAll(() => {
    secretoPrevio = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = 'secreto-testimonios-test';
    prepararBaseDePruebas();
  });

  afterAll(async () => {
    await limpiarBase();
    await prisma.$disconnect();
    if (secretoPrevio === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = secretoPrevio;
  });

  beforeEach(async () => {
    almacenDeLogin.resetAll();
    almacenDePublico.resetAll();
    await limpiarBase();
    tokens = {};
    for (const role of ['ADMIN', 'EDITOR', 'VIEWER']) {
      const email = `${role.toLowerCase()}@folkode.test`;
      await crearUsuarioDePrueba({ email, password: 'clave-de-prueba-1234', role, name: role });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'clave-de-prueba-1234' });
      tokens[role] = res.body.token;
    }
  });

  const pedir = (metodo, ruta, rol = 'ADMIN') =>
    request(app)[metodo](ruta).set('Authorization', `Bearer ${tokens[rol]}`);

  const cliente = (extra = {}) =>
    prisma.client.create({
      data: { firstName: 'Ana', lastName: 'Gómez', company: 'Acme', email: 'ana@acme.test', notes: 'privado', ...extra },
    });

  const proyecto = (slug, clientId = null) =>
    prisma.project.create({
      data: { title: slug, slug, description: 'Sitio', category: 'WEB', clientId },
    });

  describe.each([
    ['/api/testimonials', async () => ({ content: 'Muy bien', clientId: (await cliente()).id })],
    ['/api/team', async () => ({ name: 'Ada', role: 'Desarrollo' })],
  ])('%s', (ruta, datos) => {
    it.each(['ADMIN', 'EDITOR'])('%s crea, lista, ve y edita', async (rol) => {
      const alta = await pedir('post', ruta, rol).send(await datos());
      expect(alta.status).toBe(201);
      expect(alta.body).toMatchObject({ active: true, order: 0 });

      expect((await pedir('get', ruta, rol)).body).toHaveLength(1);
      expect((await pedir('get', `${ruta}/${alta.body.id}`, rol)).status).toBe(200);

      const baja = await pedir('put', `${ruta}/${alta.body.id}`, rol).send({ active: false, order: 3 });
      expect(baja.body).toMatchObject({ active: false, order: 3 });
    });

    it('una edición parcial no reactiva ni reordena', async () => {
      const alta = await pedir('post', ruta).send({ ...(await datos()), active: false, order: 5 });
      const edicion = await pedir('put', `${ruta}/${alta.body.id}`).send({});
      expect(edicion.body).toMatchObject({ active: false, order: 5 });
    });

    it('lista por orden', async () => {
      const base = await datos();
      for (const order of [2, 0, 1]) await pedir('post', ruta).send({ ...base, order });
      expect((await pedir('get', ruta)).body.map((x) => x.order)).toEqual([0, 1, 2]);
    });

    it('niega a VIEWER y a quien no inició sesión', async () => {
      expect((await pedir('get', ruta, 'VIEWER')).status).toBe(403);
      expect((await pedir('post', ruta, 'VIEWER').send(await datos())).status).toBe(403);
      expect((await request(app).get(ruta)).status).toBe(401);
    });

    it('responde 404 si no existe', async () => {
      expect((await pedir('get', `${ruta}/no-existe`)).status).toBe(404);
      expect((await pedir('put', `${ruta}/no-existe`).send({ order: 1 })).status).toBe(404);
    });
  });

  it('las respuestas solo traen nombre y empresa del cliente, y el título del proyecto', async () => {
    const { id } = await cliente();
    const web = await proyecto('web', id);
    const alta = await pedir('post', '/api/testimonials', 'EDITOR').send({
      content: 'Bien', clientId: id, projectId: web.id,
    });
    const esperado = { id, name: 'Ana Gómez', company: 'Acme' };
    expect(alta.body.client).toEqual(esperado);
    expect(alta.body.project).toEqual({ id: web.id, title: 'web' });
    expect((await pedir('get', '/api/testimonials', 'EDITOR')).body[0].client).toEqual(esperado);

    const opciones = await pedir('get', '/api/testimonials/options', 'EDITOR');
    expect(opciones.body).toEqual({
      clients: [esperado],
      projects: [{ id: web.id, title: 'web', clientId: id }],
    });
  });

  it('rechaza un proyecto de otro cliente, también al cambiar solo el cliente', async () => {
    const ana = await cliente();
    const otro = await cliente({ firstName: 'Otro', email: null });
    const web = await proyecto('web', otro.id);
    const mal = await pedir('post', '/api/testimonials').send({ content: 'x', clientId: ana.id, projectId: web.id });
    expect(mal.status).toBe(400);
    expect(mal.body.details[0].field).toBe('projectId');

    const bien = await pedir('post', '/api/testimonials').send({ content: 'x', clientId: otro.id, projectId: web.id });
    const cambio = await pedir('put', `/api/testimonials/${bien.body.id}`).send({ clientId: ana.id });
    expect(cambio.status).toBe(400);
  });

  it.each([
    ['/api/testimonials', { content: ' ', rating: 6, order: -1 }, ['clientId', 'content', 'order', 'rating']],
    ['/api/team', { name: ' ', order: 1.5, github: 'javascript:alert(1)', image: '//otro.test/a.png' }, ['github', 'image', 'name', 'order', 'role']],
  ])('%s valida cada campo', async (ruta, cuerpo, campos) => {
    const res = await pedir('post', ruta).send(cuerpo);
    expect(res.status).toBe(400);
    expect([...new Set(res.body.details.map((d) => d.field))].sort()).toEqual(campos);
  });

  it.each(['/\\otro.test/a.png', '//otro.test/a.png'])('equipo rechaza la foto %s', async (image) => {
    const res = await pedir('post', '/api/team').send({ name: 'Ada', role: 'Dev', image });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('image');
  });

  it('equipo acepta una foto del propio sitio y guarda los vacíos como null', async () => {
    const res = await pedir('post', '/api/team').send({ name: 'Ada', role: 'Dev', image: '/team/ada.webp', bio: ' ' });
    expect(res.body).toMatchObject({ image: '/team/ada.webp', bio: null });
  });

  it('la API pública omite los desactivados y respeta el orden', async () => {
    const { id } = await cliente();
    await prisma.testimonial.createMany({
      data: [
        { content: 'segundo', clientId: id, order: 2, featured: true },
        { content: 'primero', clientId: id, order: 1 },
        { content: 'oculto', clientId: id, active: false },
      ],
    });
    const res = await request(app).get('/api/public/testimonials');
    expect(res.body.map((t) => t.content)).toEqual(['primero', 'segundo']);
    expect(res.body[0]).not.toHaveProperty('projectId');
  });

  it('borrar el proyecto conserva el testimonio', async () => {
    const { id } = await cliente();
    const web = await proyecto('web', id);
    const t = await prisma.testimonial.create({ data: { content: 'x', clientId: id, projectId: web.id } });
    await prisma.project.delete({ where: { id: web.id } });
    expect(await prisma.testimonial.findUnique({ where: { id: t.id } })).toMatchObject({ projectId: null });
  });
});
