import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

// Envíos del formulario de contacto permitidos por IP y por minuto (#213).
export const LIMITE_DE_CONTACTO = 5;

export const limiteDeContacto = rateLimit({
  windowMs: 60 * 1000,
  limit: LIMITE_DE_CONTACTO,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        'Enviaste demasiados mensajes. Probá de nuevo en un minuto.',
        429,
        'RATE_LIMIT'
      )
    ),
});
