import { ApiError, ApiErrorDetail } from '@/services/api'

export function extractFormErrors(
  error: unknown,
  fallbackMessage: string
): {
  message: string
  details: ApiErrorDetail[]
  fieldErrors: Record<string, string>
} {
  if (error instanceof ApiError) {
    const details = error.details ?? []
    const fieldErrors: Record<string, string> = {}
    for (const d of details) {
      if (d.field && !fieldErrors[d.field]) {
        fieldErrors[d.field] = d.message
      }
    }
    return { message: error.message, details, fieldErrors }
  }
  return {
    message: error instanceof Error ? error.message : fallbackMessage,
    details: [],
    fieldErrors: {},
  }
}