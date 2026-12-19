import { fetchApi } from './api'

export interface ContactMessageInput {
  name: string
  email: string
  phone?: string
  company?: string
  message: string
  /** Campo trampa: siempre vacío cuando lo completa una persona. */
  website?: string
}

export const contactService = {
  /** Envía un mensaje del formulario de contacto a `POST /api/contact` del backend. */
  async sendMessage(data: ContactMessageInput): Promise<void> {
    await fetchApi<{ id: string | null }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
}
