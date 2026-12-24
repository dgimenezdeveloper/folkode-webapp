import { logger } from '../lib/logger.js';
import * as contactService from '../services/contact.service.js';
import { avisarMensajeNuevo } from '../services/correo.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

const NO_ENCONTRADO = ['Mensaje no encontrado', 404, 'MESSAGE_NOT_FOUND'];

// Deja pasar los AppError y los códigos de Prisma que errorHandler.js traduce.
function fallar(next, error, mensaje, code) {
  if (loResuelveErrorHandler(error)) return next(error);
  logger.error({ err: error }, mensaje);
  return next(new AppError(mensaje, 500, code));
}

export async function create(req, res, next) {
  const { website, ...datos } = req.validated;

  // Un bot completó el campo trampa: se responde como si se hubiera guardado.
  if (website) {
    return res.status(201).json({ id: null });
  }

  try {
    const mensaje = await contactService.create(datos);
    res.status(201).json({ id: mensaje.id });
    // Sin await: la respuesta no espera al correo.
    void avisarMensajeNuevo(mensaje);
  } catch (error) {
    logger.error({ err: error }, 'Error al guardar el mensaje de contacto');
    return next(new AppError('No se pudo enviar el mensaje', 500, 'CONTACT_ERROR'));
  }
}

export async function list(req, res, next) {
  try {
    return res.json(await contactService.list(req.validated));
  } catch (error) {
    return fallar(next, error, 'Error al obtener los mensajes', 'MESSAGE_LIST_ERROR');
  }
}

export async function getById(req, res, next) {
  try {
    const mensaje = await contactService.getById(req.validated.id);
    if (!mensaje) throw new AppError(...NO_ENCONTRADO);
    return res.json(mensaje);
  } catch (error) {
    return fallar(next, error, 'Error al obtener el mensaje', 'MESSAGE_GET_ERROR');
  }
}

export async function updateStatus(req, res, next) {
  try {
    const { id, status } = req.validated;
    const mensaje = await contactService.updateStatus(id, status);
    if (!mensaje) throw new AppError(...NO_ENCONTRADO);
    return res.json(mensaje);
  } catch (error) {
    return fallar(next, error, 'Error al actualizar el mensaje', 'MESSAGE_UPDATE_ERROR');
  }
}
