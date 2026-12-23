import { logger } from '../lib/logger.js';
import * as clientService from '../services/client.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

// Deja pasar los AppError y los códigos de Prisma que errorHandler.js traduce.
// Convierte cualquier otro error imprevisto en 500 sin exponer detalles internos.
function fallar(next, error, mensaje, code) {
  if (loResuelveErrorHandler(error)) {
    return next(error);
  }
  logger.error({ err: error }, mensaje);
  return next(new AppError(mensaje, 500, code));
}

export async function list(req, res, next) {
  try {
    const clients = await clientService.list(req.validated?.search);
    return res.json(clients);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al obtener clientes',
      'CLIENT_LIST_ERROR',
    );
  }
}

export async function getById(req, res, next) {
  try {
    const client = await clientService.getById(req.validated.id);
    if (!client) {
      throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
    }
    return res.json(client);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al obtener el cliente',
      'CLIENT_GET_ERROR',
    );
  }
}

export async function create(req, res, next) {
  try {
    const { id: _unusedId, ...data } = req.validated;
    const client = await clientService.create(data);
    return res.status(201).json(client);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al crear el cliente',
      'CLIENT_CREATE_ERROR',
    );
  }
}

export async function update(req, res, next) {
  try {
    const { id, ...data } = req.validated;
    const updated = await clientService.update(id, data);
    if (!updated) {
      throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
    }
    return res.json(updated);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al actualizar el cliente',
      'CLIENT_UPDATE_ERROR',
    );
  }
}

export async function remove(req, res, next) {
  try {
    const deleted = await clientService.remove(req.validated.id);
    if (!deleted) {
      throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
    }
    return res.status(204).send();
  } catch (error) {
    // P2003: la relación Testimonial -> Client es RESTRICT, no se puede borrar un cliente con testimonios.
    if (error?.code === 'P2003') {
      return next(
        new AppError(
          'No se puede eliminar un cliente que tiene testimonios',
          409,
          'CLIENT_HAS_TESTIMONIALS',
        ),
      );
    }
    return fallar(
      next,
      error,
      'Error al eliminar el cliente',
      'CLIENT_DELETE_ERROR',
    );
  }
}
