import { prisma } from '../lib/prisma.js';

export function list(search) {
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { company: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  return prisma.client.findMany({
    where,
    orderBy: { createdAt: 'desc' },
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

  return prisma.client.update({
    where: { id },
    data,
  });
}

export async function remove(id) {
  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.client.delete({ where: { id } });
  return true;
}
