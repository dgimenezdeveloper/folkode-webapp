import { logger } from '../lib/logger.js';
import * as authService from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { loResuelveErrorHandler } from '../utils/erroresConocidos.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated;

    const result = await authService.login(email, password);

    if (result.error === 'INVALID_CREDENTIALS') {
      throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS');
    }

    if (result.error === 'USER_INACTIVE') {
      throw new AppError('Usuario desactivado', 403, 'USER_INACTIVE');
    }

    if (result.error === 'NO_SECRET') {
      throw new AppError(
        'AUTH_SECRET no configurado',
        500,
        'AUTH_CONFIG_ERROR',
      );
    }

    return res.json(result);
  } catch (error) {
    if (loResuelveErrorHandler(error)) {
      return next(error);
    }
    logger.error({ err: error }, 'Error en login');
    return next(new AppError('Error en el servidor', 500, 'AUTH_ERROR'));
  }
}
