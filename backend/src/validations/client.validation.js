import { z } from 'zod';

// Preprocesa strings: recorta espacios en los extremos y convierte cadenas vacías en null [RV284-M3]
const preprocessEmpty = (val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
};

export const clientIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const clientsQuerySchema = z.object({
  search: z.string().trim().optional(),
});

export const clientCreateSchema = z.object({
  name: z
    .string({ error: 'El nombre es requerido' })
    .trim()
    .min(1, 'El nombre es requerido'),
  email: z.preprocess(
    preprocessEmpty,
    z.string().email('Email inválido').nullable().optional(),
  ),
  phone: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
  company: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
  website: z.preprocess(
    preprocessEmpty,
    z.string().url('Website debe ser URL válida').nullable().optional(),
  ),
  avatar: z.preprocess(
    preprocessEmpty,
    z.string().url('Avatar debe ser URL válida').nullable().optional(),
  ),
  notes: z.preprocess(preprocessEmpty, z.string().nullable().optional()),
});

export const clientUpdateSchema = clientCreateSchema;
