import { logger } from '../lib/logger.js';
import * as userService from '../services/user.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

function fallar(next, error, mensaje, code) {
  if (loResuelveErrorHandler(error)) return next(error);
  logger.error({ err: error }, mensaje);
  return next(new AppError(mensaje, 500, code));
}

export async function list(req, res, next) {
  try {
    return res.json(await userService.list());
  } catch (error) {
    return fallar(next, error, 'Error al listar usuarios', 'USER_LIST_ERROR');
  }
}

export async function getById(req, res, next) {
  try {
    return res.json(await userService.getById(req.validated.id));
  } catch (error) {
    return fallar(next, error, 'Error al obtener usuario', 'USER_GET_ERROR');
  }
}

export async function create(req, res, next) {
  try {
    const user = await userService.create(req.validated);
    return res.status(201).json(user);
  } catch (error) {
    return fallar(next, error, 'Error al crear usuario', 'USER_CREATE_ERROR');
  }
}

export async function update(req, res, next) {
  try {
    const { id, ...data } = req.validated;
    const user = await userService.update(id, data, req.user.id);
    return res.json(user);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al actualizar usuario',
      'USER_UPDATE_ERROR',
    );
  }
}

export async function cambiarPassword(req, res, next) {
  try {
    const resultado = await userService.cambiarPassword(
      req.user.id,
      req.validated,
    );
    return res.json(resultado);
  } catch (error) {
    return fallar(
      next,
      error,
      'Error al cambiar contraseña',
      'USER_PASSWORD_ERROR',
    );
  }
}
