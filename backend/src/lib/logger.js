import pino from 'pino';
import { contextoDeRequest } from './contexto.js';

const NIVELES = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

// LOG_LEVEL manda si es válido; en test no se loguea y en el resto el nivel es info.
export function resolverNivel(env = process.env) {
  if (NIVELES.includes(env.LOG_LEVEL)) return env.LOG_LEVEL;
  return env.NODE_ENV === 'test' ? 'silent' : 'info';
}

export function crearLogger(opciones = {}, destino) {
  return pino(
    {
      level: resolverNivel(),
      base: undefined,
      timestamp: pino.stdTimeFunctions.isoTime,
      mixin: () => contextoDeRequest.getStore() ?? {},
      ...opciones,
    },
    destino,
  );
}

export const logger = crearLogger();
