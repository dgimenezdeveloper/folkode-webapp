import { Suspense } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@/services/api'
import { testimonialService } from '@/services/testimonial.service'
import { teamService } from '@/services/team.service'
import TestimoniosPage from '@/app/admin/testimonios/page'
import NuevoTestimonioPage from '@/app/admin/testimonios/nuevo/page'
import EditarTestimonioPage from '@/app/admin/testimonios/[id]/editar/page'
import EquipoPage from '@/app/admin/equipo/page'
import NuevoMiembroPage from '@/app/admin/equipo/nuevo/page'
import EditarMiembroPage from '@/app/admin/equipo/[id]/editar/page'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { accessToken: 'token-de-prueba' } }),
}))
const push = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: jest.fn() }) }))
jest.mock('@/services/testimonial.service', () => ({
  testimonialService: { list: jest.fn(), get: jest.fn(), options: jest.fn(), create: jest.fn(), update: jest.fn() },
}))
jest.mock('@/services/team.service', () => ({
  teamService: { list: jest.fn(), get: jest.fn(), create: jest.fn(), update: jest.fn() },
}))

const mock = (f: unknown) => f as jest.Mock
const escribir = (etiqueta: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value } })
const enviar = (boton: RegExp) =>
  fireEvent.submit(screen.getByRole('button', { name: boton }).closest('form')!)

const miembro = {
  id: 'm1', name: 'Ada', role: 'Desarrollo', bio: null, image: null, order: 2,
  github: null, linkedin: null, twitter: null, active: true,
}

describe('testimonios y equipo en el admin (#228)', () => {
  beforeEach(() => jest.clearAllMocks())

  it('lista los testimonios y permite desactivarlos', async () => {
    mock(testimonialService.list).mockResolvedValue([
      { id: 't1', content: 'Muy bien', rating: 5, featured: false, order: 1, active: true,
        client: { id: 'c1', name: 'Ana Gómez', company: 'Acme' }, project: { id: 'p1', title: 'Web' } },
    ])
    mock(testimonialService.update).mockResolvedValue({})
    render(<TestimoniosPage />)

    expect(await screen.findByText('Muy bien')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar testimonio de Ana Gómez' })).toHaveAttribute(
      'href', '/admin/testimonios/t1/editar')

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar testimonio de Ana Gómez' }))
    await waitFor(() =>
      expect(testimonialService.update).toHaveBeenCalledWith('t1', { active: false }, 'token-de-prueba'))
    expect(await screen.findByRole('button', { name: 'Activar testimonio de Ana Gómez' })).toBeInTheDocument()
  })

  it('el listado vacío invita a crear y el error se avisa', async () => {
    mock(teamService.list).mockResolvedValueOnce([])
    const { unmount } = render(<EquipoPage />)
    expect(await screen.findByText('Todavía no hay miembros del equipo')).toBeInTheDocument()
    unmount()

    mock(teamService.list).mockRejectedValueOnce(new ApiError('x', 500))
    render(<EquipoPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar')
  })

  it('el alta de testimonio manda números y booleanos, y ofrece solo proyectos de ese cliente', async () => {
    mock(testimonialService.options).mockResolvedValue({
      clients: [{ id: 'c1', name: 'Ana', company: null }, { id: 'c2', name: 'Beto', company: 'Sur' }],
      projects: [{ id: 'p1', title: 'De Ana', clientId: 'c1' }, { id: 'p2', title: 'De Beto', clientId: 'c2' },
        { id: 'p3', title: 'Sin cliente', clientId: null }],
    })
    mock(testimonialService.create).mockResolvedValue({})
    render(<NuevoTestimonioPage />)

    await screen.findByRole('option', { name: 'Ana' })
    escribir(/^cliente/i, 'c1')
    expect(screen.queryByRole('option', { name: 'De Beto' })).not.toBeInTheDocument()
    escribir(/^proyecto/i, 'p1')
    escribir(/^testimonio/i, 'Excelente')
    escribir(/^orden/i, '3')
    enviar(/guardar/i)

    await waitFor(() => expect(testimonialService.create).toHaveBeenCalledWith(
      { clientId: 'c1', projectId: 'p1', content: 'Excelente', rating: 5, order: 3, featured: false, active: true },
      'token-de-prueba'))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/testimonios'))
  })

  it('avisa que está cargando mientras llegan los datos del formulario', () => {
    mock(testimonialService.options).mockReturnValue(new Promise(() => {}))
    render(<NuevoTestimonioPage />)

    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument()
  })

  it('no quita en silencio el proyecto que pasó a ser de otro cliente', async () => {
    mock(testimonialService.get).mockResolvedValue({
      id: 't1', content: 'Bien', rating: 5, featured: false, order: 0, active: true, clientId: 'c1', projectId: 'p2',
    })
    mock(testimonialService.options).mockResolvedValue({
      clients: [{ id: 'c1', name: 'Ana', company: null }],
      projects: [{ id: 'p2', title: 'Ahora de otro', clientId: 'c2' }],
    })
    await act(async () => {
      render(<Suspense><EditarTestimonioPage params={Promise.resolve({ id: 't1' })} /></Suspense>)
    })

    expect(await screen.findByLabelText(/^proyecto/i)).toHaveValue('p2')
  })

  it('el alta de miembro muestra el error en su campo', async () => {
    mock(teamService.create).mockRejectedValue(new ApiError('Error de validación', 400, 'VALIDATION_ERROR', [
      { field: 'github', message: 'github debe empezar con http:// o https://' },
    ]))
    render(<NuevoMiembroPage />)
    escribir(/^nombre/i, 'Ada')
    escribir(/^puesto/i, 'Dev')
    enviar(/guardar/i)

    await screen.findByRole('alert')
    expect(screen.getByLabelText(/github/i)).toHaveAccessibleDescription('github debe empezar con http:// o https://')
  })

  it('la edición carga los datos y guarda lo desmarcado como false', async () => {
    mock(teamService.get).mockResolvedValue(miembro)
    mock(teamService.update).mockResolvedValue({})
    await act(async () => {
      render(<Suspense><EditarMiembroPage params={Promise.resolve({ id: 'm1' })} /></Suspense>)
    })

    expect(await screen.findByDisplayValue('Ada')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/visible en el sitio/i))
    enviar(/guardar/i)

    await waitFor(() => expect(teamService.update).toHaveBeenCalledWith(
      'm1', expect.objectContaining({ name: 'Ada', order: 2, active: false, github: '' }), 'token-de-prueba'))
  })
})
