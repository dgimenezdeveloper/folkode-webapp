import jwt from 'jsonwebtoken';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');

  if (type !== 'Bearer' || !token) {
    return next(new AppError('No autorizado', 401, 'UNAUTHORIZED'));
  }

  // Cualquier fallo al leer el token es culpa del pedido.
  let payload;
  try {
    payload = jwt.verify(token, process.env.AUTH_SECRET);
  } catch {
    return next(
      new AppError('Token inválido o expirado', 401, 'INVALID_TOKEN'),
    );
  }

  // Si falla la base, la sesión no tiene la culpa.
  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, tokenVersion: true, active: true },
    });

    if (!user || user.active === false) {
      return next(new AppError('Usuario no encontrado o inactivo', 401, 'UNAUTHORIZED'));
    }

    // Un token sin versión es anterior a ella y vale como 0.
    const { tokenVersion, ...datos } = user;
    if ((payload.tv ?? 0) !== (tokenVersion ?? 0)) {
      return next(new AppError('La sesión se cerró', 401, 'SESSION_REVOKED'));
    }

    req.user = datos;
    next();
  } catch (error) {
    logger.error({ err: error }, 'Error al validar la sesión');
    return next(new AppError('Error en el servidor', 500, 'AUTH_ERROR'));
  }
}
