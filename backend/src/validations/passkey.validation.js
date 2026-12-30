import { z } from 'zod';

const respuesta = z.looseObject({
  id: z.string().min(1).max(1400),
  type: z.literal('public-key'),
  response: z.looseObject({ clientDataJSON: z.string().min(1) }),
});

export const opcionesDeRegistroSchema = z.object({
  password: z.string().min(1, 'Contraseña requerida'),
});

export const registroSchema = z.object({
  nombre: z.string().trim().min(1, 'Ponele un nombre').max(60, 'Máximo 60 caracteres'),
  respuesta,
});

export const opcionesDeIngresoSchema = z.object({
  credentialId: z.string().max(1400).optional(),
});

export const ingresoSchema = z.object({ respuesta });
