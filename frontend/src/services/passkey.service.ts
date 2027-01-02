import type { startRegistration } from '@simplewebauthn/browser'
import { fetchApi } from './api'

export interface Llave {
  id: string
  nombre: string
  creadoEn: string
  usadoEn: string | null
}

type OpcionesDeRegistro = Parameters<typeof startRegistration>[0]['optionsJSON']
const con = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } })

export const passkeyService = {
  closeSessions: (token: string) => fetchApi<void>('/api/auth/cerrar-sesiones', { ...con(token), method: 'POST' }),
  list: (token: string) => fetchApi<Llave[]>('/api/auth/passkeys', con(token)),
  registerOptions: (password: string, token: string) =>
    fetchApi<OpcionesDeRegistro>('/api/auth/passkeys/opciones-de-registro', {
      ...con(token),
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  register: (nombre: string, respuesta: unknown, token: string) =>
    fetchApi<Llave>('/api/auth/passkeys', { ...con(token), method: 'POST', body: JSON.stringify({ nombre, respuesta }) }),
  remove: (id: string, token: string) =>
    fetchApi<void>(`/api/auth/passkeys/${encodeURIComponent(id)}`, { ...con(token), method: 'DELETE' }),
}
