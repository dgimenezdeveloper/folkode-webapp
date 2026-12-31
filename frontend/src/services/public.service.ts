import { fetchApi } from './api'

export interface PublicProjectImage {
  id: string
  url: string
  alt: string | null
  order: number
}

export interface PublicProjectSection {
  id: string
  key: string
  title: string
  description: string
  order: number
  images: string[]
  subsections?: {
    id: string
    key: string
    title: string
    description: string
    images: string[]
    order: number
  }[]
}

export interface PublicProject {
  id: string
  title: string
  slug: string
  description: string
  shortDesc: string | null
  category: string
  status: string
  featured: boolean
  demoUrl: string | null
  liveUrl: string | null
  githubUrl: string | null
  technologies: string[]
  createdAt: string
  updatedAt: string
  images: PublicProjectImage[]
  sections?: PublicProjectSection[]
}

export interface PublicTestimonial {
  id: string
  content: string
  rating: number
  featured: boolean
  createdAt: string
  client: {
    name: string
    company: string | null
    avatar: string | null
  }
}

export interface PublicTeamMember {
  id: string
  name: string
  role: string
  bio: string | null
  image: string | null
  order: number
  github: string | null
  linkedin: string | null
  twitter: string | null
}

export const REVALIDATE_SECONDS = 120

function advertir(mensaje: string, error: unknown) {
  if (process.env.NODE_ENV !== 'test') {
    console.warn(mensaje, error instanceof Error ? error.message : error)
  }
}

export const publicService = {
  /**
   * Obtiene la lista de proyectos públicos ordenados (los featured primero).
   */
  async getProjects(params?: { featured?: boolean }): Promise<PublicProject[]> {
    try {
      const qs = params?.featured !== undefined ? `?featured=${params.featured}` : ''
      return await fetchApi<PublicProject[]>(`/api/public/projects${qs}`, {
        next: { revalidate: REVALIDATE_SECONDS },
      })
    } catch (error) {
      advertir('Error al obtener proyectos públicos de la API:', error)
      return []
    }
  },

  /**
   * Obtiene el detalle completo de un proyecto público por su slug.
   */
  async getProjectBySlug(slug: string): Promise<PublicProject | null> {
    try {
      return await fetchApi<PublicProject>(`/api/public/projects/${encodeURIComponent(slug)}`, {
        next: { revalidate: REVALIDATE_SECONDS },
      })
    } catch (error) {
      advertir(`Error al obtener proyecto público (${slug}):`, error)
      return null
    }
  },

  /**
   * Obtiene los testimonios activos ordenados por orden y destacados.
   */
  async getTestimonials(params?: { featured?: boolean }): Promise<PublicTestimonial[]> {
    try {
      const qs = params?.featured !== undefined ? `?featured=${params.featured}` : ''
      return await fetchApi<PublicTestimonial[]>(`/api/public/testimonials${qs}`, {
        next: { revalidate: REVALIDATE_SECONDS },
      })
    } catch (error) {
      advertir('Error al obtener testimonios públicos de la API:', error)
      return []
    }
  },

  /**
   * Obtiene los miembros activos del equipo ordenados por orden ascendente.
   */
  async getTeam(): Promise<PublicTeamMember[]> {
    try {
      return await fetchApi<PublicTeamMember[]>('/api/public/team', {
        next: { revalidate: REVALIDATE_SECONDS },
      })
    } catch (error) {
      advertir('Error al obtener el equipo público de la API:', error)
      return []
    }
  },
}