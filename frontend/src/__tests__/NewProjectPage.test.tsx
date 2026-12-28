import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import NewProjectPage from '@/app/admin/proyectos/nuevo/page'
import { clientService } from '@/services/client.service'
import { projectService } from '@/services/project.service'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: jest.fn(),
  }),
}))

jest.mock('next/link', () => {
  return function MockLink({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  }
})

jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: { accessToken: 'token-admin-test', user: { role: 'ADMIN' } },
    status: 'authenticated',
  }),
}))

jest.mock('@/services/client.service', () => ({
  clientService: {
    getClients: jest.fn(),
  },
}))

jest.mock('@/services/project.service', () => ({
  projectService: {
    createProject: jest.fn(),
  },
}))

describe('Formulario de Nuevo Proyecto (Admin)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(clientService.getClients as jest.Mock).mockResolvedValue([
      { id: 'client-1', name: 'Cliente Test S.A.' },
    ])
  })

  it('carga los clientes y autogenera el slug a partir del título', async () => {
    render(<NewProjectPage />)

    expect(
      await screen.findByRole('option', { name: 'Cliente Test S.A.' })
    ).toBeInTheDocument()
    expect(clientService.getClients).toHaveBeenCalledWith('token-admin-test')

    const titleInput = screen.getByLabelText(/título del proyecto/i) as HTMLInputElement
    const slugInput = screen.getByLabelText(/slug/i) as HTMLInputElement

    fireEvent.change(titleInput, { target: { value: 'Sistema Gestión Folkode!' } })

    expect(slugInput.value).toBe('sistema-gestion-folkode')
  })

  it('muestra errores de validación si se envía vacío y no llama a createProject', async () => {
    render(<NewProjectPage />)
    await screen.findByRole('option', { name: 'Cliente Test S.A.' })

    const form = screen
      .getByRole('button', { name: /crear proyecto/i })
      .closest('form') as HTMLFormElement
    fireEvent.submit(form)

    expect(await screen.findByText('El título es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El slug es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument()
    expect(screen.getByText('Debes seleccionar una categoría')).toBeInTheDocument()
    expect(screen.getByText('Debes seleccionar un estado')).toBeInTheDocument()
    expect(projectService.createProject).not.toHaveBeenCalled()
  })

  it('envía los datos correctamente y redirige al detalle del proyecto creado', async () => {
    ;(projectService.createProject as jest.Mock).mockResolvedValue({ id: 'proj-99' })

    render(<NewProjectPage />)
    await screen.findByRole('option', { name: 'Cliente Test S.A.' })

    fireEvent.change(screen.getByLabelText(/título del proyecto/i), {
      target: { value: 'Portal Web' },
    })
    fireEvent.change(screen.getByLabelText(/descripción completa/i), {
      target: { value: 'Plataforma web institucional completa.' },
    })
    fireEvent.change(screen.getByLabelText(/categoría/i), {
      target: { value: 'WEB' },
    })
    fireEvent.change(screen.getByLabelText(/estado/i), {
      target: { value: 'COMPLETED' },
    })
    fireEvent.change(screen.getByLabelText(/cliente/i), {
      target: { value: 'client-1' },
    })

    const form = screen
      .getByRole('button', { name: /crear proyecto/i })
      .closest('form') as HTMLFormElement
    fireEvent.submit(form)

    await waitFor(() => {
      expect(projectService.createProject).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Portal Web',
          slug: 'portal-web',
          description: 'Plataforma web institucional completa.',
          category: 'WEB',
          status: 'COMPLETED',
          clientId: 'client-1',
        }),
        'token-admin-test'
      )
      expect(mockPush).toHaveBeenCalledWith('/admin/proyectos/proj-99')
    })
  })

  it('muestra un mensaje de alerta si falla la creación del proyecto', async () => {
    ;(projectService.createProject as jest.Mock).mockRejectedValue(
      new Error('El slug ya existe')
    )

    render(<NewProjectPage />)
    await screen.findByRole('option', { name: 'Cliente Test S.A.' })

    fireEvent.change(screen.getByLabelText(/título del proyecto/i), {
      target: { value: 'Portal Duplicado' },
    })
    fireEvent.change(screen.getByLabelText(/descripción completa/i), {
      target: { value: 'Descripción válida del proyecto.' },
    })
    fireEvent.change(screen.getByLabelText(/categoría/i), {
      target: { value: 'SOFTWARE' },
    })
    fireEvent.change(screen.getByLabelText(/estado/i), {
      target: { value: 'IN_DEVELOPMENT' },
    })

    const form = screen
      .getByRole('button', { name: /crear proyecto/i })
      .closest('form') as HTMLFormElement
    fireEvent.submit(form)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('El slug ya existe')
    expect(mockPush).not.toHaveBeenCalled()
  })
})
