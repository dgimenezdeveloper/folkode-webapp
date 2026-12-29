import { fetchApi, API_URL } from './api'
import { cerrarSesionVencida } from '@/lib/auth/cerrarSesionVencida'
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

export interface FinancialReportData {
    summary: { totalIncome: number; totalExpense: number; netBalance: number }
    byMonth: { month: string; income: number; expense: number; balance: number }[]
    byClient: { clientId: string | null; clientName: string; income: number; expense: number; balance: number }[]
    byProject: { projectId: string | null; projectTitle: string; income: number; expense: number; balance: number }[]
}

export interface GetReportsParams {
    from?: string
    to?: string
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
    },

    /**
     * Obtiene los reportes agregados por mes, cliente y proyecto
     */
    async getReports(token?: string, params: GetReportsParams = {}): Promise<FinancialReportData> {
        const searchParams = new URLSearchParams();
        if (params.from) searchParams.append('from', params.from);
        if (params.to) searchParams.append('to', params.to);
        const qs = searchParams.toString();

        return fetchApi<FinancialReportData>(`/api/transactions/reports${qs ? `?${qs}` : ''}`, {
            cache: 'no-store',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
    },

    /**
     * Exporta los reportes a formato CSV con los mismos filtros
     */
    async exportReportsCsv(token?: string, params: GetReportsParams = {}): Promise<Blob> {
        const searchParams = new URLSearchParams();
        searchParams.append('format', 'csv');
        if (params.from) searchParams.append('from', params.from);
        if (params.to) searchParams.append('to', params.to);

        const response = await fetch(`${API_URL}/api/transactions/reports?${searchParams.toString()}`, {
            cache: 'no-store',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        })

        if (!response.ok) {
            // Un 401 con token significa que la sesión ya no sirve.
            if (response.status === 401 && token) void cerrarSesionVencida()
            throw new Error(`Error al exportar CSV (${response.status})`)
        }

        // Sin decodificar: `text()` descarta el BOM que Excel necesita.
        return response.blob()
    }
}
