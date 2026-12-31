import { describe, it, expect, jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { crearAdmin } from '../src/services/admin.service.js';

const baseFalsa = (existente = null) => ({
  user: {
    findUnique: jest.fn().mockResolvedValue(existente),
    create: jest.fn(async ({ data }) => ({ id: 'u1', ...data })),
  },
});

const datos = { email: 'persona@example.com', password: 'una-clave-larga-1' };

describe('crearAdmin (#327)', () => {
  it('crea un ADMIN con la contraseña hasheada', async () => {
    const db = baseFalsa();
    await crearAdmin(db, { ...datos, email: '  persona@example.com ' });

    const { data } = db.user.create.mock.calls[0][0];
    expect(data).toMatchObject({
      email: 'persona@example.com',
      firstName: 'Administrador',
      lastName: '',
      role: 'ADMIN',
    });
    expect(await bcrypt.compare(datos.password, data.password)).toBe(true);
  });

  it('no toca un usuario que ya existe', async () => {
    const db = baseFalsa({ id: 'u0' });
    await expect(crearAdmin(db, datos)).rejects.toThrow('Ya existe');
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it.each([
    ['email inválido', { email: 'no-es-un-email' }, 'Email inválido'],
    ['sin email', { email: undefined }, 'Email requerido'],
    ['contraseña corta', { password: 'corta' }, '12 caracteres'],
    ['contraseña de más de 72 bytes', { password: 'ñ'.repeat(37) }, '72 bytes'],
  ])('rechaza %s', async (_caso, cambio, mensaje) => {
    const db = baseFalsa();
    await expect(crearAdmin(db, { ...datos, ...cambio })).rejects.toThrow(
      mensaje,
    );
    expect(db.user.create).not.toHaveBeenCalled();
  });
});
