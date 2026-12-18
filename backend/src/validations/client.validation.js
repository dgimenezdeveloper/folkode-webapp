import { z } from 'zod';

const emptyToNull = z.literal('').transform(() => null);

export const clientIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const clientCreateSchema = z.object({
  name: z
    .string({ error: 'El nombre es requerido' })
    .trim()
    .min(1, 'El nombre es requerido'),
  email: z
    .string()
    .trim()
    .email('Email inválido')
    .optional()
    .nullable()
    .or(emptyToNull),
  phone: z.string().trim().optional().nullable().or(emptyToNull),
  company: z.string().trim().optional().nullable().or(emptyToNull),
  website: z
    .string()
    .trim()
    .url('Website debe ser URL válida')
    .optional()
    .nullable()
    .or(emptyToNull),
  avatar: z
    .string()
    .trim()
    .url('Avatar debe ser URL válida')
    .optional()
    .nullable()
    .or(emptyToNull),
  notes: z.string().trim().optional().nullable().or(emptyToNull),
});

export const clientUpdateSchema = clientCreateSchema;
