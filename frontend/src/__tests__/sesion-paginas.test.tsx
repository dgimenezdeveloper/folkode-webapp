/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ClientsPage from '@/app/admin/clientes/page'
import ClientDetailPage from '@/app/admin/clientes/[id]/page'
import ProjectsPage from '@/app/admin/proyectos/page'
import ProjectDetailPage from '@/app/admin/proyectos/[id]/page'
import { auth } from '@/lib/auth/auth'
import authConfig from '@/lib/auth/auth.config'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }), signOut: jest.fn() }))
jest.mock('@/app/admin/clientes/DeleteClientButton', () => () => null)
jest.mock('@/app/admin/proyectos/DeleteProjectButton', () => () => null)
jest.mock('@/app/admin/proyectos/ProjectsFilters', () => () => null)

type Componente = (props: unknown) => Promise<React.ReactElement>

function buscar(nodo: React.ReactNode, nombre: string): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue
    if (typeof hijo.type === 'function' && hijo.type.name === nombre) return hijo
    const dentro = buscar(hijo.props.children, nombre)
    if (dentro) return dentro
  }
}
const tabla = async (pagina: React.ReactNode, nombre: string) => {
  const elemento = buscar(pagina, nombre)!
  return renderToStaticMarkup(await (elemento.type as Componente)(elemento.props))
}
const params = Promise.resolve({ id: '1' })
const searchParams = Promise.resolve({})
const responder = (status: number) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status, json: async () => ({}) })
}

describe('páginas de servidor ante un 401 (#219)', () => {
  beforeEach(() => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
    jest.spyOn(console, 'error').mockImplementation(() => {})
    responder(401)
  })
  afterEach(() => jest.restoreAllMocks())

  it.each([
    ['clientes', async () => tabla(await ClientsPage({ searchParams }), 'ClientsTable')],
    ['proyectos', async () => tabla(await ProjectsPage({ searchParams }), 'ProjectsTable')],
    ['detalle de cliente', async () => renderToStaticMarkup(await ClientDetailPage({ params }))],
    ['detalle de proyecto', async () => renderToStaticMarkup(await ProjectDetailPage({ params }))],
  ])('%s avisa que la sesión venció', async (_, salida) => {
    expect(await salida()).toContain('Tu sesión venció')
  })

  it('el listado de clientes no muestra un error como si no hubiera datos', async () => {
    responder(500)
    const salida = await tabla(await ClientsPage({ searchParams }), 'ClientsTable')
    expect(salida).not.toContain('No hay clientes')
    expect(salida).toContain('No se pudieron cargar los clientes')
  })
})

// Un pedido en curso puede volver a escribir la cookie después del cierre.
it('con la cookie todavía viva, el aviso de sesión vencida no rebota al panel (#219)', () => {
  const authorized = authConfig.callbacks.authorized as unknown as (p: unknown) => true | Response
  const entrar = (url: string) =>
    authorized({ auth: { user: { role: 'ADMIN' } }, request: { nextUrl: new URL(url, 'http://localhost') } })

  expect(entrar('/admin/login?error=SesionVencida')).toBe(true)
  expect(entrar('/admin/login')).not.toBe(true)
})
