'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Trash2 } from 'lucide-react'
import { projectService } from '@/services/project.service'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'

interface DeleteProjectButtonProps {
  projectId: string
  projectTitle: string
  text?: string
  styles?: string
  redirectTo?: string
}

export default function DeleteProjectButton({
  projectId,
  projectTitle,
  text,
  styles,
  redirectTo,
}: DeleteProjectButtonProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const token = getAccessToken(session)
  const { success, error: toastError } = useToast()

  const [isOpen, setIsOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleDelete = async () => {
    setIsDeleting(true)
    setErrorMessage(null)
    try {
      await projectService.deleteProject(projectId, token)
      success('Proyecto eliminado correctamente')
      setIsOpen(false)
      if (redirectTo) {
        router.push(redirectTo)
      }
      router.refresh()
    } catch (error) {
      console.error('Error deleting project:', error)
      const msg =
        error instanceof Error ? error.message : 'Error al eliminar el proyecto'
      setErrorMessage(msg)
      toastError(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <button
        onClick={() => {
          setErrorMessage(null)
          setIsOpen(true)
        }}
        className={`p-2 hover:text-status-error cursor-pointer hover:bg-status-error/10 ${styles || 'text-text-secondary text-sm'} flex gap-2 items-center rounded-sm transition-colors`}
        title="Eliminar"
        aria-label={`Eliminar proyecto ${projectTitle}`}
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        {text && <span className="text-inherit m-0">{text}</span>}
      </button>

      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={handleDelete}
        title="Eliminar proyecto"
        description={
          <>
            ¿Estás seguro de que deseas eliminar el proyecto{' '}
            <strong>&quot;{projectTitle}&quot;</strong>? Se eliminarán todas las
            imágenes y secciones asociadas.
          </>
        }
        confirmText="Eliminar"
        cancelText="Cancelar"
        isLoading={isDeleting}
        error={errorMessage}
      />
    </>
  )
}
