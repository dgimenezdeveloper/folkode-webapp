import { fetchApi } from './api'

export interface ContactMessageInput {
  name: string
  email: string
  message: string
}

export const contactService = {
  /**
   * Envía un mensaje del formulario de contacto al backend.
   * El endpoint `POST /api/contact` se implementa en #213.
   */
  async sendMessage(data: ContactMessageInput): Promise<void> {
    await fetchApi<void>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
}
