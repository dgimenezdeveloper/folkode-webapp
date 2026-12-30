// Lo que devuelven y reciben /api/testimonials y /api/team (#228).
import type { TeamMember, Testimonial } from './types'

type Fechas = 'createdAt' | 'updatedAt'

export type ClienteDeOpcion = { id: string; name: string; company: string | null }

export type TestimonialAdmin = Omit<Testimonial, Fechas> & {
  client: ClienteDeOpcion
  project: { id: string; title: string } | null
}

export type TestimonialDatos = Omit<Testimonial, Fechas | 'id'>

export type TestimonialOpciones = {
  clients: ClienteDeOpcion[]
  projects: { id: string; title: string; clientId: string | null }[]
}

export type MiembroAdmin = Omit<TeamMember, Fechas>

export type MiembroDatos = Omit<TeamMember, Fechas | 'id'>
