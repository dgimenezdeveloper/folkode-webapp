import { prisma } from '../lib/prisma.js';

function formatTransactionData(data) {
  return {
    type: data.type,
    amount: data.amount,
    description: data.description,
    date: data.date ?? undefined,
    category: data.category ?? null,
    projectId: data.projectId || null,
    clientId: data.clientId || null,
  };
}

export async function list({
  clientId,
  projectId,
  type,
  search,
  from,
  to,
  page,
  limit,
} = {}) {
  const where = {};
  if (clientId) where.clientId = clientId;
  if (projectId) where.projectId = projectId;
  if (type) where.type = type;

  if (from || to) {
    where.date = {};
    if (from) where.date.gte = from;
    if (to) {
      const toDate = new Date(to);
      // Si la fecha cae a medianoche UTC (ej. formateada en YYYY-MM-DD),
      // se extiende al final del día para que incluya todas las del día especificado.
      if (
        toDate.getUTCHours() === 0 &&
        toDate.getUTCMinutes() === 0 &&
        toDate.getUTCSeconds() === 0 &&
        toDate.getUTCMilliseconds() === 0
      ) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      where.date.lte = toDate;
    }
  }

  if (search) {
    // Prisma no escapa los comodines de LIKE: sin esto, «%» y «_» encuentran cualquier cosa.
    const texto = search.replace(/[\\%_]/g, '\\$&');
    where.OR = [
      { description: { contains: texto, mode: 'insensitive' } },
      { category: { contains: texto, mode: 'insensitive' } },
    ];
  }

  if (page !== undefined || limit !== undefined) {
    const safePage = Number(page) < 1 || isNaN(Number(page)) ? 1 : Number(page);
    const safeLimit =
      Number(limit) < 1 || isNaN(Number(limit))
        ? 10
        : Math.min(Number(limit), 100);
    const skip = (safePage - 1) * safeLimit;

    const [total, data] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { date: 'desc' },
        include: {
          client: true,
          project: true,
        },
      }),
    ]);

    return {
      data,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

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
