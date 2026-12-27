import { AppError } from './AppError.js';

// Códigos de Prisma que errorHandler traduce a una respuesta propia.
const PRISMA_TRADUCIDOS = ['P2002', 'P2003', 'P2025'];

// Errores que un controlador puede pasar tal cual; el resto lo convierte en un AppError genérico
// para no exponer mensajes ni códigos internos.
export const loResuelveErrorHandler = (error) =>
  error instanceof AppError || PRISMA_TRADUCIDOS.includes(error?.code);
