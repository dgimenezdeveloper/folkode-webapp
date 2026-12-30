/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ClientsPage from '@/app/admin/clientes/page'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }))
jest.mock('@/app/admin/clientes/DeleteClientButton', () => () => null)

const searchParams = Promise.resolve({})
const clase = (html: string, patron: RegExp) => html.match(patron)?.[1] ?? ''

function buscarTabla(nodo: React.ReactNode): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue
    if (typeof hijo.type === 'function' && hijo.type.name === 'ClientsTable') return hijo
    const dentro = buscarTabla(hijo.props.children)
    if (dentro) return dentro
  }
}

describe('contraste del listado de clientes (#219, #240)', () => {
  // La tabla se resuelve aparte: sin datos simulados, escribiría errores al terminar la prueba.
  beforeEach(() => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [] })
  })

  it('usa texto claro en el encabezado y tokens del sistema visual en el buscador', async () => {
    const html = renderToStaticMarkup(await ClientsPage({ searchParams }))

    expect(clase(html, /<h1 class="([^"]*)"/)).toContain('text-text-primary')
    expect(clase(html, /<p class="([^"]*)">Gestiona/)).toContain('text-text-secondary')
    const buscador = html.match(/<input[^>]*>/g)?.find((campo) => campo.includes('name="search"')) ?? ''
    // `.campo` pone los tokens de texto, fondo y placeholder (globals.css, #332).
    expect(clase(buscador, /class="([^"]*)"/)).toMatch(/^campo /)
    expect(html).not.toContain('bg-white')
    expect(html).not.toContain('text-gray-900')
  })

  it('las iniciales se leen sobre el fondo de la tabla', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [{ id: '1', name: 'Zoe', projects: [], transactions: [] }],
    })
    const tabla = buscarTabla(await ClientsPage({ searchParams }))!
    const html = renderToStaticMarkup(await (tabla.type as (p: unknown) => Promise<React.ReactElement>)(tabla.props))

    expect(clase(html, /<span class="([^"]*)">Z<\/span>/)).toContain('text-text-primary')
  })
})
