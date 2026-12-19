import { Prisma, PrismaClient } from '@prisma/client';

// Prisma devuelve Decimal como objeto y JSON.stringify lo convertiría en texto.
// Los montos se guardan exactos en la base (Decimal(12,2)) y recién al responder
// pasan a número, que es lo que lee el frontend (#225).
Prisma.Decimal.prototype.toJSON = function toJSON() {
  return this.toNumber();
};

export const prisma = new PrismaClient();
