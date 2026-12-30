import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { comoTexto, filtroPorNombre, ordenPorNombre } from '../utils/nombreDeCliente.js';

const clienteParaRol = (restringido) =>
  restringido ? { select: { id: true, name: true, company: true } } : true;

function ordenar(sort, order = 'asc') {
  if (!sort) return [{ updatedAt: 'desc' }];
  if (sort === 'clientName') return ordenPorNombre(order).map((client) => ({ client }));
  return [{ [sort]: order }];
}

export async function list({
  page,
  limit,
  status,
  search,
  category,
  from,
  to,
  sort,
  order,
  role,
}) {
  const restringido = role !== 'ADMIN';
  const safePage = page < 1 ? 1 : page;
  const safeLimit = limit < 1 ? 10 : Math.min(limit, 100);
  const skip = (safePage - 1) * safeLimit;

  const where = {};

  if (status) where.status = status;
  if (category) where.category = category;

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = from;
    // `to` es un día: entra completo.
    if (to) where.createdAt.lte = new Date(new Date(to).setUTCHours(23, 59, 59, 999));
  }

  if (search) {
    const texto = comoTexto(search);
    const filtrosCliente = [filtroPorNombre(texto)];
    if (!restringido) {
      filtrosCliente.push({ email: { contains: texto, mode: 'insensitive' } });
    }

    where.OR = [
      {
        title: {
          contains: texto,
          mode: 'insensitive',
        },
      },
      {
        client: {
          is: {
            OR: filtrosCliente,
          },
        },
      },
    ];
  }

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      skip,
      take: safeLimit,
      include: {
        client: clienteParaRol(restringido),
        images: { orderBy: { order: 'asc' } },
      },
      // El desempate por id evita que un proyecto se repita o falte entre páginas.
      orderBy: [...ordenar(sort, order), { id: 'asc' }],
    }),
  ]);

  return {
    data: projects,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function listOptions() {
  return prisma.project.findMany({
    select: {
      id: true,
      title: true,
      clientId: true,
    },
    orderBy: { title: 'asc' },
  });
}

export async function getById(id, { role } = {}) {
  const restringido = role !== 'ADMIN';
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: clienteParaRol(restringido),
      images: { orderBy: { order: 'asc' } },
      sections: {
        orderBy: { order: 'asc' },
        include: {
          subsections: { orderBy: { order: 'asc' } },
        },
      },
      ...(restringido ? {} : { transactions: { orderBy: { date: 'desc' } } }),
    },
  });

  if (!project) {
    throw new AppError('Proyecto no encontrado', 404, 'PROJECT_NOT_FOUND');
  }

  return project;
}

export async function create(data, { role } = {}) {
  const restringido = role !== 'ADMIN';
  const {
    title,
    slug,
    description,
    shortDesc,
    category,
    status,
    featured,
    clientId,
    demoUrl,
    liveUrl,
    githubUrl,
    technologies,
    images,
    sections,
  } = data;

  const existing = await prisma.project.findUnique({ where: { slug } });
  if (existing) {
    throw new AppError('El slug ya existe', 409, 'PROJECT_SLUG_EXISTS');
  }

  return prisma.project.create({
    data: {
      title,
      slug,
      description,
      shortDesc: shortDesc ?? null,
      category,
      status,
      featured: featured ?? false,
      clientId: restringido ? null : (clientId ?? null),
      demoUrl: demoUrl ?? null,
      liveUrl: liveUrl ?? null,
      githubUrl: githubUrl ?? null,
      technologies: technologies ?? [],
      images:
        Array.isArray(images) && images.length > 0
          ? {
              create: images.map((img) => ({
                url: img.url,
                alt: img.alt || title,
                order: img.order || 0,
              })),
            }
          : undefined,
      sections:
        Array.isArray(sections) && sections.length > 0
          ? {
              create: sections.map((sec, idx) => ({
                key: sec.key || `sec_${idx}`,
                title: sec.title,
                description: sec.description ?? '',
                order: sec.order ?? idx,
                images: sec.images ?? [],
              })),
            }
          : undefined,
    },
    include: {
      client: clienteParaRol(restringido),
      images: { orderBy: { order: 'asc' } },
      sections: { orderBy: { order: 'asc' } },
    },
  });
}

export async function update(id, data, { role } = {}) {
  const restringido = role !== 'ADMIN';
  const {
    title,
    slug,
    description,
    shortDesc,
    category,
    status,
    featured,
    clientId,
    demoUrl,
    liveUrl,
    githubUrl,
    technologies,
    images,
    sections,
  } = data;

  const existingProject = await prisma.project.findUnique({
    where: { id },
  });

  if (!existingProject) {
    throw new AppError('Proyecto no encontrado', 404, 'PROJECT_NOT_FOUND');
  }

  if (slug !== existingProject.slug) {
    const slugExists = await prisma.project.findUnique({ where: { slug } });
    if (slugExists) {
      throw new AppError('El slug ya existe', 409, 'PROJECT_SLUG_EXISTS');
    }
  }

  return prisma.project.update({
    where: { id },
    data: {
      title,
      slug,
      description,
      shortDesc: shortDesc ?? null,
      category,
      status,
      featured: featured ?? false,
      ...(!restringido && clientId !== undefined ? { clientId } : {}),
      demoUrl: demoUrl ?? null,
      liveUrl: liveUrl ?? null,
      githubUrl: githubUrl ?? null,
      technologies: technologies ?? [],
      images: Array.isArray(images)
        ? {
            deleteMany: {},
            create: images.map((img) => ({
              url: img.url,
              alt: img.alt || title,
              order: img.order || 0,
            })),
          }
        : undefined,
      sections: Array.isArray(sections)
        ? {
            deleteMany: {},
            create: sections.map((sec, idx) => ({
              key: sec.key || `sec_${idx}`,
              title: sec.title,
              description: sec.description ?? '',
              order: sec.order ?? idx,
              images: sec.images ?? [],
            })),
          }
        : undefined,
    },
    include: {
      client: clienteParaRol(restringido),
      images: { orderBy: { order: 'asc' } },
      sections: { orderBy: { order: 'asc' } },
    },
  });
}

export async function remove(id) {
  const existingProject = await prisma.project.findUnique({
    where: { id },
  });

  if (!existingProject) {
    throw new AppError('Proyecto no encontrado', 404, 'PROJECT_NOT_FOUND');
  }

  await prisma.project.delete({
    where: { id },
  });

  return id;
}
