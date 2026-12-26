import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import NewTransactionPage from '@/app/admin/finanzas/nueva/page'
import { projectService } from '@/services/project.service'
import { clientService } from '@/services/client.service'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'token' } }), signOut: jest.fn() }))
jest.mock('@/components/admin/Toast', () => ({ useToast: () => ({ success: jest.fn() }) }))
jest.mock('@/services/project.service', () => ({ projectService: { getProjectOptions: jest.fn() } }))
jest.mock('@/services/client.service', () => ({ clientService: { getClients: jest.fn() } }))

const elegir = (campo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } })
const cliente = () => screen.getByLabelText<HTMLSelectElement>(/Cliente relacionado/).value

describe('cliente al elegir el proyecto de una transacción (#310)', () => {
  beforeEach(async () => {
    ;(projectService.getProjectOptions as jest.Mock).mockResolvedValue([
      { id: 'p1', title: 'Uno', clientId: 'a' },
      { id: 'p2', title: 'Dos', clientId: null },
    ])
    ;(clientService.getClients as jest.Mock).mockResolvedValue([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }])
    render(<NewTransactionPage />)
    await waitFor(() => expect(screen.getByRole('option', { name: 'Uno' })).toBeTruthy())
  })

  it('selecciona el cliente del proyecto', () => {
    elegir(/Proyecto relacionado/, 'p1')
    expect(cliente()).toBe('a')
  })

  it('quita el que había completado si el proyecto nuevo no tiene cliente', () => {
    elegir(/Proyecto relacionado/, 'p1')
    elegir(/Proyecto relacionado/, 'p2')
    expect(cliente()).toBe('')
  })

  it('respeta el elegido a mano si el proyecto no tiene cliente', () => {
    elegir(/Cliente relacionado/, 'b')
    elegir(/Proyecto relacionado/, 'p2')
    expect(cliente()).toBe('b')
  })
})
