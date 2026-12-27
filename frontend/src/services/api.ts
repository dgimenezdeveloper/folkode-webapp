import { cerrarSesionVencida } from '@/lib/auth/cerrarSesionVencida'

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export interface ApiErrorDetail {
  field: string
  message: string
}

export class ApiError extends Error {
  status: number
  code?: string
  details?: ApiErrorDetail[]

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: ApiErrorDetail[]
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/**
 * Función genérica para hacer fetch con manejo de errores y Content-Type automático.
 * Por defecto asume que enviamos JSON, a menos que sea FormData.
 */
export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}${endpoint}`

  const headers = new Headers(options.headers || {})

  // Si el body NO es FormData, enviamos Application/JSON
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
    if (typeof options.body !== 'string') {
      options.body = JSON.stringify(options.body)
    }
  }

  const config: RequestInit = {
    ...options,
    headers,
  }

  const response = await fetch(url, config)

  if (response.status === 204) {
    return {} as T
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Un 401 con token significa que la sesión ya no sirve.
    if (response.status === 401 && headers.has('Authorization') && typeof window !== 'undefined') {
      void cerrarSesionVencida()
    }
    const message =
      data?.error || data?.message || `Error HTTP ${response.status}`
    const details = Array.isArray(data?.details) ? data.details : undefined
    throw new ApiError(message, response.status, data?.code, details)
  }

  return data as T
}