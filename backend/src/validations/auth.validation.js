import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({
      error: (issue) =>
        issue.input === undefined ? 'Email requerido' : 'Email debe ser texto',
    })
    .trim()
    .min(1, 'Email requerido')
    .email('Email inválido'),
  password: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'Contraseña requerida'
          : 'Contraseña debe ser texto',
    })
    .min(1, 'Contraseña requerida'),
});
