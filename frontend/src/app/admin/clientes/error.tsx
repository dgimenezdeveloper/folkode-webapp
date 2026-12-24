'use client'

import { ErrorDeSeccion } from '@/components/admin/ErrorDeSeccion'

export default function ClientsError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorDeSeccion seccion="clientes" {...props} />
}
