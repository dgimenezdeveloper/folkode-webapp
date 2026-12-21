import { logger } from '../lib/logger.js';
import * as contactService from '../services/contact.service.js';
import { AppError } from '../utils/AppError.js';

export async function create(req, res, next) {
  const { website, ...datos } = req.validated;

  // Un bot completó el campo trampa: se responde como si se hubiera guardado.
  if (website) {
    return res.status(201).json({ id: null });
  }

  try {
    const mensaje = await contactService.create(datos);
    return res.status(201).json({ id: mensaje.id });
  } catch (error) {
    logger.error({ err: error }, 'Error al guardar el mensaje de contacto');
    return next(new AppError('No se pudo enviar el mensaje', 500, 'CONTACT_ERROR'));
  }
}
