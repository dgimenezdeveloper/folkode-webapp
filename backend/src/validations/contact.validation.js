import { z } from 'zod';

const opcional = (max, mensaje) =>
  z.string().trim().max(max, mensaje).optional().transform((v) => v || undefined);

export const contactCreateSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'El nombre es demasiado largo'),
  email: z.string().trim().email('Ingresá un correo electrónico válido').max(254, 'El correo es demasiado largo'),
  phone: opcional(30, 'El teléfono es demasiado largo'),
  company: opcional(100, 'La empresa es demasiado larga'),
  message: z.string().trim().min(10, 'El mensaje debe tener al menos 10 caracteres').max(5000, 'El mensaje es demasiado largo'),
  // Campo trampa: oculto para las personas. Si llega con valor, el envío es de un bot.
  website: z.string().optional(),
});
