'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useToast } from '@/components/admin/Toast'
import { getAccessToken } from '@/lib/auth/getAccessToken'
import { MessageStatus } from '@/lib/db/types'
import { messageService } from '@/services/messages.service'

const ACCIONES: { status: MessageStatus; texto: string }[] = [
  { status: MessageStatus.PENDING, texto: 'Marcar como pendiente' },
  { status: MessageStatus.READ, texto: 'Marcar como leído' },
  { status: MessageStatus.REPLIED, texto: 'Marcar como respondido' },
  { status: MessageStatus.ARCHIVED, texto: 'Archivar' },
]

export default function CambiarEstado({ id, status }: { id: string; status: MessageStatus }) {
  const router = useRouter()
  const { data: session } = useSession()
  const { success, error: avisarError } = useToast()
  const [guardando, setGuardando] = useState(false)
  const grupo = useRef<HTMLDivElement>(null)

  const cambiar = async (nuevo: MessageStatus) => {
    // El botón usado se deshabilita y después desaparece: el foco pasa al grupo para no perderse.
    grupo.current?.focus()
    setGuardando(true)
    try {
      const token = getAccessToken(session)
      if (!token) throw new Error('No autorizado')
      await messageService.updateStatus(id, nuevo, token)
      success('Estado actualizado')
      router.refresh()
    } catch (error) {
      console.error('Error updating message:', error)
      avisarError(error instanceof Error ? error.message : 'Error al actualizar el mensaje')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div
      ref={grupo}
      role="group"
      aria-label="Cambiar estado"
      aria-busy={guardando}
      tabIndex={-1}
      className="mt-4 flex flex-wrap gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-brand-moss"
    >
      {ACCIONES.filter((accion) => accion.status !== status).map((accion) => (
        <button
          key={accion.status}
          type="button"
          disabled={guardando}
          onClick={() => cambiar(accion.status)}
          className="btn btn-outline text-sm px-4 py-2 cursor-pointer disabled:opacity-50"
        >
          {accion.texto}
        </button>
      ))}
      {guardando && <span className="self-center text-sm text-text-secondary">Guardando…</span>}
    </div>
  )
}
