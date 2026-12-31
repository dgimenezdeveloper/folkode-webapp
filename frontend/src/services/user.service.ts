import { fetchApi } from './api';
import type { Role, UserConNombre } from '@/lib/db/types';

export interface CreateUserDTO {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: Role;
  active?: boolean;
}

export interface UpdateUserDTO {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  role?: Role;
  active?: boolean;
}

export interface CambiarPasswordDTO {
  currentPassword: string;
  newPassword: string;
}

export const userService = {
  getUsers(token?: string): Promise<UserConNombre[]> {
    return fetchApi<UserConNombre[]>('/api/users', {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  getUserById(id: string, token?: string): Promise<UserConNombre> {
    return fetchApi<UserConNombre>(`/api/users/${encodeURIComponent(id)}`, {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  createUser(data: CreateUserDTO, token?: string): Promise<UserConNombre> {
    return fetchApi<UserConNombre>('/api/users', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    });
  },

  updateUser(
    id: string,
    data: UpdateUserDTO,
    token?: string,
  ): Promise<UserConNombre> {
    return fetchApi<UserConNombre>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    });
  },

  cambiarPassword(
    data: CambiarPasswordDTO,
    token?: string,
  ): Promise<{ message: string }> {
    return fetchApi<{ message: string }>('/api/users/cambiar-password', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(data),
    });
  },
};
