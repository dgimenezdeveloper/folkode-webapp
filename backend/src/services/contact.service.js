import { prisma } from '../lib/prisma.js';

export function create({ name, email, phone, company, message }) {
  return prisma.contactMessage.create({
    data: { name, email, phone, company, message },
  });
}

// Sin filtro devuelve la bandeja: todo menos lo archivado.
export function list({ status } = {}) {
  return prisma.contactMessage.findMany({
    where: { status: status ?? { not: 'ARCHIVED' } },
    orderBy: { createdAt: 'desc' },
  });
}

export function getById(id) {
  return prisma.contactMessage.findUnique({ where: { id } });
}

export async function updateStatus(id, status) {
  if (!(await getById(id))) return null;
  return prisma.contactMessage.update({ where: { id }, data: { status } });
}
