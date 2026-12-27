import { prisma } from '../lib/prisma.js';

export async function getStats() {
  const [
    totalProjects,
    activeProjects,
    totalClients,
    totalTransactions,
    totalExpenses,
    pendingMessages,
    recentTransactions,
    recentProjects,
  ] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: 'IN_DEVELOPMENT' } }),
    prisma.client.count(),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'INCOME' },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'EXPENSE' },
    }),
    prisma.contactMessage.count({ where: { status: 'PENDING' } }),
    prisma.transaction.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { client: true, project: true },
    }),
    prisma.project.findMany({
      take: 5,
      orderBy: { updatedAt: 'desc' },
      include: { client: true },
    }),
  ]);

  return {
    totalProjects,
    activeProjects,
    totalClients,
    totalIncome: totalTransactions._sum.amount || 0,
    totalExpenses: totalExpenses._sum.amount || 0,
    pendingMessages,
    recentTransactions,
    recentProjects,
  };
}
