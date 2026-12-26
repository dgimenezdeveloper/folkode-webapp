/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ProjectsPage from '@/app/admin/proyectos/page'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))
jest.mock('@/app/admin/proyectos/DeleteProjectButton', () => () => null)
jest.mock('@/app/admin/proyectos/ProjectsFilters', () => () => null)

const proyectos = Array.from({ length: 9 }, (_, i) => ({
  id: `p${i + 1}`,
  title: `Proyecto ${i + 1}`,
  category: 'WEB',
  status: 'COMPLETED',
  createdAt: '2026-01-15T12:00:00.000Z',
  images: [],
}))

let pedidos: URLSearchParams[] = []

// Pagina como la API: de a 10 si no se pide otra cosa.
const api = (datos = proyectos) => {
  pedidos = []
  global.fetch = jest.fn().mockImplementation(async (url: string) => {
    const query = new URL(url, 'http://localhost').searchParams
    pedidos.push(query)
    const page = Number(query.get('page') ?? 1)
    const limit = Number(query.get('limit') ?? 10)
    const cuerpo = {
      data: datos.slice((page - 1) * limit, page * limit),
      pagination: { total: datos.length, page, limit, totalPages: Math.ceil(datos.length / limit) },
    }
    return { ok: true, status: 200, json: async () => cuerpo }
  })
}

type Componente = (props: unknown) => Promise<React.ReactElement>

function buscar(nodo: React.ReactNode, nombre: string): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue
    if (typeof hijo.type === 'function' && hijo.type.name === nombre) return hijo
    const dentro = buscar(hijo.props.children, nombre)
    if (dentro) return dentro
  }
}

const listado = async (params: Record<string, string | string[]> = {}) => {
  const pagina = await ProjectsPage({ searchParams: Promise.resolve(params) })
  const tabla = buscar(pagina, 'ProjectsTable')!
  return renderToStaticMarkup(await (tabla.type as Componente)(tabla.props))
}

describe('paginado del listado de proyectos (#307)', () => {
  beforeEach(() => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token' })
    api()
  })

  it('la primera página muestra 8 y ofrece la segunda', async () => {
    const salida = await listado()
    expect(salida).toContain('Proyecto 8')
    expect(salida).not.toContain('Proyecto 9')
    expect(salida).toContain('aria-label="Página siguiente"')
  })

  it('la segunda página muestra el noveno', async () => {
    const salida = await listado({ page: '2' })
    expect(salida).toContain('Proyecto 9')
    expect(salida).not.toContain('No hay proyectos')
  })

  it('manda filtros, fechas y orden a la API', async () => {
    await listado({ page: '2', search: 'congreso', from: '2026-01-01', to: '2026-02-01', sort: 'title', order: 'desc' })
    expect(Object.fromEntries(pedidos[0])).toEqual({
      page: '2', limit: '8', search: 'congreso', from: '2026-01-01', to: '2026-02-01', sort: 'title', order: 'desc',
    })
  })

  it('una página que ya no existe muestra la última', async () => {
    const salida = await listado({ page: '5' })
    expect(salida).toContain('Proyecto 9')
  })

  it.each(['abc', '0', '-1', '1.5'])('page=%s cuenta como la primera', async (page) => {
    await listado({ page })
    expect(pedidos[0].get('page')).toBe('1')
  })

  it('no manda a la API un orden que no existe', async () => {
    await listado({ sort: 'otro' })
    expect(pedidos[0].has('sort')).toBe(false)
  })

  it('sin resultados por fecha avisa que es por los filtros', async () => {
    api([])
    expect(await listado({ from: '2030-01-01' })).toContain('con los filtros aplicados')
  })

  it('con un parámetro repetido usa el primero', async () => {
    await listado({ search: ['congreso', 'otra'] })
    expect(pedidos[0].get('search')).toBe('congreso')
  })

  it('con «sort» sin «order» anuncia orden ascendente y ofrece el inverso', async () => {
    const salida = await listado({ sort: 'title' })
    expect(salida).toContain('aria-sort="ascending"')
    expect(salida).not.toContain('aria-sort="descending"')
    expect(salida).toContain('href="?sort=title&amp;order=desc"')
  })

  it('reordenar vuelve a la primera página', async () => {
    const salida = await listado({ page: '2' })
    expect(salida).toContain('href="?sort=title&amp;order=asc"')
  })

  it('el paginador envuelve para entrar en pantallas angostas', async () => {
    expect(await listado()).toContain('flex flex-wrap items-center justify-center gap-2')
  })

  it.each([
    ['from', 'ayer'],
    ['to', '2026-02-31'],
    ['category', 'OTRA'],
    ['status', 'toString'],
  ])('ignora un filtro inválido en la URL (%s=%s)', async (clave, valor) => {
    await listado({ [clave]: valor })
    expect(pedidos[0].has(clave)).toBe(false)
  })
})
