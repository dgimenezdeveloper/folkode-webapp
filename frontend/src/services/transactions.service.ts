import { fetchApi } from './api'
import { Transaction, TransactionType } from '@/lib/db/types'

export interface PaginatedTransactions {
    data: Transaction[]
    pagination: {
        total: number
        page: number
        limit: number
        totalPages: number
    }
}

export interface GetTransactionsParams {
    clientId?: string
    projectId?: string
    type?: TransactionType
    search?: string
    from?: string
    to?: string
    page?: number
    limit?: number
}

export const transactionService = {
    /**
     * Obtiene las transacciones, con filtros y paginación opcionales
     */
    async getTransactions(token?: string, filtros: GetTransactionsParams = {}): Promise<Transaction[] | PaginatedTransactions> {
        const params = new URLSearchParams();
        Object.entries(filtros).forEach(([nombre, valor]) => {
            if (valor) params.append(nombre, String(valor));
        });
        const url = params.toString() ? `/api/transactions?${params.toString()}` : '/api/transactions';

        return fetchApi<Transaction[] | PaginatedTransactions>(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    },

    /**
     * Obtiene una transacción por ID
     */
    async getTransactionById(id: string, token?: string): Promise<Transaction> {
        return fetchApi<Transaction>(`/api/transactions/${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    },

    /**
     * Crea una nueva transacción
     */
    async createTransaction(data: Partial<Transaction>, token?: string): Promise<Transaction> {
        return fetchApi<Transaction>('/api/transactions', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: JSON.stringify(data)
        })
    },

    /**
     * Actualiza una transacción existente
     */
    async updateTransaction(id: string, data: Partial<Transaction>, token?: string): Promise<Transaction> {
        return fetchApi<Transaction>(`/api/transactions/${id}`, {
            method: 'PUT',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: JSON.stringify(data)
        })
    },

    /**
     * Elimina una transacción
     */
    async deleteTransaction(id: string, token?: string): Promise<void> {
        return fetchApi<void>(`/api/transactions/${id}`, {
            method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    }
}
