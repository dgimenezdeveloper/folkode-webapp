/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import MessagesPage from '@/app/admin/mensajes/page'
import MessagePage from '@/app/admin/mensajes/[id]/page'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }))
jest.mock('@/app/admin/mensajes/[id]/CambiarEstado', () => () => null)

type Componente = (props: unknown) => Promise<React.ReactElement>

function buscar(nodo: React.ReactNode, nombre: string): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue
    if (typeof hijo.type === 'function' && hijo.type.name === nombre) return hijo
    const dentro = buscar(hijo.props.children, nombre)
    if (dentro) return dentro
  }
}

const html = async (elemento: React.ReactElement) =>
  renderToStaticMarkup(await (elemento.type as Componente)(elemento.props))

const responder = (status: number, cuerpo: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => cuerpo }) as Response

const mensaje = {
  id: 'm1',
  name: 'Ana Ruiz',
  email: 'ana@ejemplo.com',
  phone: '+54 11 1234-5678',
  company: 'Acme',
  message: 'Primera línea\nSegunda línea',
  status: 'PENDING',
  createdAt: '2026-12-20T15:00:00.000Z',
  updatedAt: '2026-12-20T15:00:00.000Z',
}

const pagina = (status?: string) => MessagesPage({ searchParams: Promise.resolve({ status }) })
const lista = async (status?: string) => html(buscar(await pagina(status), 'MessagesList')!)
const detalle = async () => renderToStaticMarkup(await MessagePage({ params: Promise.resolve({ id: 'm1' }) }))
const urlPedida = () => (global.fetch as jest.Mock).mock.calls[0][0] as string

beforeEach(() => {
  ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
  jest.spyOn(console, 'error').mockImplementation(() => {})
  global.fetch = jest.fn().mockResolvedValue(responder(200, [mensaje]))
})
afterEach(() => jest.restoreAllMocks())

describe('/admin/mensajes (#227)', () => {
  it('lista los mensajes con su estado en español y el enlace al detalle', async () => {
    const salida = await lista()

    expect(urlPedida()).toMatch(/\/api\/contact$/)
    expect(salida).toContain('Ana Ruiz')
    expect(salida).toContain('Pendiente')
    expect(salida).toContain('href="/admin/mensajes/m1"')
  })

  it('pide al backend el estado del filtro', async () => {
    await lista('ARCHIVED')

    expect(urlPedida()).toContain('/api/contact?status=ARCHIVED')
  })

  it('un estado desconocido en la URL se trata como la bandeja', async () => {
    await lista('cualquiera')

    expect(urlPedida()).toMatch(/\/api\/contact$/)
  })

  it('marca el filtro activo', async () => {
    const salida = renderToStaticMarkup(await pagina('READ'))

    expect(salida).toMatch(/aria-current="page"[^>]*href="\/admin\/mensajes\?status=READ"/)
  })

  it('avisa cuando no hay mensajes', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(200, []))

    expect(await lista()).toContain('No hay mensajes')
  })

  it('avisa el error y no dice que no hay mensajes', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(403, { error: 'No tiene permisos' }))

    const salida = await lista()

    expect(salida).toContain('No tenés permisos')
    expect(salida).not.toContain('No hay mensajes')
  })
})

describe('/admin/mensajes/[id] (#227)', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue(responder(200, mensaje))
  })

  it('muestra el mensaje completo y las formas de responder', async () => {
    const salida = await detalle()

    expect(urlPedida()).toContain('/api/contact/m1')
    expect(salida).toContain('Primera línea\nSegunda línea')
    expect(salida).toContain('href="mailto:ana@ejemplo.com"')
    expect(salida).toContain('href="tel:+541112345678"')
    expect(salida).toContain('Acme')
  })

  it.each(['consultar por mail', '+'])('el teléfono «%s», sin dígitos, no genera un enlace', async (phone) => {
    global.fetch = jest.fn().mockResolvedValue(responder(200, { ...mensaje, phone }))

    const salida = await detalle()

    expect(salida).toContain(phone)
    expect(salida).not.toContain('href="tel:')
  })

  it('avisa si el mensaje no existe', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(404, { error: 'Mensaje no encontrado' }))

    expect(await detalle()).toContain('No encontramos ese mensaje')
  })

  it('avisa si no se pudo cargar', async () => {
    global.fetch = jest.fn().mockResolvedValue(responder(500))

    expect(await detalle()).toContain('No se pudieron cargar los datos del mensaje')
  })
})

it('la fecha es la de Argentina aunque el servidor esté en UTC', async () => {
  // 23:30 del 23/12 en Argentina.
  const deNoche = { ...mensaje, createdAt: '2026-12-24T02:30:00.000Z' }
  global.fetch = jest.fn().mockResolvedValue(responder(200, [deNoche]))
  expect(await lista()).toContain('23 de diciembre de 2026')

  global.fetch = jest.fn().mockResolvedValue(responder(200, deNoche))
  expect(await detalle()).toContain('23 de diciembre de 2026')
})

it('el texto secundario no usa el gris atenuado sobre fondo oscuro', async () => {
  global.fetch = jest.fn().mockResolvedValue(responder(200, [mensaje]))
  const listado = await lista()
  global.fetch = jest.fn().mockResolvedValue(responder(200, mensaje))

  expect(listado + (await detalle())).not.toContain('text-text-muted')
})
