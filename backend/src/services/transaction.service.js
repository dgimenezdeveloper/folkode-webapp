import { Prisma } from '@prisma/client';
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

function formatArs(monto) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  })
    .format(monto)
    .replace(/\u00A0/g, ' ');
}

// Excel en es-AR separa las columnas con punto y coma.
const SEPARADOR = ';';

// Un texto que empieza así se evalúa como fórmula al abrir el archivo (CWE-1236).
const sinFormula = (texto) => (/^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto);

function escapeCsvField(val) {
  const str = String(val ?? '');
  if (
    str.includes(SEPARADOR) ||
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function getReports({ from, to } = {}) {
  const where = {};
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = from;
    if (to)
      where.date.lte = new Date(new Date(to).setUTCHours(23, 59, 59, 999));
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { date: 'asc' },
    select: {
      id: true,
      type: true,
      amount: true,
      date: true,
      clientId: true,
      projectId: true,
      client: {
        select: {
          id: true,
          name: true,
        },
      },
      project: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  let totalIncome = new Prisma.Decimal(0);
  let totalExpense = new Prisma.Decimal(0);

  const monthsMap = new Map();
  const clientsMap = new Map();
  const projectsMap = new Map();

  for (const tx of transactions) {
    const amount =
      tx.amount instanceof Prisma.Decimal
        ? tx.amount
        : new Prisma.Decimal(String(tx.amount));
    const isIncome = tx.type === 'INCOME';

    if (isIncome) {
      totalIncome = totalIncome.plus(amount);
    } else {
      totalExpense = totalExpense.plus(amount);
    }

    // Las fechas se guardan y se filtran como medianoche UTC del día elegido.
    const monthKey = tx.date.toISOString().slice(0, 7);

    if (!monthsMap.has(monthKey)) {
      monthsMap.set(monthKey, {
        month: monthKey,
        income: new Prisma.Decimal(0),
        expense: new Prisma.Decimal(0),
      });
    }
    const m = monthsMap.get(monthKey);
    if (isIncome) {
      m.income = m.income.plus(amount);
    } else {
      m.expense = m.expense.plus(amount);
    }

    // Cliente
    const clientId = tx.clientId ?? null;
    const clientKey = clientId ?? 'sin-cliente';
    const clientName = tx.client?.name ?? 'Sin cliente';
    if (!clientsMap.has(clientKey)) {
      clientsMap.set(clientKey, {
        clientId,
        clientName,
        income: new Prisma.Decimal(0),
        expense: new Prisma.Decimal(0),
      });
    }
    const c = clientsMap.get(clientKey);
    if (isIncome) {
      c.income = c.income.plus(amount);
    } else {
      c.expense = c.expense.plus(amount);
    }

    // Proyecto
    const projectId = tx.projectId ?? null;
    const projectKey = projectId ?? 'sin-proyecto';
    const projectTitle = tx.project?.title ?? 'Sin proyecto';
    if (!projectsMap.has(projectKey)) {
      projectsMap.set(projectKey, {
        projectId,
        projectTitle,
        income: new Prisma.Decimal(0),
        expense: new Prisma.Decimal(0),
      });
    }
    const p = projectsMap.get(projectKey);
    if (isIncome) {
      p.income = p.income.plus(amount);
    } else {
      p.expense = p.expense.plus(amount);
    }
  }

  const byMonth = Array.from(monthsMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      month: m.month,
      income: m.income.toNumber(),
      expense: m.expense.toNumber(),
      balance: m.income.minus(m.expense).toNumber(),
    }));

  const byClient = Array.from(clientsMap.values())
    .sort((a, b) => a.clientName.localeCompare(b.clientName, 'es-AR'))
    .map((c) => ({
      clientId: c.clientId,
      clientName: c.clientName,
      income: c.income.toNumber(),
      expense: c.expense.toNumber(),
      balance: c.income.minus(c.expense).toNumber(),
    }));

  const byProject = Array.from(projectsMap.values())
    .sort((a, b) => a.projectTitle.localeCompare(b.projectTitle, 'es-AR'))
    .map((p) => ({
      projectId: p.projectId,
      projectTitle: p.projectTitle,
      income: p.income.toNumber(),
      expense: p.expense.toNumber(),
      balance: p.income.minus(p.expense).toNumber(),
    }));

  return {
    summary: {
      totalIncome: totalIncome.toNumber(),
      totalExpense: totalExpense.toNumber(),
      netBalance: totalIncome.minus(totalExpense).toNumber(),
    },
    byMonth,
    byClient,
    byProject,
  };
}

export function generateReportsCsv(reportData) {
  const BOM = '\uFEFF';
  const lines = [];

  // Resumen
  lines.push('# RESUMEN GENERAL');
  lines.push('Métrica;Monto');
  lines.push(
    `Ingresos Totales;${escapeCsvField(formatArs(reportData.summary.totalIncome))}`,
  );
  lines.push(
    `Gastos Totales;${escapeCsvField(formatArs(reportData.summary.totalExpense))}`,
  );
  lines.push(
    `Balance Neto;${escapeCsvField(formatArs(reportData.summary.netBalance))}`,
  );
  lines.push('');

  // Totales por Mes
  lines.push('# TOTALES POR MES');
  lines.push('Mes;Ingresos;Gastos;Balance');
  for (const m of reportData.byMonth) {
    lines.push(
      [
        escapeCsvField(m.month),
        escapeCsvField(formatArs(m.income)),
        escapeCsvField(formatArs(m.expense)),
        escapeCsvField(formatArs(m.balance)),
      ].join(SEPARADOR),
    );
  }
  lines.push('');

  // Totales por Cliente
  lines.push('# TOTALES POR CLIENTE');
  lines.push('Cliente;Ingresos;Gastos;Balance');
  for (const c of reportData.byClient) {
    lines.push(
      [
        escapeCsvField(sinFormula(c.clientName)),
        escapeCsvField(formatArs(c.income)),
        escapeCsvField(formatArs(c.expense)),
        escapeCsvField(formatArs(c.balance)),
      ].join(SEPARADOR),
    );
  }
  lines.push('');

  // Totales por Proyecto
  lines.push('# TOTALES POR PROYECTO');
  lines.push('Proyecto;Ingresos;Gastos;Balance');
  for (const p of reportData.byProject) {
    lines.push(
      [
        escapeCsvField(sinFormula(p.projectTitle)),
        escapeCsvField(formatArs(p.income)),
        escapeCsvField(formatArs(p.expense)),
        escapeCsvField(formatArs(p.balance)),
      ].join(SEPARADOR),
    );
  }

  return BOM + lines.join('\r\n');
}
