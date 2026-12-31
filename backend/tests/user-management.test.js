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
import { almacenDeLogin } from '../src/middlewares/rateLimit.js';
import {
  prepararBaseDePruebas,
  limpiarBase,
  crearUsuarioDePrueba,
  correnLasPruebasConBase,
} from './helpers/db.js';

(correnLasPruebasConBase() ? describe : describe.skip)(
  'Gestión de Usuarios (#243)',
  () => {
    jest.setTimeout(30_000);
    let adminToken;
    let editorToken;
    let adminUser;
    let editorUser;
    let secretoPrevio;

    beforeAll(() => {
      secretoPrevio = process.env.AUTH_SECRET;
      process.env.AUTH_SECRET = 'secreto-test-users';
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

      adminUser = await crearUsuarioDePrueba({
        email: 'admin@folkode.test',
        password: 'clave-admin-1234',
        role: 'ADMIN',
        firstName: 'Darío',
        lastName: 'Giménez',
      });

      editorUser = await crearUsuarioDePrueba({
        email: 'editor@folkode.test',
        password: 'clave-editor-1234',
        role: 'EDITOR',
        firstName: 'Facundo',
        lastName: 'Dallera',
      });

      const resAdmin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@folkode.test', password: 'clave-admin-1234' });
      adminToken = resAdmin.body.token;

      const resEditor = await request(app)
        .post('/api/auth/login')
        .send({ email: 'editor@folkode.test', password: 'clave-editor-1234' });
      editorToken = resEditor.body.token;
    });

    describe('Control de acceso y permisos (solo ADMIN)', () => {
      it('EDITOR recibe 403 en todas las rutas CRUD de usuarios', async () => {
        const resList = await request(app)
          .get('/api/users')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(resList.status).toBe(403);
        expect(resList.body.code).toBe('FORBIDDEN');

        const resCreate = await request(app)
          .post('/api/users')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({
            firstName: 'Prueba',
            lastName: 'Rol',
            email: 'test@folkode.test',
            password: 'password123',
            role: 'VIEWER',
          });
        expect(resCreate.status).toBe(403);

        const resUpdate = await request(app)
          .put(`/api/users/${adminUser.id}`)
          .set('Authorization', `Bearer ${editorToken}`)
          .send({ role: 'VIEWER' });
        expect(resUpdate.status).toBe(403);
      });

      it('ADMIN puede listar usuarios y la respuesta NUNCA devuelve contraseñas', async () => {
        const res = await request(app)
          .get('/api/users')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBe(2);

        for (const u of res.body) {
          expect(u.password).toBeUndefined();
          expect(u).toHaveProperty('firstName');
          expect(u).toHaveProperty('lastName');
          expect(u).toHaveProperty('email');
          expect(u).toHaveProperty('role');
          expect(u).toHaveProperty('active');
        }
      });

      it('ADMIN crea un usuario nuevo correctamente', async () => {
        const res = await request(app)
          .post('/api/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            firstName: 'Sasha',
            lastName: 'Porchia',
            email: 'sasha@folkode.test',
            password: 'passwordSeguro123',
            role: 'EDITOR',
          });

        expect(res.status).toBe(201);
        expect(res.body.email).toBe('sasha@folkode.test');
        expect(res.body.role).toBe('EDITOR');
        expect(res.body.active).toBe(true);
        expect(res.body.password).toBeUndefined();

        // Verificar que el nuevo usuario puede loguearse
        const login = await request(app)
          .post('/api/auth/login')
          .send({ email: 'sasha@folkode.test', password: 'passwordSeguro123' });
        expect(login.status).toBe(200);
      });

      it('no permite emails duplicados al crear usuario', async () => {
        const res = await request(app)
          .post('/api/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            firstName: 'Duplicado',
            lastName: 'Test',
            email: 'admin@folkode.test',
            password: 'passwordSeguro123',
            role: 'EDITOR',
          });

        expect(res.status).toBe(409);
        expect(res.body.code).toBe('USER_EMAIL_EXISTS');
      });
    });

    describe('Desactivación y protección de auto-bloqueo', () => {
      it('ADMIN puede editar el rol y desactivar a otro usuario', async () => {
        const res = await request(app)
          .put(`/api/users/${editorUser.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ active: false, role: 'VIEWER' });

        expect(res.status).toBe(200);
        expect(res.body.active).toBe(false);
        expect(res.body.role).toBe('VIEWER');
        expect(res.body.password).toBeUndefined();

        // El usuario desactivado no puede iniciar sesión
        const login = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'editor@folkode.test',
            password: 'clave-editor-1234',
          });
        expect(login.status).toBe(403);
        expect(login.body.code).toBe('USER_INACTIVE');

        // Las sesiones previas del usuario desactivado se invalidan
        const reqAuth = await request(app)
          .get('/api/users')
          .set('Authorization', `Bearer ${editorToken}`);
        expect(reqAuth.status).toBe(401);
      });

      it('ADMIN no puede desactivar su propia cuenta', async () => {
        const res = await request(app)
          .put(`/api/users/${adminUser.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ active: false });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('CANNOT_DEACTIVATE_SELF');
      });

      it('ADMIN no puede degradar su propio rol si es el único administrador', async () => {
        const res = await request(app)
          .put(`/api/users/${adminUser.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ role: 'EDITOR' });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('CANNOT_DEMOTE_SELF');
      });
    });

    describe('Cambio de contraseña propia (cualquier usuario)', () => {
      it('EDITOR puede cambiar su propia contraseña ingresando la actual', async () => {
        const res = await request(app)
          .post('/api/users/cambiar-password')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({
            currentPassword: 'clave-editor-1234',
            newPassword: 'nuevaClaveSegura2026',
          });

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('message');

        // Ahora el login funciona con la nueva contraseña y no con la anterior
        const loginViejo = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'editor@folkode.test',
            password: 'clave-editor-1234',
          });
        expect(loginViejo.status).toBe(401);

        const loginNuevo = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'editor@folkode.test',
            password: 'nuevaClaveSegura2026',
          });
        expect(loginNuevo.status).toBe(200);
      });

      it('rechaza cambio si la contraseña actual es incorrecta', async () => {
        const res = await request(app)
          .post('/api/users/cambiar-password')
          .set('Authorization', `Bearer ${editorToken}`)
          .send({
            currentPassword: 'clave-erronea',
            newPassword: 'nuevaClaveSegura2026',
          });

        expect(res.status).toBe(400);
        expect(res.body.code).toBe('WRONG_CURRENT_PASSWORD');
      });
    });
  },
);
