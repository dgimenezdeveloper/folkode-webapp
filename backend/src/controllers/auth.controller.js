import * as authService from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return next(
        new AppError('Email y contraseña requeridos', 400, 'VALIDATION_ERROR'),
      );
    }

    const result = await authService.login(email, password);

    if (result.error === 'INVALID_CREDENTIALS') {
      return next(
        new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS'),
      );
    }

    if (result.error === 'NO_SECRET') {
      return next(
        new AppError('AUTH_SECRET no configurado', 500, 'AUTH_SECRET_MISSING'),
      );
    }

    return res.json(result);
  } catch (error) {
    if (error instanceof AppError || /^P\d{4}$/.test(error?.code)) {
      return next(error);
    }
    console.error('Error en login:', error);
    return next(new AppError('Error en el servidor', 500, 'LOGIN_ERROR'));
  }
}
