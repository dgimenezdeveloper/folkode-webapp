import { z } from 'zod';
import { texto } from './comun.js';

const BYTES_MAXIMOS = 72;
const ROLES = ['ADMIN', 'EDITOR', 'VIEWER'];

const passwordRegla = (campo = 'contraseña') =>
  texto(campo)
    .min(8, `La ${campo} debe tener al menos 8 caracteres`)
    .refine(
      (val) => Buffer.byteLength(val, 'utf8') <= BYTES_MAXIMOS,
      `La ${campo} no puede superar los ${BYTES_MAXIMOS} bytes`,
    );

export const userIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const userCreateSchema = z.object({
  firstName: z
    .string({ error: 'El nombre es requerido' })
    .trim()
    .min(1, 'El nombre es requerido'),
  lastName: z
    .string({ error: 'El apellido es requerido' })
    .trim()
    .min(1, 'El apellido es requerido'),
  email: z
    .string({ error: 'Email requerido' })
    .trim()
    .min(1, 'Email requerido')
    .email('Email inválido'),
  password: passwordRegla('contraseña'),
  role: z.enum(ROLES, { error: 'Rol inválido' }),
  active: z
    .boolean({ error: 'active debe ser booleano' })
    .optional()
    .default(true),
});

export const userUpdateSchema = z.object({
  firstName: z.string().trim().min(1, 'El nombre es requerido').optional(),
  lastName: z.string().trim().min(1, 'El apellido es requerido').optional(),
  email: z.string().trim().email('Email inválido').optional(),
  role: z.enum(ROLES, { error: 'Rol inválido' }).optional(),
  active: z.boolean({ error: 'active debe ser booleano' }).optional(),
  password: passwordRegla('contraseña').optional(),
});

export const cambiarPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es requerida'),
  newPassword: passwordRegla('contraseña'),
});
