'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Trash2 } from 'lucide-react'
import { transactionService } from '@/services/transactions.service'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'

interface DeleteTransactionButtonProps {
  transactionId: string
  transactionDescription: string
}

export default function DeleteTransactionButton({
  transactionId,
  transactionDescription,
}: DeleteTransactionButtonProps) {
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
      if (!token) throw new Error('No autorizado')

      await transactionService.deleteTransaction(transactionId, token)
      success('Transacción eliminada correctamente')
      setIsOpen(false)
      router.refresh()
    } catch (error) {
      console.error('Error deleting transaction:', error)
      const msg =
        error instanceof Error
          ? error.message
          : 'Error al eliminar la transacción'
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
        aria-label={`Eliminar transacción ${transactionDescription}`}
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
      </button>

      <ConfirmDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={handleDelete}
        title="Eliminar transacción"
        description={
          <>
            ¿Estás seguro de que deseas eliminar la transacción{' '}
            <strong>&quot;{transactionDescription}&quot;</strong>?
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