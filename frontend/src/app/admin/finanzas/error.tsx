'use client'

import { ErrorDeSeccion } from '@/components/admin/ErrorDeSeccion'

export default function FinancesError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorDeSeccion seccion="finanzas" {...props} />
}
