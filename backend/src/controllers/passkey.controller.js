import * as passkeys from '../services/passkey.service.js';
import { AppError } from '../utils/AppError.js';

// Cada controlador responde o pasa el error a errorHandler.
const manejar = (accion) => async (req, res, next) => {
  try {
    await accion(req, res);
  } catch (error) {
    next(error);
  }
};

export const listar = manejar(async (req, res) => res.json(await passkeys.listar(req.user.id)));

export const opcionesDeRegistro = manejar(async (req, res) =>
  res.json(await passkeys.opcionesDeRegistro(req.user.id, req.validated.password, req.get('origin'))),
);

export const registrar = manejar(async (req, res) =>
  res.status(201).json(await passkeys.registrar(req.user.id, req.validated.nombre, req.validated.respuesta)),
);

export const opcionesDeIngreso = manejar(async (req, res) =>
  res.json(await passkeys.opcionesDeIngreso(req.validated.credentialId, req.get('origin'))),
);

export const ingresar = manejar(async (req, res) => {
  const sesion = await passkeys.ingresar(req.validated.respuesta);
  if (sesion.error) throw new AppError('AUTH_SECRET no configurado', 500, 'AUTH_CONFIG_ERROR');
  res.json(sesion);
});

export const comprobar = manejar(async (req, res) => {
  await passkeys.comprobar(req.validated.respuesta);
  res.status(204).end();
});

export const darDeBaja = manejar(async (req, res) => {
  await passkeys.darDeBaja(req.user.id, req.params.id);
  res.status(204).end();
});
