import jwt from 'jsonwebtoken';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [type, token] = header.split(' ');

    if (type !== 'Bearer' || !token) {
      return next(new AppError('No autorizado', 401, 'UNAUTHORIZED'));
    }

    const payload = jwt.verify(token, process.env.AUTH_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return next(new AppError('Usuario no encontrado', 401, 'UNAUTHORIZED'));
    }

    req.user = user;
    next();
  } catch (error) {
    // Solo los errores del token son 401; si falla la base, la sesión no tiene la culpa.
    if (error instanceof jwt.JsonWebTokenError) {
      return next(
        new AppError('Token inválido o expirado', 401, 'INVALID_TOKEN'),
      );
    }
    logger.error({ err: error }, 'Error al validar la sesión');
    return next(new AppError('Error en el servidor', 500, 'AUTH_ERROR'));
  }
}
