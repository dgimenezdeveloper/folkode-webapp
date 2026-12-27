import { prisma } from '../src/lib/prisma.js';

// Prisma 7 exige un driver adapter: sin él PrismaClient no se puede construir (#276).
describe('cliente de Prisma', () => {
  it('se crea sin conectarse a la base', () => {
    expect(prisma).toBeDefined();
    expect(typeof prisma.user.findUnique).toBe('function');
  });
});
