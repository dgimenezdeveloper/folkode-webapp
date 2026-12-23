import { logger } from '../lib/logger.js';
import { AppError } from '../utils/AppError.js';

export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Error interno del servidor';
  let details = err.details;

  // Mapeo de errores conocidos de Prisma
  if (err.code === 'P2025') {
    status = 404;
    code = 'NOT_FOUND';
    message = 'Recurso no encontrado';
    details = undefined;
  } else if (err.code === 'P2002') {
    status = 409;
    code = 'CONFLICT';
    message = 'El registro ya existe';
    details = undefined;
  } else if (err.code === 'P2003') {
    // La misma restricción de FK falla al borrar un padre con hijos
    // y al crear o actualizar un hijo que apunta a un registro inexistente.
    status = 409;
    code = 'CONFLICT';
    message =
      req.method === 'DELETE'
        ? 'No se puede eliminar porque tiene registros asociados'
        : 'Hace referencia a un registro asociado que no existe';
    details = undefined;
  } else if (err.type === 'entity.parse.failed') {
    // JSON malformado en el cuerpo (lo lanza express.json())
    status = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo de la petición no es un JSON válido';
    details = undefined;
  } else if (err.type === 'entity.too.large') {
    code = 'PAYLOAD_TOO_LARGE';
    message = 'El cuerpo de la petición es demasiado grande';
    details = undefined;
  } else if (!(err instanceof AppError) && status >= 400 && status < 500) {
    // Otros errores de Express (URL o codificación inválida) traen el mensaje en inglés.
    code = 'BAD_REQUEST';
    message = 'Petición inválida';
    details = undefined;
  }

  // En producción se enmascaran los errores 500 y cualquier 5xx que no haya definido la API.
  // El code solo se conserva si lo definió un AppError propio: los demás
  // (ECONNREFUSED, códigos de Postgres) son detalles internos.
  const esPropio = err instanceof AppError;
  if (process.env.NODE_ENV === 'production' && status >= 500 && (status === 500 || !esPropio)) {
    message = 'Error interno del servidor';
    details = undefined;
    if (!esPropio) {
      code = 'INTERNAL_ERROR';
    }
  }

  // Un 5xx es una falla del servidor; un 4xx, un error del pedido.
  const nivel = status >= 500 ? 'error' : 'warn';
  logger[nivel]({ err, code, status }, message);

  const response = {
    error: message,
    code,
    status,
    requestId: req.id,
  };

  if (details) {
    response.details = details;
  }

  return res.status(status).json(response);
}
