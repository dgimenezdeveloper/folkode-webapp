import { rateLimit, ipKeyGenerator, MemoryStore } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

// Envíos del formulario de contacto permitidos por IP y por minuto (#213).
export const LIMITE_DE_CONTACTO = 5;

// Se exporta para que las pruebas puedan reiniciar el conteo entre casos (almacenDeContacto.resetAll()).
export const almacenDeContacto = new MemoryStore();

export const limiteDeContacto = rateLimit({
  store: almacenDeContacto,
  windowMs: 60 * 1000,
  limit: LIMITE_DE_CONTACTO,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        'Enviaste demasiados mensajes. Probá de nuevo en un minuto.',
        429,
        'RATE_LIMIT',
      ),
    ),
});

// Intentos de login fallidos permitidos por IP y email en 15 minutos (#216).
// La clave lleva el email porque el login llega desde el servidor de Next: por IP sola,
// los fallos de cualquier visitante bloquearían a todos.
export const LIMITE_DE_LOGIN = 5;
export const VENTANA_DE_LOGIN_MS = 15 * 60 * 1000;

export const almacenDeLogin = new MemoryStore();

export const limiteDeLogin = rateLimit({
  store: almacenDeLogin,
  windowMs: VENTANA_DE_LOGIN_MS,
  limit: LIMITE_DE_LOGIN,
  // Solo cuentan las credenciales rechazadas: ni los datos inválidos ni una caída del servidor.
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode !== 401,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}|${req.validated.email.toLowerCase()}`,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        'Demasiados intentos fallidos de inicio de sesión. Probá de nuevo en 15 minutos.',
        429,
        'RATE_LIMIT',
      ),
    ),
});
// Límite de peticiones a endpoints públicos de solo lectura (100 por minuto por IP) (#226).
export const LIMITE_DE_PUBLICO = 100;
export const VENTANA_DE_PUBLICO_MS = 60 * 1000;

export const almacenDePublico = new MemoryStore();

export const limiteDePublico = rateLimit({
  store: almacenDePublico,
  windowMs: VENTANA_DE_PUBLICO_MS,
  limit: LIMITE_DE_PUBLICO,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        'Demasiadas peticiones. Probá de nuevo en un minuto.',
        429,
        'RATE_LIMIT',
      ),
    ),
});
