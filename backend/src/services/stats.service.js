import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { rangoDelMes } from '../utils/fechas.js';

async function totalesDelMes() {
  const { desde, hasta } = rangoDelMes();
  const sumar = (type) =>
    prisma.transaction.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { type, date: { gte: desde, lt: hasta } },
    });
  const [ingresos, gastos] = await Promise.all([sumar('INCOME'), sumar('EXPENSE')]);
  const totalIngresos = new Prisma.Decimal(ingresos._sum.amount ?? 0);
  const totalGastos = new Prisma.Decimal(gastos._sum.amount ?? 0);

  return {
    desde: desde.toISOString().slice(0, 10),
    ingresos: totalIngresos.toNumber(),
    gastos: totalGastos.toNumber(),
    balance: totalIngresos.minus(totalGastos).toNumber(),
    movimientos: ingresos._count + gastos._count,
  };
}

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
    mes,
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
    totalesDelMes(),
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
    mes,
  };
}
