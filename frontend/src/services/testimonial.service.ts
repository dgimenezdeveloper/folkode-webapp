import { fetchApi } from './api'
import type { TestimonialAdmin, TestimonialDatos, TestimonialOpciones } from '@/lib/db/contenido'

const auth = (token?: string): HeadersInit => (token ? { Authorization: `Bearer ${token}` } : {})

export const testimonialService = {
  list: (token?: string) => fetchApi<TestimonialAdmin[]>('/api/testimonials', { headers: auth(token) }),
  get: (id: string, token?: string) =>
    fetchApi<TestimonialAdmin>(`/api/testimonials/${id}`, { headers: auth(token) }),
  options: (token?: string) =>
    fetchApi<TestimonialOpciones>('/api/testimonials/options', { headers: auth(token) }),
  create: (data: TestimonialDatos, token?: string) =>
    fetchApi<TestimonialAdmin>('/api/testimonials', {
      method: 'POST', headers: auth(token), body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<TestimonialDatos>, token?: string) =>
    fetchApi<TestimonialAdmin>(`/api/testimonials/${id}`, {
      method: 'PUT', headers: auth(token), body: JSON.stringify(data),
    }),
}
