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

// Huella, rostro o PIN (#359). El ingreso llega desde el servidor de Next, así que por IP se
// bloquearía a todos: se cuenta por llave. Las opciones las pide el navegador, por IP.
export const LIMITE_DE_CLAVE_AL_ACTIVAR = 5;
export const almacenesDeHuella = [new MemoryStore(), new MemoryStore(), new MemoryStore()];

const limiteDeAcceso = (store, limit, keyGenerator, fallo) =>
  rateLimit({
    store,
    windowMs: VENTANA_DE_LOGIN_MS,
    limit,
    ...(fallo
      ? { skipSuccessfulRequests: true, requestWasSuccessful: (req, res) => res.statusCode !== fallo }
      : {}),
    ...(keyGenerator ? { keyGenerator } : {}),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new AppError('Demasiados intentos. Probá de nuevo en 15 minutos.', 429, 'RATE_LIMIT')),
  });

export const limiteDeOpciones = limiteDeAcceso(almacenesDeHuella[0], 100);
export const limiteDeHuella = limiteDeAcceso(almacenesDeHuella[1], 10, (req) => req.validated.respuesta.id, 401);
export const limiteDeClaveAlActivar = limiteDeAcceso(
  almacenesDeHuella[2],
  LIMITE_DE_CLAVE_AL_ACTIVAR,
  (req) => req.user.id,
  403,
);

// Límite para cambio de contraseña propia (5 intentos por 15 min por usuario) (#243)
export const LIMITE_DE_CAMBIO_PASSWORD = 5;
export const almacenDeCambioPassword = new MemoryStore();
export const limiteDeCambioPassword = rateLimit({
  store: almacenDeCambioPassword,
  windowMs: VENTANA_DE_LOGIN_MS,
  limit: LIMITE_DE_CAMBIO_PASSWORD,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(
      new AppError(
        'Demasiados intentos. Probá de nuevo en 15 minutos.',
        429,
        'RATE_LIMIT',
      ),
    ),
});