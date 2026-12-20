export function errorHandler(err, req, res, next) {
  console.error('🔥 Error capturado:', err);

  const status = err.status || err.statusCode || 500;
  const code =
    err.code || (status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR');
  const message =
    status === 413
      ? 'El cuerpo de la solicitud supera el límite permitido'
      : err.message || 'Error interno del servidor';

  const response = {
    error: message,
    code,
    status,
  };

  if (err.details) {
    response.details = err.details;
  }

  return res.status(status).json(response);
}
