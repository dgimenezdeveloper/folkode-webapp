export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: ApiErrorDetail[];

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Función genérica para hacer fetch con manejo de errores y Content-Type automático.
 * Por defecto asume que enviamos JSON, a menos que sea FormData.
 *
 * Los errores del backend llegan como { error, code, status, details? }:
 * se lanza un ApiError con el mensaje de `error` (o `message`, por compatibilidad).
 */
export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_URL}${endpoint}`;

  const headers = new Headers(options.headers || {});

  // Si el body NO es FormData, enviamos Application/JSON
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    if (typeof options.body !== 'string') {
      options.body = JSON.stringify(options.body);
    }
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  const response = await fetch(url, config);

  // Manejo de códigos 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  // Si la respuesta no es JSON (ej. una página de error de un proxy), data queda en null
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.error || data?.message || `Error status: ${response.status}`;
    const details = Array.isArray(data?.details) ? data.details : undefined;
    throw new ApiError(message, response.status, data?.code, details);
  }

  return data as T;
}
