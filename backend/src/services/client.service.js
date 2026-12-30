import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { comoTexto, filtroPorNombre, ordenPorNombre } from '../utils/nombreDeCliente.js';

export function list(search) {
  const texto = search && comoTexto(search);
  const where = search
    ? {
        OR: [
          filtroPorNombre(texto),
          { email: { contains: texto, mode: 'insensitive' } },
          { company: { contains: texto, mode: 'insensitive' } },
        ],
      }
    : {};

  return prisma.client.findMany({
    where,
    orderBy: ordenPorNombre(),
    include: { projects: true, transactions: true },
  });
}

export function getById(id) {
  return prisma.client.findUnique({
    where: { id },
    include: { projects: true, transactions: true },
  });
}

export function create(data) {
  return prisma.client.create({
    data,
  });
}

export async function update(id, data) {
  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) return null;

  const { id: _id, ...clientData } = data;

  return prisma.client.update({
    where: { id },
    data: clientData,
  });
}

export async function remove(id) {
  const existing = await prisma.client.findUnique({
    where: { id },
    include: { projects: { select: { id: true }, take: 1 } },
  });
  if (!existing) return false;

  if (existing.projects && existing.projects.length > 0) {
    throw new AppError(
      'No se puede eliminar el cliente porque tiene proyectos asociados',
      409,
      'CLIENT_HAS_PROJECTS',
    );
  }

  await prisma.client.delete({ where: { id } });
  return true;
}
