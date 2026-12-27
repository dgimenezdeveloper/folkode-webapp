import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import CambiarEstado from '@/app/admin/mensajes/[id]/CambiarEstado'
import { ToastProvider } from '@/components/admin/Toast'
import { messageService } from '@/services/messages.service'
import { MessageStatus } from '@/lib/db/types'

const refresh = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'token' } }) }))
jest.mock('@/services/messages.service', () => ({ messageService: { updateStatus: jest.fn() } }))

const guardar = messageService.updateStatus as jest.Mock

const montar = (status: MessageStatus) =>
  render(
    <ToastProvider>
      <CambiarEstado id="m1" status={status} />
    </ToastProvider>,
  )

beforeEach(() => {
  jest.clearAllMocks()
  guardar.mockResolvedValue({})
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

describe('cambiar el estado de un mensaje (#227)', () => {
  it('no ofrece el estado actual', () => {
    montar(MessageStatus.READ)

    expect(screen.queryByRole('button', { name: 'Marcar como leído' })).toBeNull()
    for (const nombre of ['Marcar como pendiente', 'Marcar como respondido', 'Archivar']) {
      expect(screen.getByRole('button', { name: nombre })).toBeTruthy()
    }
  })

  it.each([
    ['Marcar como leído', 'READ'],
    ['Marcar como respondido', 'REPLIED'],
    ['Archivar', 'ARCHIVED'],
  ])('%s guarda, avisa y refresca', async (boton, status) => {
    montar(MessageStatus.PENDING)
    fireEvent.click(screen.getByRole('button', { name: boton }))

    expect((await screen.findByRole('status')).textContent).toContain('Estado actualizado')
    expect(guardar).toHaveBeenCalledWith('m1', status, 'token')
    expect(refresh).toHaveBeenCalled()
  })

  it('si falla avisa el error y deja reintentar', async () => {
    guardar.mockRejectedValueOnce(new Error('No se pudo actualizar'))
    montar(MessageStatus.PENDING)
    fireEvent.click(screen.getByRole('button', { name: 'Archivar' }))

    expect((await screen.findByRole('alert')).textContent).toContain('No se pudo actualizar')
    expect(refresh).not.toHaveBeenCalled()
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Archivar' }) as HTMLButtonElement).disabled).toBe(false),
    )
  })

  it('mientras guarda marca el grupo como ocupado y lo dice en pantalla', async () => {
    let terminar: (valor: unknown) => void = () => {}
    guardar.mockReturnValueOnce(new Promise((resolve) => { terminar = resolve }))
    montar(MessageStatus.PENDING)
    const grupo = screen.getByRole('group', { name: 'Cambiar estado' })
    fireEvent.click(screen.getByRole('button', { name: 'Archivar' }))

    expect(grupo.getAttribute('aria-busy')).toBe('true')
    expect(grupo.textContent).toContain('Guardando…')

    terminar({})
    await waitFor(() => expect(grupo.getAttribute('aria-busy')).toBe('false'))
    expect(grupo.textContent).not.toContain('Guardando…')
  })

  it('el foco no se pierde cuando desaparece el botón usado', async () => {
    const { rerender } = montar(MessageStatus.PENDING)
    const boton = screen.getByRole('button', { name: 'Archivar' })
    boton.focus()
    fireEvent.click(boton)
    await screen.findByRole('status')

    rerender(
      <ToastProvider>
        <CambiarEstado id="m1" status={MessageStatus.ARCHIVED} />
      </ToastProvider>,
    )

    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Cambiar estado' }))
  })
})
