import { fetchApi } from './api'
import { ContactMessage, MessageStatus } from '@/lib/db/types'

const conToken = (token?: string): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {}

export const messageService = {
  /** Sin estado devuelve la bandeja: todo menos lo archivado. */
  getMessages(token?: string, status?: MessageStatus): Promise<ContactMessage[]> {
    const filtro = status ? `?status=${status}` : ''
    return fetchApi<ContactMessage[]>(`/api/contact${filtro}`, {
      cache: 'no-store',
      headers: conToken(token),
    })
  },

  getMessage(id: string, token?: string): Promise<ContactMessage> {
    return fetchApi<ContactMessage>(`/api/contact/${encodeURIComponent(id)}`, {
      cache: 'no-store',
      headers: conToken(token),
    })
  },

  updateStatus(id: string, status: MessageStatus, token?: string): Promise<ContactMessage> {
    return fetchApi<ContactMessage>(`/api/contact/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: conToken(token),
      body: JSON.stringify({ status }),
    })
  },
}
