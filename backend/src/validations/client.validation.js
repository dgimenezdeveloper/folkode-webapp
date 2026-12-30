import { z } from 'zod';
import { preprocessEmpty, texto } from './comun.js';

export const clientIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

export const clientsQuerySchema = z.object({
  search: texto('search').trim().optional(),
});

export const clientCreateSchema = z.object({
  firstName: z
    .string({ error: 'El nombre es requerido' })
    .trim()
    .min(1, 'El nombre es requerido'),
  lastName: z
    .string({ error: 'El apellido es requerido' })
    .trim()
    .min(1, 'El apellido es requerido'),
  email: z.preprocess(
    preprocessEmpty,
    texto('email').email('Email inválido').nullable().optional(),
  ),
  phone: z.preprocess(preprocessEmpty, texto('phone').nullable().optional()),
  company: z.preprocess(
    preprocessEmpty,
    texto('company').nullable().optional(),
  ),
  website: z.preprocess(
    preprocessEmpty,
    texto('website').url('Website debe ser URL válida').nullable().optional(),
  ),
  avatar: z.preprocess(
    preprocessEmpty,
    texto('avatar').url('Avatar debe ser URL válida').nullable().optional(),
  ),
  notes: z.preprocess(preprocessEmpty, texto('notes').nullable().optional()),
});

export const clientUpdateSchema = clientCreateSchema;
