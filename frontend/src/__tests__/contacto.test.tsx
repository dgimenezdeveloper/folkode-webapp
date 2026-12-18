import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Contact from '@/components/sections/Contact'
import { contactService } from '@/services/contact.service'
import { ApiError } from '@/services/api'

jest.mock('@/services/contact.service', () => ({
  contactService: { sendMessage: jest.fn() },
}))

const enviar = jest.mocked(contactService.sendMessage)

const completar = () => {
  fireEvent.input(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana Pérez' } })
  fireEvent.input(screen.getByLabelText(/correo electrónico/i), { target: { value: 'ana@ejemplo.com' } })
  fireEvent.input(screen.getByLabelText(/teléfono/i), { target: { value: '+54 11 1234-5678' } })
  fireEvent.input(screen.getByLabelText(/empresa/i), { target: { value: 'Acme' } })
  fireEvent.input(screen.getByLabelText(/mensaje/i), { target: { value: 'Necesito un sitio para mi empresa.' } })
  fireEvent.click(screen.getByRole('button', { name: /enviar consulta/i }))
}

describe('formulario de contacto (#213)', () => {
  beforeEach(() => enviar.mockReset())

  it('envía teléfono y empresa al backend y avisa el éxito', async () => {
    enviar.mockResolvedValue(undefined)
    render(<Contact />)
    completar()

    expect(await screen.findByText(/mensaje enviado correctamente/i)).toBeInTheDocument()
    expect(enviar).toHaveBeenCalledWith({
      name: 'Ana Pérez',
      email: 'ana@ejemplo.com',
      phone: '+54 11 1234-5678',
      company: 'Acme',
      message: 'Necesito un sitio para mi empresa.',
      website: '',
    })
  })

  it('muestra el error real del backend y conserva lo escrito', async () => {
    enviar.mockRejectedValue(new ApiError('Enviaste demasiados mensajes. Probá de nuevo en un minuto.', 429, 'RATE_LIMIT'))
    render(<Contact />)
    completar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Enviaste demasiados mensajes')
    expect(screen.getByLabelText(/mensaje/i)).toHaveValue('Necesito un sitio para mi empresa.')
    expect(screen.queryByText(/mensaje enviado correctamente/i)).not.toBeInTheDocument()
  })

  it('si falla la red, avisa con el correo de contacto', async () => {
    enviar.mockRejectedValue(new TypeError('Failed to fetch'))
    render(<Contact />)
    completar()

    expect(await screen.findByRole('alert')).toHaveTextContent('contactofolkode@gmail.com')
  })

  it('muestra junto al campo los errores de validación del backend', async () => {
    enviar.mockRejectedValue(
      new ApiError('Error de validación', 400, 'VALIDATION_ERROR', [
        { field: 'email', message: 'Ingresá un correo electrónico válido' },
      ]),
    )
    render(<Contact />)
    completar()

    await waitFor(() =>
      expect(screen.getByLabelText(/correo electrónico/i)).toHaveAccessibleDescription(
        'Ingresá un correo electrónico válido',
      ),
    )
  })

  it('el campo trampa no se ve ni se alcanza con el teclado', () => {
    const { container } = render(<Contact />)
    const trampa = container.querySelector('input[name="website"]')
    expect(trampa).toHaveAttribute('tabindex', '-1')
    expect(trampa?.closest('[aria-hidden="true"]')).not.toBeNull()
  })
})
