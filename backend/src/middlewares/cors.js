import cors from 'cors';
import { AppError } from '../utils/AppError.js';

export function leerCorsOrigins(valor = process.env.CORS_ORIGINS) {
  if (!valor || typeof valor !== 'string') {
    return ['http://localhost:3000'];
  }
  return valor
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);
}

export function corsMiddleware(origenesPermitidos = leerCorsOrigins()) {
  return cors({
    origin: (origin, callback) => {
      // Peticiones sin cabecera Origin (curl, server-to-server, same-origin)
      if (!origin) {
        return callback(null, true);
      }
      if (origenesPermitidos.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new AppError('Origen no permitido por CORS', 403, 'CORS_ERROR'),
      );
    },
    credentials: true,
  });
}
