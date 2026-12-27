import { Suspense } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import NewTransactionPage from '@/app/admin/finanzas/nueva/page'
import EditTransactionPage from '@/app/admin/finanzas/[id]/editar/page'
import { ApiError } from '@/services/api'
import { projectService } from '@/services/project.service'
import { clientService } from '@/services/client.service'
import { transactionService } from '@/services/transactions.service'

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'token' } }), signOut: jest.fn() }))
jest.mock('@/components/admin/Toast', () => ({ useToast: () => ({ success: jest.fn() }) }))
jest.mock('@/services/project.service', () => ({ projectService: { getProjectOptions: jest.fn() } }))
jest.mock('@/services/client.service', () => ({ clientService: { getClients: jest.fn() } }))
jest.mock('@/services/transactions.service', () => ({
  transactionService: { createTransaction: jest.fn(), getTransactionById: jest.fn(), updateTransaction: jest.fn() },
}))

const elegir = (campo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } })
const cliente = () => screen.getByLabelText<HTMLSelectElement>(/Cliente relacionado/).value

const simularOpciones = () => {
  ;(projectService.getProjectOptions as jest.Mock).mockResolvedValue([
    { id: 'p1', title: 'Uno', clientId: 'a' },
    { id: 'p2', title: 'Dos', clientId: null },
    { id: 'p3', title: 'Tres', clientId: 'a' },
  ])
  ;(clientService.getClients as jest.Mock).mockResolvedValue([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }])
}
const esperarOpciones = () => waitFor(() => expect(screen.getByRole('option', { name: 'Uno' })).toBeTruthy())

const rechazar = (servicio: unknown) => {
  const message = 'El cliente no coincide con el del proyecto'
  ;(servicio as jest.Mock).mockRejectedValue(
    new ApiError(message, 400, 'CLIENT_PROJECT_MISMATCH', [{ field: 'clientId', message }]),
  )
}

// Guarda con un cliente ajeno, el backend lo rechaza y se elige otro proyecto.
const corregirTrasElRechazo = async () => {
  elegir(/Proyecto relacionado/, 'p1')
  elegir(/Cliente relacionado/, 'b')
  fireEvent.submit(screen.getByLabelText(/Cliente relacionado/).closest('form')!)
  const campo = screen.getByLabelText(/Cliente relacionado/)
  await waitFor(() => expect(campo.getAttribute('aria-invalid')).toBe('true'))
  elegir(/Proyecto relacionado/, 'p3')
  expect(cliente()).toBe('a')
  expect(campo.getAttribute('aria-invalid')).toBeNull()
}

describe('cliente al elegir el proyecto de una transacción (#310)', () => {
  beforeEach(async () => {
    simularOpciones()
    render(<NewTransactionPage />)
    await esperarOpciones()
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

  it('conserva el elegido a mano aunque coincida con el del proyecto', () => {
    elegir(/Cliente relacionado/, 'a')
    elegir(/Proyecto relacionado/, 'p1')
    elegir(/Proyecto relacionado/, 'p2')
    expect(cliente()).toBe('a')
  })

  it('quita el error del cliente al corregirlo desde el proyecto', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    rechazar(transactionService.createTransaction)
    await corregirTrasElRechazo()
  })
})

describe('cliente al cambiar el proyecto de una transacción existente (#310)', () => {
  const abrir = async (clientId: string) => {
    simularOpciones()
    ;(transactionService.getTransactionById as jest.Mock).mockResolvedValue({
      id: 't1', type: 'INCOME', amount: 100, description: 'Pago', date: '2026-01-15', category: null,
      projectId: 'p1', clientId,
    })
    await act(async () => {
      render(
        <Suspense>
          <EditTransactionPage params={Promise.resolve({ id: 't1' })} />
        </Suspense>,
      )
    })
    await esperarOpciones()
  }

  it.each([['p2'], ['']])('quita el que venía del proyecto anterior al pasar a «%s»', async (proyecto) => {
    await abrir('a')
    elegir(/Proyecto relacionado/, proyecto)
    expect(cliente()).toBe('')
  })

  it('respeta un cliente guardado distinto del de su proyecto', async () => {
    await abrir('b')
    elegir(/Proyecto relacionado/, 'p2')
    expect(cliente()).toBe('b')
  })

  it('quita el error del cliente al corregirlo desde el proyecto', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    await abrir('a')
    rechazar(transactionService.updateTransaction)
    await corregirTrasElRechazo()
  })
})
