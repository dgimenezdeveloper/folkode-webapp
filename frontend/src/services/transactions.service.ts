import { fetchApi } from './api';
import { Transaction, TransactionType } from '@/lib/db/types';

export interface PaginatedTransactions {
  data: Transaction[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface GetTransactionsParams {
  clientId?: string;
  projectId?: string;
  type?: TransactionType | 'INCOME' | 'EXPENSE';
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const transactionService = {
  /**
   * Obtiene transacciones con filtros opcionales y paginación
   */
  async getTransactions(
    token?: string,
    paramsOrClientId?: GetTransactionsParams | string,
    legacyProjectId?: string,
  ): Promise<Transaction[] | PaginatedTransactions> {
    let url = '/api/transactions';
    const params = new URLSearchParams();

    if (typeof paramsOrClientId === 'string') {
      if (paramsOrClientId) params.append('clientId', paramsOrClientId);
      if (legacyProjectId) params.append('projectId', legacyProjectId);
    } else if (paramsOrClientId) {
      if (paramsOrClientId.clientId)
        params.append('clientId', paramsOrClientId.clientId);
      if (paramsOrClientId.projectId)
        params.append('projectId', paramsOrClientId.projectId);
      if (paramsOrClientId.type) params.append('type', paramsOrClientId.type);
      if (paramsOrClientId.search)
        params.append('search', paramsOrClientId.search);
      if (paramsOrClientId.from) params.append('from', paramsOrClientId.from);
      if (paramsOrClientId.to) params.append('to', paramsOrClientId.to);
      if (paramsOrClientId.page)
        params.append('page', paramsOrClientId.page.toString());
      if (paramsOrClientId.limit)
        params.append('limit', paramsOrClientId.limit.toString());
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    return fetchApi<Transaction[] | PaginatedTransactions>(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  /**
   * Obtiene una transacción por ID
   */
  async getTransactionById(id: string, token?: string): Promise<Transaction> {
    return fetchApi<Transaction>(`/api/transactions/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  /**
   * Crea una nueva transacción
   */
  async createTransaction(
    data: Partial<Transaction>,
    token?: string,
  ): Promise<Transaction> {
    return fetchApi<Transaction>('/api/transactions', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    });
  },

  /**
   * Actualiza una transacción existente
   */
  async updateTransaction(
    id: string,
    data: Partial<Transaction>,
    token?: string,
  ): Promise<Transaction> {
    return fetchApi<Transaction>(`/api/transactions/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    });
  },

  /**
   * Elimina una transacción
   */
  async deleteTransaction(id: string, token?: string): Promise<void> {
    return fetchApi<void>(`/api/transactions/${id}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
};
