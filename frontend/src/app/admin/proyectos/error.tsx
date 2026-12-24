'use client'

import { ErrorDeSeccion } from '@/components/admin/ErrorDeSeccion'

export default function ProjectsError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorDeSeccion seccion="proyectos" {...props} />
}
