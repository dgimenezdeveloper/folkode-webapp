import { z } from 'zod';

const featuredSchema = z
  .enum(['true', 'false', '1', '0'], {
    error: 'featured inválido (debe ser true, false, 1 o 0)',
  })
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1'));

export const publicProjectsQuerySchema = z.object({
  featured: featuredSchema,
});

export const publicProjectSlugParamSchema = z.object({
  slug: z.string().trim().min(1, 'El slug es requerido'),
});

export const publicTestimonialsQuerySchema = z.object({
  featured: featuredSchema,
});
