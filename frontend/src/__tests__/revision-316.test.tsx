// Hallazgos de la revisión del PR #316 (#240).
import React from 'react'
import { readFileSync } from 'fs'
import path from 'path'
import { act, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import EditClientPage from '@/app/admin/clientes/[id]/editar/page'
import EditTransactionPage from '@/app/admin/finanzas/[id]/editar/page'
import EditProjectPage from '@/app/admin/proyectos/[id]/editar/page'
import { FieldError, FormErrorAlert } from '@/components/admin/FormErrors'
import ClientsError from '@/app/admin/clientes/error'
import FinancesError from '@/app/admin/finanzas/error'
import ProjectsError from '@/app/admin/proyectos/error'
import NewTransactionPage from '@/app/admin/finanzas/nueva/page'
import ClientDetailPage from '@/app/admin/clientes/[id]/page'
import ProjectDetailPage from '@/app/admin/proyectos/[id]/page'
import ClientsPage from '@/app/admin/clientes/page'
import FinancesPage from '@/app/admin/finanzas/page'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
let mockSesion: { accessToken: string } | null = null
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: mockSesion }) }))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))
jest.mock('@/app/admin/clientes/DeleteClientButton', () => () => null)
jest.mock('@/app/admin/proyectos/DeleteProjectButton', () => () => null)
jest.mock('@/app/admin/finanzas/DeleteTransactionButton', () => () => null)

const fuente = (archivo: string) => readFileSync(path.resolve(__dirname, '../app/admin', archivo), 'utf8')

const responder = (status: number, cuerpo: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => cuerpo }) as Response

beforeEach(() => {
  ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
  global.fetch = jest.fn().mockResolvedValue(responder(200, []))
  jest.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => jest.restoreAllMocks())

it('[RV316-I1] los errores de formulario usan los tokens del tema oscuro', () => {
  render(
    <>
      <FormErrorAlert message="Error de validación" details={[]} />
      <FieldError name="name" errors={{ name: 'El nombre es requerido' }} />
    </>,
  )

  expect(screen.getByRole('alert').className).not.toMatch(/red-\d/)
  expect(screen.getByText('Error de validación').className).toContain('text-text-primary')
  expect(screen.getByText('El nombre es requerido').className).toContain('text-status-error')
})

it('[RV316-I2] el tipo de transacción muestra el foco del teclado', () => {
  render(<NewTransactionPage />)

  for (const radio of screen.getAllByRole('radio')) {
    expect(radio.closest('label')!.className).toContain('focus-within:ring-2')
  }
  // La edición usa el mismo selector (#332).
  expect(fuente('finanzas/[id]/editar/page.tsx')).toContain('<SelectorDeTipo ')
})

it.each([
  ['clientes', ClientsError],
  ['finanzas', FinancesError],
  ['proyectos', ProjectsError],
])('[RV316-I3] el error de %s no muestra el mensaje técnico', (nombre, Pantalla) => {
  render(<Pantalla error={new Error('Minified React error #441')} reset={() => {}} />)

  const aviso = screen.getByRole('alert')
  expect(aviso.textContent).not.toContain('Minified')
  expect(aviso.textContent).toContain(`Error al cargar ${nombre}`)
})

describe('[RV316-I4] detalle de cliente', () => {
  const detalle = () => ClientDetailPage({ params: Promise.resolve({ id: 'c1' }) })

  it('si el backend falla avisa el error, no dice que no existe', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(500))

    expect(renderToStaticMarkup(await detalle())).toContain('No se pudieron cargar los datos del cliente')
  })

  it('si el cliente no existe responde «no encontrado»', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(404))

    await expect(detalle()).rejects.toThrow('NEXT_NOT_FOUND')
  })
})

it('[RV316-I4] el detalle de proyecto tampoco dice que no existe si el backend falla', async () => {
  global.fetch = jest.fn().mockResolvedValue(responder(500))

  const pagina = await ProjectDetailPage({ params: Promise.resolve({ id: 'p1' }) })

  expect(renderToStaticMarkup(pagina)).toContain('No se pudieron cargar los datos del proyecto')
})

describe.each([
  ['cliente', EditClientPage, 'del cliente', 'Cliente no encontrado'],
  ['transacción', EditTransactionPage, 'de la transacción', 'Transacción no encontrada'],
  ['proyecto', EditProjectPage, 'del proyecto', 'Proyecto no encontrado'],
])('[RV316-I4] edición de %s', (_, Pagina, que, noEncontrado) => {
  const abrir = async (status: number) => {
    mockSesion = { accessToken: 'token' }
    global.fetch = jest.fn().mockResolvedValue(responder(status))
    const params = Promise.resolve({ id: 'x1' })
    await act(async () => {
      render(
        <React.Suspense fallback={null}>
          <Pagina params={params} />
        </React.Suspense>,
      )
    })
  }
  afterEach(() => {
    mockSesion = null
  })

  it('si el backend falla avisa el error', async () => {
    await abrir(500)

    expect((await screen.findByRole('alert')).textContent).toContain(`No se pudieron cargar los datos ${que}`)
    expect(screen.queryByText(noEncontrado)).toBeNull()
  })

  it('con un 404 responde que no existe', async () => {
    await abrir(404)

    expect(await screen.findByText(noEncontrado)).toBeTruthy()
  })
})

it('[RV316-I5] el selector de fecha usa el esquema oscuro', () => {
  render(<NewTransactionPage />)

  expect(screen.getByLabelText('Fecha *').className).toContain('[color-scheme:dark]')
  expect(fuente('finanzas/[id]/editar/page.tsx')).toContain('[color-scheme:dark]')
})

describe('[RV316-M1] campos con nombre accesible', () => {
  it('el buscador de clientes', async () => {
    const salida = renderToStaticMarkup(await ClientsPage({ searchParams: Promise.resolve({}) }))

    expect(salida).toContain('aria-label="Buscar clientes"')
  })

  it('los filtros de finanzas', async () => {
    const salida = renderToStaticMarkup(await FinancesPage({ searchParams: Promise.resolve({}) }))

    for (const nombre of ['Buscar transacciones', 'Filtrar por tipo', 'Filtrar por proyecto', 'Filtrar por cliente']) {
      expect(salida).toContain(`aria-label="${nombre}"`)
    }
  })

  it('las secciones del proyecto', () => {
    const pagina = fuente('proyectos/[id]/editar/page.tsx')

    for (const campo of ['section-title-', 'section-description-']) {
      expect(pagina).toContain(`htmlFor={\`${campo}\${sIndex}\`}`)
      expect(pagina).toContain(`id={\`${campo}\${sIndex}\`}`)
    }
    expect(pagina).toContain('aria-label={`URL de imagen ${imgIndex + 1} de la sección ${sIndex + 1}`}')
  })
})

it('[RV316-M2] los datos de la actividad reciente no se pisan con el monto', () => {
  expect(fuente('page.tsx')).not.toContain('w-fit truncate')
})
