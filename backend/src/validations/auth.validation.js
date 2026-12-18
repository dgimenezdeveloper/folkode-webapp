import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({
      required_error: 'Email requerido',
      invalid_type_error: 'Email debe ser texto',
    })
    .trim()
    .min(1, 'Email requerido')
    .email('Email inválido'),
  password: z
    .string({
      required_error: 'Contraseña requerida',
      invalid_type_error: 'Contraseña debe ser texto',
    })
    .min(1, 'Contraseña requerida'),
});
