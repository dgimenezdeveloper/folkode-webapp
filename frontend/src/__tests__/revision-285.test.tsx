// Hallazgos de la revisión del PR #285 (#217): alta de proyecto, borrados y FormErrors.
import { readFileSync } from 'fs'
import path from 'path'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ApiError } from '@/services/api'
import NewProjectPage from '@/app/admin/proyectos/nuevo/page'
import NewClientPage from '@/app/admin/clientes/nuevo/page'
import DeleteProjectButton from '@/app/admin/proyectos/DeleteProjectButton'
import DeleteClientButton from '@/app/admin/clientes/DeleteClientButton'
import DeleteTransactionButton from '@/app/admin/finanzas/DeleteTransactionButton'
import { clientService } from '@/services/client.service'
import { projectService } from '@/services/project.service'
import { transactionService } from '@/services/transactions.service'

const push = jest.fn()
const refresh = jest.fn()

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { accessToken: 'token-de-prueba' } }),
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}))
jest.mock('@/services/client.service', () => ({
  clientService: {
    createClient: jest.fn(),
    getClients: jest.fn().mockResolvedValue([]),
    deleteClient: jest.fn(),
  },
}))
jest.mock('@/services/project.service', () => ({
  projectService: { createProject: jest.fn(), deleteProject: jest.fn() },
}))
jest.mock('@/services/transactions.service', () => ({
  transactionService: { deleteTransaction: jest.fn() },
}))

const errorDeValidacion = (...detalles: { field: string; message: string }[]) =>
  new ApiError('Error de validación', 400, 'VALIDATION_ERROR', detalles)

const fuente = (ruta: string) => readFileSync(path.join(__dirname, '..', ruta), 'utf8')

const campo = (id: string) => document.getElementById(id) as HTMLElement

function completarProyecto() {
  fireEvent.change(campo('title'), { target: { value: 'Proyecto' } })
  fireEvent.change(campo('slug'), { target: { value: 'proyecto' } })
  fireEvent.change(campo('description'), { target: { value: 'Descripción larga' } })
  fireEvent.change(campo('category'), { target: { value: 'WEB' } })
  fireEvent.change(campo('status'), { target: { value: 'COMPLETED' } })
}

const botonCrear = () => screen.getByRole('button', { name: /crear proyecto/i })

describe('alta de proyecto: errores del backend [RV285-I1]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(clientService.getClients as jest.Mock).mockResolvedValue([])
  })

  it('un error en technologies se muestra junto al control y no bloquea el reenvío', async () => {
    ;(projectService.createProject as jest.Mock).mockRejectedValue(
      errorDeValidacion({ field: 'technologies', message: 'Tecnologías inválidas' }),
    )
    render(<NewProjectPage />)
    completarProyecto()
    fireEvent.submit(botonCrear().closest('form')!)

    await waitFor(() => expect(projectService.createProject).toHaveBeenCalledTimes(1))
    expect(await screen.findAllByText('Tecnologías inválidas')).not.toHaveLength(0)
    expect(botonCrear()).toBeEnabled()
  })

  it('el error de una imagen se muestra en el campo que corresponde aunque haya URLs vacías antes', async () => {
    // El front descarta las URLs vacías: la 2ª entrada viaja como images.0 y el backend la reporta así.
    ;(projectService.createProject as jest.Mock).mockRejectedValue(
      errorDeValidacion({ field: 'images.0.url', message: 'URL de imagen inválida' }),
    )
    render(<NewProjectPage />)
    completarProyecto()
    fireEvent.click(screen.getByRole('button', { name: /agregar otra imagen/i }))
    const imagenes = screen.getAllByPlaceholderText(/imagen\.jpg/i)
    fireEvent.change(imagenes[1], { target: { value: 'esto-no-es-una-url' } })
    fireEvent.submit(botonCrear().closest('form')!)

    await waitFor(() => expect(projectService.createProject).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getAllByPlaceholderText(/imagen\.jpg/i)[1]).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.getAllByPlaceholderText(/imagen\.jpg/i)[0]).toHaveAttribute('aria-invalid', 'false')
    expect(botonCrear()).toBeEnabled()

    fireEvent.change(screen.getAllByPlaceholderText(/imagen\.jpg/i)[1], { target: { value: 'https://ejemplo.com/a.jpg' } })
    expect(screen.getAllByPlaceholderText(/imagen\.jpg/i)[1]).toHaveAttribute('aria-invalid', 'false')
  })

  it('acepta URLs con localhost, como el backend [RV285-M4]', () => {
    render(<NewProjectPage />)
    fireEvent.change(campo('liveUrl'), {
      target: { value: 'http://localhost:3000' },
    })
    expect(screen.queryByText('Debe ser una URL válida')).not.toBeInTheDocument()
    expect(botonCrear()).toBeEnabled()
  })
})

describe('borrado de proyecto [RV285-I2]', () => {
  beforeEach(() => jest.clearAllMocks())

  const abrir = () => {
    fireEvent.click(screen.getByRole('button', { name: /eliminar proyecto/i }))
  }
  const confirmar = () => fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))

  it('borra con el token de la sesión y refresca', async () => {
    ;(projectService.deleteProject as jest.Mock).mockResolvedValue(undefined)
    render(<DeleteProjectButton projectId="p1" projectTitle="Mi proyecto" />)
    abrir()
    confirmar()

    await waitFor(() => expect(projectService.deleteProject).toHaveBeenCalledWith('p1', 'token-de-prueba'))
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  })

  it('con redirectTo vuelve a la lista [RV285-M1]', async () => {
    ;(projectService.deleteProject as jest.Mock).mockResolvedValue(undefined)
    render(<DeleteProjectButton projectId="p1" projectTitle="Mi proyecto" redirectTo="/admin/proyectos" />)
    abrir()
    confirmar()

    await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/proyectos'))
  })

  it('la vista de detalle pasa redirectTo para no refrescar un proyecto ya borrado [RV285-M1]', () => {
    expect(fuente('app/admin/proyectos/[id]/page.tsx')).toMatch(
      /<DeleteProjectButton[^>]*redirectTo=["'{]+\/admin\/proyectos/s,
    )
  })

  it('si el backend falla, muestra el error real como alerta y no refresca', async () => {
    ;(projectService.deleteProject as jest.Mock).mockRejectedValue(new ApiError('Proyecto no encontrado', 404, 'NOT_FOUND'))
    render(<DeleteProjectButton projectId="p1" projectTitle="Mi proyecto" />)
    abrir()
    confirmar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Proyecto no encontrado')
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('borrado de clientes y transacciones sin alert() [RV285-M2]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.alert = jest.fn()
  })

  it('el cliente muestra el error en un aviso accesible', async () => {
    ;(clientService.deleteClient as jest.Mock).mockRejectedValue(new ApiError('El cliente tiene proyectos', 409, 'CONFLICT'))
    render(<DeleteClientButton clientId="c1" clientName="Ana" />)
    fireEvent.click(screen.getByRole('button', { name: /eliminar cliente ana/i }))
    fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El cliente tiene proyectos')
    expect(window.alert).not.toHaveBeenCalled()
  })

  it('la transacción muestra el error en un aviso accesible', async () => {
    ;(transactionService.deleteTransaction as jest.Mock).mockRejectedValue(new ApiError('Transacción no encontrada', 404, 'NOT_FOUND'))
    render(<DeleteTransactionButton transactionId="t1" transactionDescription="Pago" />)
    fireEvent.click(screen.getByRole('button', { name: /eliminar transacción pago/i }))
    fireEvent.click(screen.getByRole('button', { name: /^eliminar$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Transacción no encontrada')
    expect(window.alert).not.toHaveBeenCalled()
  })
})

describe('FormErrors [RV285-M5] y limpieza [RV285-M3]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(clientService.getClients as jest.Mock).mockResolvedValue([])
  })

  it('el error de un campo desaparece al editarlo', async () => {
    ;(clientService.createClient as jest.Mock).mockRejectedValue(
      errorDeValidacion({ field: 'email', message: 'Email inválido' }),
    )
    render(<NewClientPage />)
    fireEvent.change(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana' } })
    fireEvent.submit(screen.getByRole('button', { name: /crear cliente/i }).closest('form')!)

    const email = await screen.findByLabelText(/correo electrónico/i)
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))

    fireEvent.input(email, { target: { value: 'ana@ejemplo.com' } })
    expect(email).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByText('Email inválido', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('no queda el comentario de depuración en el alta de clientes', () => {
    expect(fuente('app/admin/clientes/nuevo/page.tsx')).not.toMatch(/NO QUIERE COOPERAR/)
  })
})
