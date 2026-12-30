// Testimonios y miembros del equipo (#228).
import { z } from 'zod';
import { preprocessEmpty, texto } from './comun.js';

export const contenidoIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El id es requerido'),
});

const requerido = (mensaje) => z.string({ error: mensaje }).trim().min(1, mensaje);
const opcional = (esquema) => z.preprocess(preprocessEmpty, esquema.nullable().optional());

// Solo http(s): `.url()` también acepta `javascript:`, y estos enlaces terminan en el sitio público.
const enlace = (campo) =>
  opcional(texto(campo).regex(/^https?:\/\/[^\s]+$/i, `${campo} debe empezar con http:// o https://`));

const orden = z
  .number({ error: 'El orden debe ser un número' })
  .int('El orden debe ser un número entero')
  .min(0, 'El orden no puede ser negativo')
  .max(9999, 'El orden no puede pasar de 9999')
  .optional();

const activo = z.boolean({ error: 'active debe ser verdadero o falso' }).optional();

const PUNTAJE = 'La puntuación va de 1 a 5';

export const testimonialCreateSchema = z.object({
  content: requerido('El testimonio es requerido'),
  clientId: requerido('El cliente es requerido'),
  projectId: opcional(texto('projectId')),
  rating: z.number({ error: PUNTAJE }).int(PUNTAJE).min(1, PUNTAJE).max(5, PUNTAJE).optional(),
  featured: z.boolean({ error: 'featured debe ser verdadero o falso' }).optional(),
  order: orden,
  active: activo,
});

export const teamMemberCreateSchema = z.object({
  name: requerido('El nombre es requerido'),
  role: requerido('El puesto es requerido'),
  bio: opcional(texto('bio')),
  // La foto puede ser una dirección http(s) o un archivo del propio sitio (`/...`).
  image: opcional(
    texto('image').regex(/^(https?:\/\/|\/(?![/\\]))[^\s]+$/i, 'La foto debe ser una URL o una ruta que empiece con /'),
  ),
  github: enlace('github'),
  linkedin: enlace('linkedin'),
  twitter: enlace('twitter'),
  order: orden,
  active: activo,
});

// Sin valores por defecto: lo que no llega en la edición no se toca.
export const testimonialUpdateSchema = testimonialCreateSchema.partial();
export const teamMemberUpdateSchema = teamMemberCreateSchema.partial();
