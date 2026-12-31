import {
  jest,
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
} from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { rangoDelMes } from '../src/utils/fechas.js';
import {
  almacenDeContacto,
  almacenDeLogin,
  almacenDePublico,
} from '../src/middlewares/rateLimit.js';
import {
  prepararBaseDePruebas,
  limpiarBase,
  crearUsuarioDePrueba,
  correnLasPruebasConBase,
} from './helpers/db.js';

const conBase = correnLasPruebasConBase();
if (!conBase) {
  console.warn('Pruebas de integración omitidas: definí TEST_DATABASE_URL (una base *_test) para correrlas.');
}

// Los hooks van dentro del bloque: si se omite, tampoco corren.
(conBase ? describe : describe.skip)('Con base de pruebas', () => {
  jest.setTimeout(30_000);

  let authSecretPrevio;
  let brevoKeyPrevio;

  beforeAll(() => {
    authSecretPrevio = process.env.AUTH_SECRET;
    brevoKeyPrevio = process.env.BREVO_API_KEY;
    process.env.AUTH_SECRET = 'secreto-integracion-db-test';
    delete process.env.BREVO_API_KEY;

    prepararBaseDePruebas();
  });

  afterAll(async () => {
    await limpiarBase();
    await prisma.$disconnect();

    if (authSecretPrevio === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = authSecretPrevio;

    if (brevoKeyPrevio !== undefined) process.env.BREVO_API_KEY = brevoKeyPrevio;
  });

  beforeEach(async () => {
    almacenDeLogin.resetAll();
    almacenDeContacto.resetAll();
    almacenDePublico.resetAll();
    await limpiarBase();
  });

  async function iniciarSesion(email, password) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    return res.body.token;
  }

  async function prepararUsuarios() {
    await crearUsuarioDePrueba({
      email: 'admin@folkode.test',
      password: 'clave-admin-1234',
      role: 'ADMIN',
      name: 'Admin Test',
    });
    await crearUsuarioDePrueba({
      email: 'editor@folkode.test',
      password: 'clave-editor-1234',
      role: 'EDITOR',
      name: 'Editor Test',
    });
    await crearUsuarioDePrueba({
      email: 'viewer@folkode.test',
      password: 'clave-viewer-1234',
      role: 'VIEWER',
      name: 'Viewer Test',
    });

    return {
      adminToken: await iniciarSesion('admin@folkode.test', 'clave-admin-1234'),
      editorToken: await iniciarSesion('editor@folkode.test', 'clave-editor-1234'),
      viewerToken: await iniciarSesion('viewer@folkode.test', 'clave-viewer-1234'),
    };
  }

  describe('Integración real contra PostgreSQL *_test (#223)', () => {
    describe('Health y Auth', () => {
      it('GET /api/health responde 200 contra Postgres real', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: 'ok' });
      });

      it('POST /api/auth/login autentica contra la base real, devuelve JWT y rechaza credenciales incorrectas', async () => {
        await crearUsuarioDePrueba({
          email: 'persona@folkode.test',
          password: 'clave-segura-1234',
          role: 'ADMIN',
        });

        const ok = await request(app)
          .post('/api/auth/login')
          .send({ email: '  persona@folkode.test  ', password: 'clave-segura-1234' });
        expect(ok.status).toBe(200);
        expect(ok.body.token).toEqual(expect.any(String));
        expect(ok.body.user).toMatchObject({
          email: 'persona@folkode.test',
          role: 'ADMIN',
        });
        expect(ok.body.user.password).toBeUndefined();

        const mal = await request(app)
          .post('/api/auth/login')
          .send({ email: 'persona@folkode.test', password: 'incorrecta' });
        expect(mal.status).toBe(401);
        expect(mal.body.code).toBe('INVALID_CREDENTIALS');

        const invalido = await request(app)
          .post('/api/auth/login')
          .send({ email: 'no-es-email', password: '' });
        expect(invalido.status).toBe(400);
        expect(invalido.body.code).toBe('VALIDATION_ERROR');
      });
    });

    describe('/api/projects: permisos por rol, CRUD y validación en Postgres (#223, #222)', () => {
      const proyectoBase = {
        title: 'Sistema Web Test',
        slug: 'sistema-web-test',
        description: 'Descripción completa del proyecto de prueba',
        shortDesc: 'Resumen corto',
        category: 'WEB',
        status: 'IN_DEVELOPMENT',
        featured: true,
        technologies: ['React', 'Node.js'],
        images: [{ url: 'https://placehold.co/800x600/png', alt: 'Portada', order: 0 }],
        sections: [
          {
            title: 'Arquitectura',
            description: 'Detalle técnico',
            images: ['https://placehold.co/800x600/png'],
          },
        ],
      };

      it('VIEWER recibe 403 en GET, POST, PUT, DELETE y /options', async () => {
        const { adminToken, viewerToken } = await prepararUsuarios();
        const creado = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(proyectoBase);
        const id = creado.body.id;

        for (const [metodo, ruta, body] of [
          ['get', '/api/projects', undefined],
          ['get', '/api/projects/options', undefined],
          ['get', `/api/projects/${id}`, undefined],
          ['post', '/api/projects', { ...proyectoBase, slug: 'otro-slug' }],
          ['put', `/api/projects/${id}`, proyectoBase],
          ['delete', `/api/projects/${id}`, undefined],
        ]) {
          const req = request(app)[metodo](ruta).set('Authorization', `Bearer ${viewerToken}`);
          const res = body ? await req.send(body) : await req;
          expect(res.status).toBe(403);
          expect(res.body.code).toBe('FORBIDDEN');
        }
      });

      it('EDITOR puede listar, ver, crear y editar proyectos con restricciones de #222, pero recibe 403 en DELETE y /options', async () => {
        const { adminToken, editorToken } = await prepararUsuarios();
        const cliente = await prisma.client.create({
          data: { firstName: 'Cliente', lastName: 'Confidencial', email: 'privado@cliente.test', company: 'Acme' },
        });

        const creadoAdmin = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...proyectoBase, clientId: cliente.id });
        const idAdmin = creadoAdmin.body.id;

        // GET listado y detalle como EDITOR: ve solo id/name/company del cliente y sin transacciones
        const lista = await request(app)
          .get('/api/projects')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(lista.status).toBe(200);
        expect(lista.body.data[0].client).toEqual({
          id: cliente.id,
          name: 'Cliente Confidencial',
          company: 'Acme',
        });

        const detalle = await request(app)
          .get(`/api/projects/${idAdmin}`)
          .set('Authorization', `Bearer ${editorToken}`);
        expect(detalle.status).toBe(200);
        expect(detalle.body.transactions).toBeUndefined();

        // POST como EDITOR: crea (201) pero ignora clientId
        const creadoEditor = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({ ...proyectoBase, slug: 'proyecto-editor', clientId: cliente.id });
        expect(creadoEditor.status).toBe(201);
        expect(creadoEditor.body.clientId).toBeNull();

        // PUT como EDITOR: actualiza (200) y conserva el clientId existente
        const editadoEditor = await request(app)
          .put(`/api/projects/${idAdmin}`)
          .set('Authorization', `Bearer ${editorToken}`)
          .send({ ...proyectoBase, title: 'Editado por Editor', clientId: null });
        expect(editadoEditor.status).toBe(200);
        expect(editadoEditor.body.title).toBe('Editado por Editor');
        expect(editadoEditor.body.clientId).toBe(cliente.id);

        // DELETE y /options prohibidos para EDITOR (403)
        const del = await request(app)
          .delete(`/api/projects/${idAdmin}`)
          .set('Authorization', `Bearer ${editorToken}`);
        expect(del.status).toBe(403);

        const opts = await request(app)
          .get('/api/projects/options')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(opts.status).toBe(403);
      });

      it('ADMIN ejecuta el ciclo completo CRUD, valida slug único, FK inexistente y borrado en cascada', async () => {
        const { adminToken } = await prepararUsuarios();

        const resCrear = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(proyectoBase);
        expect(resCrear.status).toBe(201);
        expect(resCrear.body.technologies).toEqual(['React', 'Node.js']);
        expect(resCrear.body.images).toHaveLength(1);
        expect(resCrear.body.sections).toHaveLength(1);
        const id = resCrear.body.id;

        // Slug duplicado -> 409 PROJECT_SLUG_EXISTS
        const dup = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(proyectoBase);
        expect(dup.status).toBe(409);
        expect(dup.body.code).toBe('PROJECT_SLUG_EXISTS');

        // clientId inexistente -> 409 CONFLICT (P2003)
        const fkMala = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...proyectoBase, slug: 'otro', clientId: 'cliente-inexistente' });
        expect(fkMala.status).toBe(409);
        expect(fkMala.body.code).toBe('CONFLICT');

        // Validación -> 400 VALIDATION_ERROR
        const invalido = await request(app)
          .post('/api/projects')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ title: '' });
        expect(invalido.status).toBe(400);
        expect(invalido.body.code).toBe('VALIDATION_ERROR');

        const opts = await request(app)
          .get('/api/projects/options')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(opts.status).toBe(200);
        expect(opts.body).toEqual([{ id, title: 'Sistema Web Test', clientId: null }]);

        const upd = await request(app)
          .put(`/api/projects/${id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...proyectoBase, status: 'COMPLETED', technologies: ['Next.js'] });
        expect(upd.status).toBe(200);
        expect(upd.body.status).toBe('COMPLETED');
        expect(upd.body.technologies).toEqual(['Next.js']);

        const del = await request(app)
          .delete(`/api/projects/${id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(del.status).toBe(200);

        const getDespues = await request(app)
          .get(`/api/projects/${id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(getDespues.status).toBe(404);
        expect(await prisma.projectImage.count()).toBe(0);
        expect(await prisma.projectSection.count()).toBe(0);
      });
    });

    describe('/api/clients: permisos, CRUD y restricciones relacionales reales', () => {
      it('rechaza EDITOR/VIEWER (403) y valida restricciones al borrar en Postgres', async () => {
        const { adminToken, editorToken, viewerToken } = await prepararUsuarios();

        for (const token of [editorToken, viewerToken]) {
          const r = await request(app).get('/api/clients').set('Authorization', `Bearer ${token}`);
          expect(r.status).toBe(403);
        }

        // Crear cliente
        const c1 = await request(app)
          .post('/api/clients')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ firstName: 'Ana', lastName: 'Gómez', email: 'ana@empresa.test', company: 'Norte S.A.' });
        expect(c1.status).toBe(201);

        // Búsqueda insensible a mayúsculas
        const busq = await request(app)
          .get('/api/clients?search=norte')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(busq.status).toBe(200);
        expect(busq.body).toHaveLength(1);

        // PUT parcial no borra email/company existentes
        const upd = await request(app)
          .put(`/api/clients/${c1.body.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ firstName: 'Ana', lastName: 'Gómez Actualizada' });
        expect(upd.status).toBe(200);
        expect(upd.body.email).toBe('ana@empresa.test');

        // Cliente con proyecto no se puede borrar -> 409 CLIENT_HAS_PROJECTS
        await prisma.project.create({
          data: {
            title: 'Web Norte',
            slug: 'web-norte',
            description: 'Sitio',
            category: 'WEB',
            status: 'COMPLETED',
            clientId: c1.body.id,
          },
        });
        const delConProyecto = await request(app)
          .delete(`/api/clients/${c1.body.id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(delConProyecto.status).toBe(409);
        expect(delConProyecto.body.code).toBe('CLIENT_HAS_PROJECTS');

        // Cliente con testimonio (FK RESTRICT) -> 409 CLIENT_HAS_TESTIMONIALS
        const c2 = await prisma.client.create({ data: { firstName: 'Laura', lastName: 'Testimonio' } });
        await prisma.testimonial.create({ data: { content: 'Excelente', clientId: c2.id } });
        const delConTestimonio = await request(app)
          .delete(`/api/clients/${c2.id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(delConTestimonio.status).toBe(409);
        expect(delConTestimonio.body.code).toBe('CLIENT_HAS_TESTIMONIALS');

        // Cliente sin relaciones -> 204
        const c3 = await prisma.client.create({ data: { firstName: 'Cliente', lastName: 'Borrable' } });
        const delOk = await request(app)
          .delete(`/api/clients/${c3.id}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(delOk.status).toBe(204);
      });
    });

    describe('/api/transactions y /api/stats en Postgres', () => {
      it('aplica regla cliente-proyecto (#310), precisión Decimal, filtros, paginación y stats', async () => {
        const { adminToken, editorToken } = await prepararUsuarios();

        const resEditor = await request(app)
          .get('/api/transactions')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(resEditor.status).toBe(403);

        const clienteA = await prisma.client.create({ data: { firstName: 'Cliente', lastName: 'A' } });
        const clienteB = await prisma.client.create({ data: { firstName: 'Cliente', lastName: 'B' } });
        const proyectoA = await prisma.project.create({
          data: {
            title: 'Proyecto A',
            slug: 'proyecto-a',
            description: 'Desc',
            category: 'SOFTWARE',
            status: 'IN_DEVELOPMENT',
            clientId: clienteA.id,
          },
        });

        // Sin clientId, hereda el del proyecto
        const tx1 = await request(app)
          .post('/api/transactions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            type: 'INCOME',
            amount: 1500.25,
            description: 'Anticipo 50% hosting',
            projectId: proyectoA.id,
            date: '2026-03-10',
          });
        expect(tx1.status).toBe(201);
        expect(tx1.body.amount).toBe(1500.25);
        expect(tx1.body.clientId).toBe(clienteA.id);

        // Con otro cliente distinto al del proyecto -> 400 CLIENT_PROJECT_MISMATCH
        const mismatch = await request(app)
          .post('/api/transactions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            type: 'INCOME',
            amount: 100,
            description: 'Cruzado',
            projectId: proyectoA.id,
            clientId: clienteB.id,
          });
        expect(mismatch.status).toBe(400);
        expect(mismatch.body.code).toBe('CLIENT_PROJECT_MISMATCH');

        // FK inexistente -> 400 INVALID_REFERENCE
        const fkMala = await request(app)
          .post('/api/transactions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ type: 'EXPENSE', amount: 50, description: 'X', clientId: 'no-existe' });
        expect(fkMala.status).toBe(400);
        expect(fkMala.body.code).toBe('INVALID_REFERENCE');

        // Gasto válido (con "500" para comprobar que search=50% no usa % como comodín)
        await request(app)
          .post('/api/transactions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ type: 'EXPENSE', amount: 250.1, description: 'Servidor 500', date: '2026-03-15' });

        // Búsqueda escapando '%' y paginación real
        const filtrada = await request(app)
          .get('/api/transactions?search=50%25&page=1&limit=5')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(filtrada.status).toBe(200);
        expect(filtrada.body.data).toHaveLength(1);
        expect(filtrada.body.pagination.total).toBe(1);

        // Stats exactos desde Postgres
        const stats = await request(app)
          .get('/api/stats')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(stats.status).toBe(200);
        expect(stats.body).toMatchObject({
          totalProjects: 1,
          activeProjects: 1,
          totalClients: 2,
          totalIncome: 1500.25,
          totalExpenses: 250.1,
          pendingMessages: 0,
        });

        // El mes en curso (#333): entran el primer y el último día, no los meses vecinos.
        await prisma.transaction.deleteMany();
        const vacio = await request(app).get('/api/stats').set('Authorization', `Bearer ${adminToken}`);
        expect(vacio.body.mes).toMatchObject({ ingresos: 0, gastos: 0, balance: 0, movimientos: 0 });

        const { desde, hasta } = rangoDelMes();
        const diaEnMs = 24 * 60 * 60 * 1000;
        const fila = (type, amount, date) => ({ type, amount, date, description: 'Movimiento de prueba' });
        await prisma.transaction.createMany({
          data: [
            fila('INCOME', '1000.50', desde),
            fila('EXPENSE', '300.20', new Date(hasta.getTime() - diaEnMs)),
            fila('INCOME', '999', new Date(desde.getTime() - diaEnMs)),
            fila('EXPENSE', '999', hasta),
          ],
        });

        const conMes = await request(app).get('/api/stats').set('Authorization', `Bearer ${adminToken}`);
        expect(conMes.body.mes).toEqual({
          desde: desde.toISOString().slice(0, 10),
          ingresos: 1000.5,
          gastos: 300.2,
          balance: 700.3,
          movimientos: 2,
        });
        expect(conMes.body.totalIncome).toBe(1999.5);
      });
    });

    describe('/api/contact y /api/public/* en Postgres', () => {
      it('guarda mensajes de contacto, permite gestionarlos a ADMIN y filtra datos sensibles en /api/public', async () => {
        const { adminToken, editorToken } = await prepararUsuarios();

        // Envío público
        const envio = await request(app).post('/api/contact').send({
          name: 'Visitante',
          email: 'visitante@ejemplo.test',
          message: 'Quiero consultar por un sistema.',
        });
        expect(envio.status).toBe(201);
        expect(envio.body.id).toEqual(expect.any(String));

        // EDITOR no accede a la bandeja (403)
        const bandejaEditor = await request(app)
          .get('/api/contact')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(bandejaEditor.status).toBe(403);

        // ADMIN lista y cambia estado a READ
        const bandejaAdmin = await request(app)
          .get('/api/contact')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(bandejaAdmin.status).toBe(200);
        expect(bandejaAdmin.body).toHaveLength(1);

        const patch = await request(app)
          .patch(`/api/contact/${envio.body.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status: 'READ' });
        expect(patch.status).toBe(200);
        expect(patch.body.status).toBe('READ');

        // Endpoints públicos no exponen datos sensibles del cliente
        const cli = await prisma.client.create({
          data: {
            firstName: 'Cliente', lastName: 'Público',
            email: 'secreto@cliente.test',
            phone: '11-9999-9999',
            notes: 'Nota interna confidencial',
            company: 'Empresa Pública',
          },
        });
        await prisma.project.create({
          data: {
            title: 'Caso Público',
            slug: 'caso-publico',
            description: 'Desc',
            category: 'WEB',
            status: 'COMPLETED',
            featured: true,
            clientId: cli.id,
          },
        });
        await prisma.testimonial.create({
          data: { content: 'Muy bueno', rating: 5, featured: true, clientId: cli.id },
        });
        await prisma.teamMember.createMany({
          data: [
            { name: 'Activo', role: 'Dev', active: true, order: 1 },
            { name: 'Inactivo', role: 'Dev', active: false, order: 2 },
          ],
        });

        const pubProj = await request(app).get('/api/public/projects?featured=true');
        expect(pubProj.status).toBe(200);
        expect(pubProj.body[0].clientId).toBeUndefined();
        expect(pubProj.body[0].client).toBeUndefined();

        const pubTest = await request(app).get('/api/public/testimonials');
        expect(pubTest.status).toBe(200);
        expect(pubTest.body[0].client).toEqual({
          name: 'Cliente Público',
          company: 'Empresa Pública',
          avatar: null,
        });

        const pubTeam = await request(app).get('/api/public/team');
        expect(pubTeam.status).toBe(200);
        expect(pubTeam.body.map((m) => m.name)).toEqual(['Activo']);
      });
    });
  });
});
