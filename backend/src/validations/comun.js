import { z } from 'zod';

// Recorta espacios y convierte cadenas vacías en null; deja pasar cualquier otro tipo para que lo rechace el esquema.
export const preprocessEmpty = (val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
};

// z.string() con mensaje en español cuando llega otro tipo (número, objeto, arreglo por parámetro repetido).
export const texto = (campo) => z.string({ error: `${campo} debe ser texto` });
