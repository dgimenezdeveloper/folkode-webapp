import { readdirSync, readFileSync, statSync } from 'fs'
import path from 'path'
import { createRef, Suspense } from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { ApiError } from '@/services/api'
import { extractFormErrors } from '@/lib/form-errors'
import { FormErrorAlert } from '@/components/admin/FormErrors'
import NewClientPage from '@/app/admin/clientes/nuevo/page'
import NewTransactionPage from '@/app/admin/finanzas/nueva/page'
import EditProjectPage from '@/app/admin/proyectos/[id]/editar/page'
import { clientService } from '@/services/client.service'
import { transactionService } from '@/services/transactions.service'
import { projectService } from '@/services/project.service'

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: { accessToken: 'token-de-prueba' } }),
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))
jest.mock('@/services/client.service', () => ({
  clientService: { createClient: jest.fn(), getClients: jest.fn().mockResolvedValue([]) },
}))
jest.mock('@/services/transactions.service', () => ({
  transactionService: { createTransaction: jest.fn() },
}))
jest.mock('@/services/project.service', () => ({
  projectService: { getProjects: jest.fn(), getProjectOptions: jest.fn(), getProject: jest.fn(), updateProject: jest.fn() },
}))

const errorDeValidacion = (field: string, message: string) =>
  new ApiError('Error de validación', 400, 'VALIDATION_ERROR', [{ field, message }])

describe('errores de los formularios del admin (#217)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    window.alert = jest.fn()
    ;(projectService.getProjects as jest.Mock).mockResolvedValue([])
    ;(projectService.getProjectOptions as jest.Mock).mockResolvedValue([])
    ;(clientService.getClients as jest.Mock).mockResolvedValue([])
  })

  it('extractFormErrors arma los errores por campo a partir de details', () => {
    const resultado = extractFormErrors(errorDeValidacion('email', 'Email inválido'), 'Error')
    expect(resultado.message).toBe('Error de validación')
    expect(resultado.fieldErrors).toEqual({ email: 'Email inválido' })
  })

  it('extractFormErrors usa el mensaje de respaldo si el error no es un Error', () => {
    expect(extractFormErrors('falló', 'Error al guardar').message).toBe('Error al guardar')
  })

  it('FormErrorAlert muestra el mensaje y el detalle como alerta', () => {
    render(<FormErrorAlert message="Error de validación" details={[{ field: 'name', message: 'El nombre es obligatorio' }]} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Error de validación')
    expect(screen.getByRole('alert')).toHaveTextContent('El nombre es obligatorio')
  })

  it('FormErrorAlert no muestra nada sin mensaje', () => {
    const { container } = render(<FormErrorAlert message={null} details={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('el alta de cliente muestra el error real y el error del campo, sin alert()', async () => {
    ;(clientService.createClient as jest.Mock).mockRejectedValue(errorDeValidacion('email', 'Email inválido'))
    render(<NewClientPage />)
    fireEvent.change(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana' } })
    fireEvent.submit(screen.getByRole('button', { name: /crear cliente/i }).closest('form')!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Error de validación')
    const email = screen.getByLabelText(/correo electrónico/i)
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Email inválido')
    expect(window.alert).not.toHaveBeenCalled()
  })

  it('el alta de transacción muestra el error real y el error del campo, sin alert()', async () => {
    ;(transactionService.createTransaction as jest.Mock).mockRejectedValue(
      errorDeValidacion('amount', 'El monto debe ser mayor a 0'),
    )
    render(<NewTransactionPage />)
    await waitFor(() => expect(projectService.getProjectOptions).toHaveBeenCalled())
    fireEvent.submit(screen.getByLabelText(/monto/i).closest('form')!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Error de validación')
    expect(screen.getByLabelText(/monto/i)).toHaveAccessibleDescription('El monto debe ser mayor a 0')
    expect(window.alert).not.toHaveBeenCalled()
  })

  it('la edición de proyecto muestra el error real y el error del campo', async () => {
    ;(projectService.getProject as jest.Mock).mockResolvedValue({
      id: 'p1', title: 'Proyecto', slug: 'proyecto', description: 'Descripción', shortDesc: null,
      category: 'WEB', status: 'COMPLETED', featured: false, demoUrl: null, liveUrl: null,
      githubUrl: null, clientId: null, technologies: [], images: [], sections: [],
    })
    ;(projectService.updateProject as jest.Mock).mockRejectedValue(errorDeValidacion('slug', 'El slug ya existe'))
    await act(async () => {
      render(
        <Suspense fallback={null}>
          <EditProjectPage params={Promise.resolve({ id: 'p1' })} />
        </Suspense>,
      )
    })
    const slug = await screen.findByLabelText(/slug/i)
    fireEvent.submit(slug.closest('form')!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Error de validación')
    expect(slug).toHaveAttribute('aria-invalid', 'true')
    expect(slug).toHaveAccessibleDescription('El slug ya existe')
    expect(projectService.updateProject).toHaveBeenCalledTimes(1)
  })

  it('ningún formulario del admin usa alert() para los errores', () => {
    const formularios = [
      'app/admin/clientes/nuevo/page.tsx',
      'app/admin/clientes/[id]/editar/page.tsx',
      'app/admin/finanzas/nueva/page.tsx',
      'app/admin/finanzas/[id]/editar/page.tsx',
      'app/admin/proyectos/nuevo/page.tsx',
      'app/admin/proyectos/[id]/editar/page.tsx',
    ]
    for (const archivo of formularios) {
      const fuente = readFileSync(path.join(__dirname, '..', archivo), 'utf8')
      expect({ archivo, usaAlert: /\balert\(/.test(fuente) }).toEqual({ archivo, usaAlert: false })
    }
  })
})

describe('rutas del front y URL de la API (#217)', () => {
  const src = path.join(__dirname, '..')

  const archivos = (dir: string): string[] =>
    readdirSync(dir).flatMap((nombre) => {
      const ruta = path.join(dir, nombre)
      return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta]
    })

  it('en src/app/api solo queda la ruta de NextAuth', () => {
    const rutas = archivos(path.join(src, 'app/api')).map((r) => path.relative(src, r))
    expect(rutas).toEqual([path.join('app/api/auth/[...nextauth]/route.ts')])
  })

  it('no quedan URLs de API con puertos viejos', () => {
    const conPuertoViejo = archivos(src)
      .filter((r) => /\.(ts|tsx)$/.test(r) && !r.includes('__tests__'))
      .filter((r) => /localhost:(3001|5000)/.test(readFileSync(r, 'utf8')))
    expect(conPuertoViejo).toEqual([])
  })

  it('el formulario de contacto no apunta a una ruta del front', () => {
    const fuente = readFileSync(path.join(src, 'components/sections/Contact.tsx'), 'utf8')
    expect(fuente).not.toMatch(/fetch\(['"`]\/api\//)
  })
})

describe('FormErrorAlert y el foco (#232)', () => {
  it('entrega la referencia del aviso al formulario para que pueda enfocarlo', () => {
    const ref = createRef<HTMLDivElement>()
    render(<FormErrorAlert ref={ref} message="Error de validación" details={[]} />)

    expect(ref.current).toBe(screen.getByRole('alert'))
  })
})

describe('Foco del aviso de error (#220)', () => {
  it('enfoca el aviso al aparecer y otra vez cuando el mismo error se repite', () => {
    const { rerender } = render(<FormErrorAlert message="Email inválido" details={[]} />)
    expect(screen.getByRole('alert')).toHaveFocus()

    rerender(<FormErrorAlert message={null} details={[]} />)
    rerender(<FormErrorAlert message="Email inválido" details={[]} />)
    expect(screen.getByRole('alert')).toHaveFocus()
  })

  it('enfoca el aviso aunque reciba una referencia de tipo función', () => {
    let nodo: HTMLDivElement | null = null
    render(<FormErrorAlert ref={(elemento) => { nodo = elemento }} message="Email inválido" details={[]} />)

    expect(screen.getByRole('alert')).toHaveFocus()
    expect(nodo).toBe(screen.getByRole('alert'))
  })
})
