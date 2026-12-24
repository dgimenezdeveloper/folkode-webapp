'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Trash2 } from 'lucide-react'
import { clientService } from '@/services/client.service'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'

interface DeleteClientButtonProps {
  clientId: string
  clientName: string
}

export default function DeleteClientButton({
  clientId,
  clientName,
}: DeleteClientButtonProps) {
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
      await clientService.deleteClient(clientId, token)
      success('Cliente eliminado correctamente')
      setIsOpen(false)
      router.refresh()
    } catch (error) {
      console.error('Error deleting client:', error)
      const msg =
        error instanceof Error ? error.message : 'Error al eliminar el cliente'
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
        className="p-2 text-text-secondary hover:text-status-error hover:bg-status-error/10 rounded-sm transition-colors cursor-pointer"
        title="Eliminar"
        aria-label={`Eliminar cliente ${clientName}`}
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
      </button>

      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={handleDelete}
        title="Eliminar cliente"
        description={
          <>
            ¿Estás seguro de que deseas eliminar al cliente{' '}
            <strong>&quot;{clientName}&quot;</strong>? Esto no eliminará los
            proyectos asociados, pero se desvinculará la relación.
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