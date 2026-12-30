import { fetchApi } from './api'
import { ClientConNombre } from '@/lib/db/types'

export const clientService = {
    /**
     * Obtiene todos los clientes registrados
     */
    async getClients(token?: string, search?: string): Promise<ClientConNombre[]> {
        const url = search ? `/api/clients?search=${encodeURIComponent(search)}` : '/api/clients';
        return fetchApi<ClientConNombre[]>(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    },

    /**
     * Obtiene un cliente por ID
     */
    async getClientById(id: string, token?: string): Promise<ClientConNombre> {
        return fetchApi<ClientConNombre>(`/api/clients/${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    },

    /**
     * Crea un nuevo cliente
     */
    async createClient(data: Partial<ClientConNombre>, token?: string): Promise<ClientConNombre> {
        return fetchApi<ClientConNombre>('/api/clients', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: JSON.stringify(data)
        })
    },

    /**
     * Actualiza un cliente existente
     */
    async updateClient(id: string, data: Partial<ClientConNombre>, token?: string): Promise<ClientConNombre> {
        return fetchApi<ClientConNombre>(`/api/clients/${id}`, {
            method: 'PUT',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: JSON.stringify(data)
        })
    },

    /**
     * Elimina un cliente
     */
    async deleteClient(id: string, token?: string): Promise<void> {
        return fetchApi<void>(`/api/clients/${id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    }
}
