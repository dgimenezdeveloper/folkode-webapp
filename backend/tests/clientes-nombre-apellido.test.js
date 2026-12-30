import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { almacenDeLogin } from '../src/middlewares/rateLimit.js';
import {
  prepararBaseDePruebas,
  limpiarBase,
  crearUsuarioDePrueba,
  correnLasPruebasConBase,
} from './helpers/db.js';

// Nombre y apellido separados (#334). `name` se sigue devolviendo, armado con los dos.
(correnLasPruebasConBase() ? describe : describe.skip)('Clientes con nombre y apellido', () => {
  jest.setTimeout(30_000);
  let token;
  let secretoPrevio;

  beforeAll(() => {
    secretoPrevio = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = 'secreto-clientes-test';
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
    await limpiarBase();
    await crearUsuarioDePrueba({
      email: 'admin@folkode.test',
      password: 'clave-admin-1234',
      role: 'ADMIN',
      name: 'Admin',
    });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@folkode.test', password: 'clave-admin-1234' });
    token = res.body.token;
  });

  const pedir = (metodo, ruta) =>
    request(app)[metodo](ruta).set('Authorization', `Bearer ${token}`);

  const alta = (firstName, lastName, extra = {}) =>
    pedir('post', '/api/clients').send({ firstName, lastName, ...extra });

  const proyecto = (slug, clientId) =>
    prisma.project.create({
      data: { title: slug, slug, description: 'Sitio', category: 'WEB', clientId },
    });

  it('guarda los dos campos y devuelve el nombre completo, también en las relaciones', async () => {
    const creado = await alta('Juana', 'De la Fuente');
    expect(creado.status).toBe(201);
    expect(creado.body).toMatchObject({
      firstName: 'Juana',
      lastName: 'De la Fuente',
      name: 'Juana De la Fuente',
    });

    const web = await proyecto('web', creado.body.id);
    const detalle = await pedir('get', `/api/projects/${web.id}`);
    expect(detalle.body.client.name).toBe('Juana De la Fuente');

    await prisma.transaction.create({
      data: { type: 'INCOME', amount: 10, description: 'Seña', clientId: creado.body.id },
    });
    const reporte = await pedir('get', '/api/transactions/reports');
    expect(reporte.body.byClient[0].clientName).toBe('Juana De la Fuente');

    await prisma.testimonial.create({ data: { content: 'Bien', clientId: creado.body.id } });
    const publico = await request(app).get('/api/public/testimonials');
    expect(publico.body[0].client).toEqual({
      name: 'Juana De la Fuente',
      company: null,
      avatar: null,
    });
  });

  it('un cliente sin apellido se muestra sin espacios de más', async () => {
    const cliente = await prisma.client.create({ data: { firstName: 'Cher', lastName: '' } });
    const res = await pedir('get', `/api/clients/${cliente.id}`);
    expect(res.body.name).toBe('Cher');
  });

  it.each(['juan', 'PÉREZ', 'Juan Pérez', 'pérez juan', '  juan   pér '])(
    'buscar «%s» encuentra al cliente, en clientes y en proyectos',
    async (texto) => {
      const juan = await alta('Juan', 'Pérez');
      await alta('Ana', 'Gómez');
      await proyecto('web-juan', juan.body.id);

      const clientes = await pedir('get', `/api/clients?search=${encodeURIComponent(texto)}`);
      expect(clientes.body.map((c) => c.name)).toEqual(['Juan Pérez']);

      const proyectos = await pedir('get', `/api/projects?search=${encodeURIComponent(texto)}`);
      expect(proyectos.body.data.map((p) => p.title)).toEqual(['web-juan']);
    },
  );

  it('todas las palabras tienen que estar en el mismo cliente', async () => {
    await alta('Juan', 'Pérez');
    const res = await pedir('get', `/api/clients?search=${encodeURIComponent('Juan Gómez')}`);
    expect(res.body).toEqual([]);
  });

  it.each(['%', '_'])('«%s» se busca como texto, no como comodín', async (comodin) => {
    const juan = await alta('Juan', 'Pérez', { company: 'Acme', email: 'juan@acme.test' });
    await proyecto('web-juan', juan.body.id);
    const texto = encodeURIComponent(comodin);

    const clientes = await pedir('get', `/api/clients?search=${texto}`);
    expect(clientes.body).toEqual([]);
    const proyectos = await pedir('get', `/api/projects?search=${texto}`);
    expect(proyectos.body.data).toEqual([]);
  });

  it('sigue buscando por empresa y por correo', async () => {
    await alta('Ana', 'Gómez', { company: 'Norte Sur', email: 'hola@norte.test' });
    for (const texto of ['norte sur', 'hola@norte']) {
      const res = await pedir('get', `/api/clients?search=${encodeURIComponent(texto)}`);
      expect(res.body).toHaveLength(1);
    }
  });

  it('ordena clientes y proyectos por nombre y después por apellido', async () => {
    for (const [firstName, lastName] of [['Ana', 'Zeta'], ['Ana', 'Alfa'], ['Abel', 'Mora']]) {
      const cliente = await alta(firstName, lastName);
      await proyecto(`p-${lastName.toLowerCase()}`, cliente.body.id);
    }
    const clientes = await pedir('get', '/api/clients');
    expect(clientes.body.map((c) => c.name)).toEqual(['Abel Mora', 'Ana Alfa', 'Ana Zeta']);

    const proyectos = await pedir('get', '/api/projects?sort=clientName&order=desc');
    expect(proyectos.body.data.map((p) => p.client.name)).toEqual([
      'Ana Zeta',
      'Ana Alfa',
      'Abel Mora',
    ]);
  });

  it('si falta el nombre o el apellido, el error señala ese campo', async () => {
    const res = await alta('  ', '');
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'firstName', message: 'El nombre es requerido' }),
        expect.objectContaining({ field: 'lastName', message: 'El apellido es requerido' }),
      ]),
    );
  });
});
