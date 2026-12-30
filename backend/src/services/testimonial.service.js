import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ordenPorNombre } from '../utils/nombreDeCliente.js';

// EDITOR también entra: del cliente solo salen nombre y empresa (#222).
const cliente = { select: { id: true, name: true, company: true } };
const include = { client: cliente, project: { select: { id: true, title: true } } };

export const list = () =>
  prisma.testimonial.findMany({
    include,
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
  });

export const getById = (id) => prisma.testimonial.findUnique({ where: { id }, include });

export async function options() {
  const [clients, projects] = await Promise.all([
    prisma.client.findMany({ select: cliente.select, orderBy: ordenPorNombre() }),
    prisma.project.findMany({
      select: { id: true, title: true, clientId: true },
      orderBy: { title: 'asc' },
    }),
  ]);
  return { clients, projects };
}

// Un testimonio no puede hablar del proyecto de otro cliente.
async function validarProyecto({ projectId, clientId }) {
  if (!projectId) return;
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { clientId: true },
  });
  // Si el proyecto no existe, la clave foránea responde al guardar.
  if (project?.clientId && project.clientId !== clientId) {
    const message = 'El proyecto es de otro cliente';
    throw new AppError(message, 400, 'CLIENT_PROJECT_MISMATCH', [{ field: 'projectId', message }]);
  }
}

export async function create(data) {
  await validarProyecto(data);
  return prisma.testimonial.create({ data, include });
}

export async function update(id, data) {
  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) return null;
  if (data.clientId !== undefined || data.projectId !== undefined) {
    await validarProyecto({ ...existing, ...data });
  }
  return prisma.testimonial.update({ where: { id }, data, include });
}
