import { logger } from '../lib/logger.js';

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || "INTERNAL_ERROR";
  const message = err.message || "Error interno del servidor";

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
