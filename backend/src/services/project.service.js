import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function list({ page, limit, status, search, category }) {
  const safePage = page < 1 ? 1 : page;
  const safeLimit = limit < 1 ? 10 : Math.min(limit, 100);
  const skip = (safePage - 1) * safeLimit;

  const where = {};

  if (status) where.status = status;
  if (category) where.category = category;

  if (search) {
    where.OR = [
      {
        title: {
          contains: search,
          mode: 'insensitive',
        },
      },
      {
        client: {
          is: {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                email: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            ],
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
        client: true,
        images: { orderBy: { order: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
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

export async function getById(id) {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      images: { orderBy: { order: 'asc' } },
      sections: {
        orderBy: { order: 'asc' },
        include: {
          subsections: { orderBy: { order: 'asc' } },
        },
      },
      transactions: { orderBy: { date: 'desc' } },
    },
  });

  if (!project) {
    throw new AppError('Proyecto no encontrado', 404, 'PROJECT_NOT_FOUND');
  }

  return project;
}

export async function create(data) {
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
      clientId: clientId ?? null,
      demoUrl: demoUrl ?? null,
      liveUrl: liveUrl ?? null,
      githubUrl: githubUrl ?? null,
      technologies: Array.isArray(technologies)
        ? JSON.stringify(technologies)
        : (technologies ?? '[]'),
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
                images: Array.isArray(sec.images)
                  ? JSON.stringify(sec.images)
                  : sec.images || '[]',
              })),
            }
          : undefined,
    },
    include: {
      client: true,
      images: { orderBy: { order: 'asc' } },
      sections: { orderBy: { order: 'asc' } },
    },
  });
}

export async function update(id, data) {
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
      clientId: clientId ?? null,
      demoUrl: demoUrl ?? null,
      liveUrl: liveUrl ?? null,
      githubUrl: githubUrl ?? null,
      technologies: Array.isArray(technologies)
        ? JSON.stringify(technologies)
        : (technologies ?? '[]'),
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
              images: Array.isArray(sec.images)
                ? JSON.stringify(sec.images)
                : sec.images || '[]',
            })),
          }
        : undefined,
    },
    include: {
      client: true,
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
