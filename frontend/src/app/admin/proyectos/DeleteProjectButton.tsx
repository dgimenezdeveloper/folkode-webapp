'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { FiTrash2, FiAlertTriangle, FiX, FiLoader } from 'react-icons/fi'
import { projectService } from '@/services/project.service'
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

  const [isOpen, setIsOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleDelete = async () => {
    setIsDeleting(true)
    setErrorMessage(null)
    try {
      await projectService.deleteProject(projectId, token)
      setIsOpen(false)
      if (redirectTo) {
        router.push(redirectTo)
      }
      router.refresh()
    } catch (error) {
      console.error('Error deleting project:', error)
      setErrorMessage(
        error instanceof Error ? error.message : 'Error al eliminar el proyecto'
      )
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
        className={`p-2 hover:text-red-600 cursor-pointer hover:bg-red-500/30 ${styles || 'text-gray-500 text-sm'} flex gap-2 items-center rounded-lg transition-colors`}
        title="Eliminar"
        aria-label={`Eliminar proyecto ${projectTitle}`}
      >
        <FiTrash2 className="w-4 h-4" aria-hidden="true" />
        {text && <p className="w-fit text-[inherit] m-0">{text}</p>}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsOpen(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              aria-label="Cerrar diálogo"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-red-100 rounded-full">
                <FiAlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Eliminar proyecto</h3>
                <p className="text-gray-500 text-sm">Esta acción no se puede deshacer</p>
              </div>
            </div>

            <p className="text-gray-700 mb-6">
              ¿Estás seguro de que deseas eliminar el proyecto <strong>&quot;{projectTitle}&quot;</strong>?
              Se eliminarán todas las imágenes y secciones asociadas.
            </p>

            {errorMessage && (
              <p role="alert" className="mb-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {errorMessage}
              </p>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:bg-red-400 transition-colors font-medium flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  <>
                    <FiTrash2 className="w-4 h-4" />
                    Eliminar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
