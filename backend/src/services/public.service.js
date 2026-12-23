import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

const publicClientSelect = {
  select: {
    name: true,
    company: true,
  },
};

const publicImageSelect = {
  select: {
    id: true,
    url: true,
    alt: true,
    order: true,
  },
  orderBy: { order: 'asc' },
};

export async function listProjects({ featured } = {}) {
  const where = {};
  if (typeof featured === 'boolean') {
    where.featured = featured;
  }

  return prisma.project.findMany({
    where,
    orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      shortDesc: true,
      category: true,
      status: true,
      featured: true,
      demoUrl: true,
      liveUrl: true,
      githubUrl: true,
      technologies: true,
      createdAt: true,
      updatedAt: true,
      images: publicImageSelect,
      client: publicClientSelect,
    },
  });
}

export async function getProjectBySlug(slug) {
  const project = await prisma.project.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      shortDesc: true,
      category: true,
      status: true,
      featured: true,
      demoUrl: true,
      liveUrl: true,
      githubUrl: true,
      technologies: true,
      createdAt: true,
      updatedAt: true,
      images: publicImageSelect,
      client: publicClientSelect,
      sections: {
        select: {
          id: true,
          key: true,
          title: true,
          description: true,
          order: true,
          images: true,
          subsections: {
            select: {
              id: true,
              key: true,
              title: true,
              description: true,
              images: true,
              order: true,
            },
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!project) {
    throw new AppError('Proyecto no encontrado', 404, 'PROJECT_NOT_FOUND');
  }

  return project;
}

export async function listTestimonials({ featured } = {}) {
  const where = {};
  if (typeof featured === 'boolean') {
    where.featured = featured;
  }

  return prisma.testimonial.findMany({
    where,
    orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      content: true,
      rating: true,
      featured: true,
      createdAt: true,
      client: {
        select: {
          name: true,
          company: true,
          avatar: true,
        },
      },
    },
  });
}

export async function listTeam() {
  return prisma.teamMember.findMany({
    where: { active: true },
    orderBy: { order: 'asc' },
    select: {
      id: true,
      name: true,
      role: true,
      bio: true,
      image: true,
      order: true,
      github: true,
      linkedin: true,
      twitter: true,
    },
  });
}
