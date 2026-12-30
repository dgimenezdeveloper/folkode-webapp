import { Suspense } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@/services/api'
import { clientService } from '@/services/client.service'
import NewClientPage from '@/app/admin/clientes/nuevo/page'
import EditClientPage from '@/app/admin/clientes/[id]/editar/page'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { accessToken: 'token-de-prueba' } }),
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))
jest.mock('@/services/client.service', () => ({
  clientService: { createClient: jest.fn(), getClientById: jest.fn(), updateClient: jest.fn() },
}))

const nombre = () => screen.getByLabelText(/^nombre/i)
const apellido = () => screen.getByLabelText(/^apellido/i)
const enviar = (boton: RegExp) =>
  fireEvent.submit(screen.getByRole('button', { name: boton }).closest('form')!)

async function renderizarEdicion() {
  await act(async () => {
    render(
      <Suspense>
        <EditClientPage params={Promise.resolve({ id: 'c1' })} />
      </Suspense>,
    )
  })
}

describe('nombre y apellido del cliente (#334)', () => {
  beforeEach(() => jest.clearAllMocks())

  it('el alta pide los dos por separado, obligatorios, y los manda así', async () => {
    ;(clientService.createClient as jest.Mock).mockResolvedValue({ id: 'c1' })
    render(<NewClientPage />)
    expect(nombre()).toBeRequired()
    expect(apellido()).toBeRequired()

    fireEvent.change(nombre(), { target: { value: 'Juana' } })
    fireEvent.change(apellido(), { target: { value: 'De la Fuente' } })
    enviar(/crear cliente/i)

    await waitFor(() => expect(clientService.createClient).toHaveBeenCalled())
    const [datos] = (clientService.createClient as jest.Mock).mock.calls[0]
    expect(datos).toMatchObject({ firstName: 'Juana', lastName: 'De la Fuente' })
    expect(datos).not.toHaveProperty('name')
  })

  it('muestra el error en el campo que falta', async () => {
    ;(clientService.createClient as jest.Mock).mockRejectedValue(
      new ApiError('Error de validación', 400, 'VALIDATION_ERROR', [
        { field: 'lastName', message: 'El apellido es requerido' },
      ]),
    )
    render(<NewClientPage />)
    enviar(/crear cliente/i)

    await screen.findByRole('alert')
    expect(apellido()).toHaveAccessibleDescription('El apellido es requerido')
    expect(nombre()).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('la edición carga cada campo y pide el apellido si quedó vacío', async () => {
    ;(clientService.getClientById as jest.Mock).mockResolvedValue({
      id: 'c1', firstName: 'Cher', lastName: '', name: 'Cher', email: null, phone: null,
      company: null, website: null, avatar: null, notes: null,
    })
    ;(clientService.updateClient as jest.Mock).mockResolvedValue({})
    await renderizarEdicion()

    expect(await screen.findByDisplayValue('Cher')).toBe(nombre())
    expect(apellido()).toBeRequired()
    expect(apellido()).toHaveValue('')

    fireEvent.change(apellido(), { target: { value: 'Sarkisian' } })
    enviar(/guardar cambios/i)

    await waitFor(() => expect(clientService.updateClient).toHaveBeenCalled())
    const [, datos] = (clientService.updateClient as jest.Mock).mock.calls[0]
    expect(datos).toMatchObject({ firstName: 'Cher', lastName: 'Sarkisian' })
  })
})
