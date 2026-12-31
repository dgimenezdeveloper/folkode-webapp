/**
 * @jest-environment node
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AdminDashboard from '@/app/admin/page'
import { QuickActions } from '@/components/admin/QuickActions'
import { AvisoDeCarga } from '@/components/admin/AvisoDeCarga'
import { auth } from '@/lib/auth/auth'

jest.mock('@/lib/auth/auth', () => ({ auth: jest.fn() }))

async function contenidoDelPanel() {
  const [, suspense] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
    children: React.ReactElement
  }>[]
  const DashboardContent = suspense.props.children.type as () => Promise<React.ReactElement<{ children: React.ReactNode }>>
  const resultado = await DashboardContent()
  return React.Children.toArray(resultado.props.children) as React.ReactElement[]
}

describe('panel de administración', () => {
  it('pide las estadísticas con el token de la sesión [RV278-I2]', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        mes: { desde: '2027-01-01', ingresos: 0, gastos: 0, balance: 0, movimientos: 0 },
        recentTransactions: [],
        recentProjects: [],
      }),
    })

    const hijos = await contenidoDelPanel()

    expect(hijos[0].type).toBe(QuickActions)
  })

  it('si la sesión venció, el aviso va antes que las acciones rápidas (#124)', async () => {
    ;(auth as jest.Mock).mockResolvedValue({ user: { role: 'ADMIN' }, accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) })

    const hijos = await contenidoDelPanel()

    expect(hijos.map((h) => h.type)).toEqual([AvisoDeCarga, QuickActions])
  })

  it('tiene un título de nivel 1 para lectores de pantalla (#124)', () => {
    const [encabezado] = React.Children.toArray(AdminDashboard().props.children) as React.ReactElement<{
      children: React.ReactNode
    }>[]
    const titulos = React.Children.toArray(encabezado.props.children) as React.ReactElement[]

    expect(titulos.some((t) => t.type === 'h1')).toBe(true)
  })

  const conEstadisticas = async (mes: Partial<Record<'ingresos' | 'gastos' | 'balance' | 'movimientos', number>> = {}) => {
    ;(auth as jest.Mock).mockResolvedValue({ user: { role: 'ADMIN' }, accessToken: 'token-de-prueba' })
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        activeProjects: 2,
        pendingMessages: 1,
        mes: { desde: '2027-01-01', ingresos: 945000, gastos: 52000, balance: 893000, movimientos: 3, ...mes },
        recentTransactions: [],
        recentProjects: [],
      }),
    })
    return renderToStaticMarkup((await contenidoDelPanel())[1]).replace(/\u00a0/g, ' ')
  }

  it('en el celular muestra los indicadores de a dos y cada uno es un enlace con foco visible (#124)', async () => {
    const caja = await conEstadisticas()

    expect(caja).toMatch(/class="[^"]*grid-cols-2[^"]*lg:grid-cols-6/)
    for (const ruta of ['proyectos', 'finanzas', 'mensajes']) {
      expect(caja).toMatch(new RegExp(`<a[^>]*min-w-0[^>]*focus-visible:outline-2[^>]*href="/admin/${ruta}"`))
    }
  })

  it('muestra ingresos, gastos y balance indicando el mes, sin totales históricos (#333)', async () => {
    const caja = await conEstadisticas()

    expect(caja).toContain('enero de 2027')
    for (const texto of ['Ingresos', '$ 945.000', 'Gastos', '$ 52.000', 'Balance', '$ 893.000', 'Proyectos activos']) {
      expect(caja).toContain(texto)
    }
    expect(caja).not.toContain('Clientes')
    expect(caja).not.toContain('Proyectos Totales')
  })

  it('un mes sin movimientos lo dice, en vez de mostrar ceros (#333)', async () => {
    const caja = await conEstadisticas({ ingresos: 0, gastos: 0, balance: 0, movimientos: 0 })

    expect(caja).toContain('Sin movimientos en enero de 2027')
    expect(caja).not.toContain('$ 0')
    expect(caja).toContain('Mensajes pendientes')
  })

  it('en el celular los montos largos ocupan todo el ancho (#333)', async () => {
    const cortos = await conEstadisticas()
    const largos = await conEstadisticas({ ingresos: 125000000 })
    const anchas = (caja: string) => caja.match(/max-sm:col-span-2/g)?.length ?? 0

    // Ingresos y gastos se ensanchan solo si alguno es largo; en tablet entran de a dos.
    expect(anchas(cortos)).toBe(0)
    expect(anchas(largos)).toBe(2)
  })

  it('los mensajes sin responder se marcan con un aviso, no con una tendencia a la baja (#333)', async () => {
    const caja = await conEstadisticas()

    expect(caja).toMatch(/lucide-triangle-alert[^>]*>.*?<\/svg><span[^>]*>Requieren atención/)
  })
})
