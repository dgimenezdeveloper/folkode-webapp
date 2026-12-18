import { prisma } from '../lib/prisma.js';

function formatTransactionData(data) {
  return {
    type: data.type,
    amount: parseFloat(data.amount),
    description: data.description,
    date: data.date ? new Date(data.date) : undefined,
    category: data.category,
    projectId: data.projectId || null,
    clientId: data.clientId || null,
  };
}

export function list({ clientId, projectId }) {
  const where = {};
  if (clientId) where.clientId = clientId;
  if (projectId) where.projectId = projectId;

  return prisma.transaction.findMany({
    where,
    orderBy: { date: 'desc' },
    include: {
      client: true,
      project: true,
    },
  });
}

export function getById(id) {
  return prisma.transaction.findUnique({
    where: { id },
    include: {
      client: true,
      project: true,
    },
  });
}

export function create(data) {
  return prisma.transaction.create({
    data: formatTransactionData(data),
    include: { client: true, project: true },
  });
}

export async function update(id, data) {
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) return null;

  return prisma.transaction.update({
    where: { id },
    data: formatTransactionData(data),
    include: { client: true, project: true },
  });
}

export async function remove(id) {
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) return false;

  await prisma.transaction.delete({ where: { id } });
  return true;
}
