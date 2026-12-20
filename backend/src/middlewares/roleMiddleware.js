import { AppError } from '../utils/AppError.js';

export function requireRole(...roles) {
  const allowedRoles = roles.flat();

  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('No autenticado', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('No tiene permisos', 403, 'FORBIDDEN'));
    }

    next();
  };
}
