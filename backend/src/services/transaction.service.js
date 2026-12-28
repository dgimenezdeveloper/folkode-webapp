import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

// Paga el cliente del proyecto (#310). Al editar solo se revisa si cambian el proyecto o el cliente.
async function conClienteDelProyecto(data, anterior) {
  const { projectId, clientId } = data;
  if (!projectId) return data;
  if (anterior && anterior.projectId === projectId && anterior.clientId === clientId) return data;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { clientId: true },
  });
  // Si el proyecto no existe, la clave foránea responde al guardar.
  if (!project?.clientId) return data;

  if (clientId && clientId !== project.clientId) {
    const message = 'El cliente no coincide con el del proyecto';
    throw new AppError(message, 400, 'CLIENT_PROJECT_MISMATCH', [{ field: 'clientId', message }]);
  }
  return { ...data, clientId: project.clientId };
}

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
    // `to` es un día: entra completo.
    if (to) where.date.lte = new Date(new Date(to).setUTCHours(23, 59, 59, 999));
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
    // El esquema ya validó que sean enteros positivos y que limit no pase de 100.
    const safePage = page ?? 1;
    const safeLimit = limit ?? 10;
    const skip = (safePage - 1) * safeLimit;

    const [total, data] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        skip,
        take: safeLimit,
        // Con fechas repetidas, sin desempate las páginas pueden duplicar u omitir filas.
        orderBy: [{ date: 'desc' }, { id: 'desc' }],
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

export async function create(data) {
  return prisma.transaction.create({
    data: await conClienteDelProyecto(formatTransactionData(data)),
    include: { client: true, project: true },
  });
}

export async function update(id, data) {
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) return null;

  return prisma.transaction.update({
    where: { id },
    data: await conClienteDelProyecto(formatTransactionData(data), existing),
    include: { client: true, project: true },
  });
}

export async function remove(id) {
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) return false;

  await prisma.transaction.delete({ where: { id } });
  return true;
}
