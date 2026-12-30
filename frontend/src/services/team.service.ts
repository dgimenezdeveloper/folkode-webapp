import { fetchApi } from './api'
import type { MiembroAdmin, MiembroDatos } from '@/lib/db/contenido'

const auth = (token?: string): HeadersInit => (token ? { Authorization: `Bearer ${token}` } : {})

export const teamService = {
  list: (token?: string) => fetchApi<MiembroAdmin[]>('/api/team', { headers: auth(token) }),
  get: (id: string, token?: string) => fetchApi<MiembroAdmin>(`/api/team/${id}`, { headers: auth(token) }),
  create: (data: MiembroDatos, token?: string) =>
    fetchApi<MiembroAdmin>('/api/team', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  update: (id: string, data: Partial<MiembroDatos>, token?: string) =>
    fetchApi<MiembroAdmin>(`/api/team/${id}`, {
      method: 'PUT', headers: auth(token), body: JSON.stringify(data),
    }),
}
