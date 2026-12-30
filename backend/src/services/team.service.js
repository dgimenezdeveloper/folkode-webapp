import { prisma } from '../lib/prisma.js';

export const list = () =>
  prisma.teamMember.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }, { id: 'asc' }] });

export const getById = (id) => prisma.teamMember.findUnique({ where: { id } });

export const create = (data) => prisma.teamMember.create({ data });

export async function update(id, data) {
  const existing = await prisma.teamMember.findUnique({ where: { id } });
  if (!existing) return null;
  return prisma.teamMember.update({ where: { id }, data });
}
