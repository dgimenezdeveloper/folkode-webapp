import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Contact from '@/components/sections/Contact'

jest.mock('motion/react', () => ({
  motion: {
    button: ({
      children,
      type,
      disabled,
      className,
      style,
    }: React.ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown>) => (
      <button type={type} disabled={disabled} className={className} style={style}>
        {children}
      </button>
    ),
    div: ({
      children,
      className,
    }: React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>) => (
      <div className={className}>{children}</div>
    ),
  },
}))

describe('Formulario de Contacto (Contact)', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    global.fetch = jest.fn()
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('muestra errores de validación cuando los campos son inválidos y no envía la petición', async () => {
    render(<Contact />)

    const nameInput = screen.getByLabelText(/nombre/i)
    const emailInput = screen.getByLabelText(/e-mail/i)
    const messageInput = screen.getByLabelText(/mensaje/i)
    const form = nameInput.closest('form') as HTMLFormElement

    fireEvent.change(nameInput, { target: { value: 'A' } })
    fireEvent.change(emailInput, { target: { value: 'correo-invalido' } })
    fireEvent.change(messageInput, { target: { value: 'Corto' } })

    fireEvent.submit(form)

    expect(
      await screen.findByText('El nombre debe tener al menos 2 caracteres')
    ).toBeInTheDocument()
    expect(screen.getByText('Ingresá un email válido')).toBeInTheDocument()
    expect(
      screen.getByText('El mensaje debe tener al menos 10 caracteres')
    ).toBeInTheDocument()
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('envía el formulario correctamente, muestra confirmación y limpia los campos', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ message: 'Mensaje enviado correctamente' }),
    })

    render(<Contact />)

    const nameInput = screen.getByLabelText(/nombre/i) as HTMLInputElement
    const emailInput = screen.getByLabelText(/e-mail/i) as HTMLInputElement
    const messageInput = screen.getByLabelText(/mensaje/i) as HTMLTextAreaElement
    const form = nameInput.closest('form') as HTMLFormElement

    fireEvent.change(nameInput, { target: { value: 'Juan Pérez' } })
    fireEvent.change(emailInput, { target: { value: 'juan@startup.com' } })
    fireEvent.change(messageInput, {
      target: { value: 'Necesitamos desarrollar un sistema de gestión web.' },
    })

    fireEvent.submit(form)

    expect(
      await screen.findByText('¡Mensaje enviado! Te contactaremos pronto.')
    ).toBeInTheDocument()

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/contact',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Juan Pérez',
          email: 'juan@startup.com',
          message: 'Necesitamos desarrollar un sistema de gestión web.',
        }),
      })
    )

    await waitFor(() => {
      expect(nameInput.value).toBe('')
      expect(emailInput.value).toBe('')
      expect(messageInput.value).toBe('')
    })
  })

  it('muestra error sin perder lo escrito cuando el servidor responde con error', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Error interno' }),
    })

    render(<Contact />)

    const nameInput = screen.getByLabelText(/nombre/i) as HTMLInputElement
    const emailInput = screen.getByLabelText(/e-mail/i) as HTMLInputElement
    const messageInput = screen.getByLabelText(/mensaje/i) as HTMLTextAreaElement
    const form = nameInput.closest('form') as HTMLFormElement

    const writtenMessage = 'Queremos cotizar una plataforma e-commerce.'
    fireEvent.change(nameInput, { target: { value: 'María Gómez' } })
    fireEvent.change(emailInput, { target: { value: 'maria@empresa.com' } })
    fireEvent.change(messageInput, { target: { value: writtenMessage } })

    fireEvent.submit(form)

    expect(
      await screen.findByText('Hubo un error. Por favor intentá de nuevo.')
    ).toBeInTheDocument()

    expect(nameInput.value).toBe('María Gómez')
    expect(emailInput.value).toBe('maria@empresa.com')
    expect(messageInput.value).toBe(writtenMessage)
  })
})