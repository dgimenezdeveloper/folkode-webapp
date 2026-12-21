import { logger } from '../lib/logger.js';

export function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let code =
    err.code || (status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR');
  let message =
    status === 413
      ? 'El cuerpo de la solicitud supera el límite permitido'
      : err.message || 'Error interno del servidor';

  if (err.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'El cuerpo de la solicitud supera el límite permitido';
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

  if (err.details) {
    response.details = err.details;
  }

  return res.status(status).json(response);
}
