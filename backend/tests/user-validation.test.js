import { describe, it, expect } from '@jest/globals';
import {
  userIdParamSchema,
  userCreateSchema,
  userUpdateSchema,
  cambiarPasswordSchema,
} from '../src/validations/user.validation.js';

describe('Validaciones de Usuarios (#243)', () => {
  describe('userIdParamSchema', () => {
    it('valida y recorta el id', () => {
      expect(userIdParamSchema.safeParse({ id: '' }).success).toBe(false);
      expect(userIdParamSchema.safeParse({ id: '   ' }).success).toBe(false);
      const res = userIdParamSchema.safeParse({ id: '  usr_123  ' });
      expect(res.success).toBe(true);
      expect(res.data.id).toBe('usr_123');
    });
  });

  describe('userCreateSchema', () => {
    const valido = {
      firstName: 'Federico',
      lastName: 'Paál',
      email: 'fede@folkode.com.ar',
      password: 'password123',
      role: 'EDITOR',
    };

    it('acepta datos válidos', () => {
      const res = userCreateSchema.safeParse(valido);
      expect(res.success).toBe(true);
      expect(res.data.active).toBe(true);
    });

    it('rechaza contraseñas de menos de 8 caracteres', () => {
      const res = userCreateSchema.safeParse({ ...valido, password: 'corta' });
      expect(res.success).toBe(false);
      expect(res.error.issues[0].message).toBe(
        'La contraseña debe tener al menos 8 caracteres',
      );
    });

    it('rechaza contraseñas de más de 72 bytes con mensaje claro', () => {
      const passwordLarga = 'a'.repeat(73);
      const res = userCreateSchema.safeParse({
        ...valido,
        password: passwordLarga,
      });
      expect(res.success).toBe(false);
      expect(res.error.issues[0].message).toBe(
        'La contraseña no puede superar los 72 bytes',
      );

      // 37 caracteres "ñ" son 74 bytes en UTF-8
      const passwordMultiByte = 'ñ'.repeat(37);
      const resMb = userCreateSchema.safeParse({
        ...valido,
        password: passwordMultiByte,
      });
      expect(resMb.success).toBe(false);
      expect(resMb.error.issues[0].message).toBe(
        'La contraseña no puede superar los 72 bytes',
      );
    });

    it('falla si falta nombre, apellido, email o rol', () => {
      const res = userCreateSchema.safeParse({});
      expect(res.success).toBe(false);
      const campos = res.error.issues.map((i) => i.path[0]);
      expect(campos).toContain('firstName');
      expect(campos).toContain('lastName');
      expect(campos).toContain('email');
      expect(campos).toContain('password');
      expect(campos).toContain('role');
    });
  });

  describe('cambiarPasswordSchema', () => {
    it('valida contraseña actual y nueva', () => {
      const ok = cambiarPasswordSchema.safeParse({
        currentPassword: 'actualPassword',
        newPassword: 'nuevaPassword123',
      });
      expect(ok.success).toBe(true);

      const res72 = cambiarPasswordSchema.safeParse({
        currentPassword: 'actualPassword',
        newPassword: 'x'.repeat(75),
      });
      expect(res72.success).toBe(false);
      expect(res72.error.issues[0].message).toBe(
        'La contraseña no puede superar los 72 bytes',
      );
    });
  });
});
